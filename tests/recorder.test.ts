/**
 * The recorder capture provider: compilation, spawning, frame hand-off, events,
 * fallback, and disposal.
 *
 * No Swift is compiled and no real screen is recorded here. Every case injects
 * the compile runner and the process launcher, so the provider code under test
 * is the real one while the recorder helper is a fake child process with a
 * writable stdout. The frame "JPEGs" are a few placeholder bytes: the provider
 * hands the bytes through and takes the size and hash from the frame event, so
 * only non-empty bytes matter.
 */
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { after, test } from 'node:test';

import type {
  CaptureCommandRunner,
  CaptureFrame,
  CapturePermission,
  CaptureProviderState,
  NativeCaptureProvider,
} from '../src/capture/provider.js';
import { CaptureError } from '../src/capture/provider.js';
import { createRecorderCaptureProvider } from '../src/capture/recorder.js';
import { RECORDER_SOURCE } from '../src/capture/recorder-source.js';
import type { RecorderCaptureProviderOptions, RecorderProcess } from '../src/capture/recorder.js';

const root = mkdtempSync(join(tmpdir(), 'dsh-dayflow-recorder-test-'));
after(() => rmSync(root, { recursive: true, force: true }));

let caseCount = 0;

/** One throwaway set of recorder directories. */
interface TestDirectories {
  root: string;
  videosDirectory: string;
  framesDirectory: string;
  helperDirectory: string;
}

/** A directory tree nothing else in this file touches. */
function freshDirectories(): TestDirectories {
  caseCount += 1;
  const directory = join(root, `case-${caseCount}`);
  mkdirSync(directory, { recursive: true });
  return {
    root: directory,
    videosDirectory: join(directory, 'videos'),
    framesDirectory: join(directory, 'frames'),
    helperDirectory: join(directory, 'bin'),
  };
}

/** The bytes every fake frame file contains; the provider never decodes them. */
const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x4a, 0x46, 0x49, 0x46, 0xff, 0xd9]);

/** Wait for real time until a condition holds, so async start-up becomes visible. */
async function waitFor(predicate: () => boolean, label: string): Promise<void> {
  for (let attempt = 0; attempt < 500; attempt += 1) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 2));
  }
  assert.fail(`timed out waiting for ${label}`);
}

/** Let queued stream data and microtasks reach the provider. */
async function settle(): Promise<void> {
  for (let round = 0; round < 3; round += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
}

/** Wait for real time until an asynchronous check holds. */
async function until(check: () => boolean | Promise<boolean>, label: string): Promise<void> {
  for (let attempt = 0; attempt < 500; attempt += 1) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 2));
  }
  assert.fail(`timed out waiting for ${label}`);
}

/** One recorded compile invocation. */
interface CompileCall {
  readonly command: string;
  readonly args: readonly string[];
  readonly timeoutMs: number;
}

/** A fake `swiftc` that records its calls and writes a plausible binary. */
function compileRunner(
  handler: (call: CompileCall) => { code: number; stderr?: string } = () => ({ code: 0 }),
): { calls: CompileCall[]; run: CaptureCommandRunner } {
  const calls: CompileCall[] = [];
  const run: CaptureCommandRunner = async (command, args, options) => {
    const call = { command, args: [...args], timeoutMs: options.timeoutMs };
    calls.push(call);
    const result = handler(call);
    if (result.code === 0) {
      const outputIndex = call.args.indexOf('-o');
      const outputPath = call.args[outputIndex + 1];
      assert.ok(outputPath, 'the compile call carries -o');
      writeFileSync(outputPath, '#!/bin/sh\nexit 0\n', { mode: 0o700 });
    }
    return { code: result.code, stdout: '', stderr: result.stderr ?? '' };
  };
  return { calls, run };
}

/**
 * A fake recorder child process: a writable stdout/stderr pair and an exit
 * emitter. `kill` records the signal and reports an exit on a later tick, the
 * way a real SIGTERM'd helper finishes its segment before leaving.
 */
class FakeRecorderProcess extends EventEmitter implements RecorderProcess {
  readonly stdout = new PassThrough();
  readonly stderr = new PassThrough();
  readonly signals: Array<NodeJS.Signals | undefined> = [];
  exited = false;

  kill(signal?: NodeJS.Signals): boolean {
    this.signals.push(signal);
    // SIGUSR1/SIGUSR2 are the user-pause channel: the real helper handles them
    // and keeps running, so the fake must not report an exit for them.
    if (signal === 'SIGUSR1' || signal === 'SIGUSR2') return true;
    setImmediate(() => {
      if (this.exited) return;
      this.exited = true;
      this.emit('exit', 0, null);
    });
    return true;
  }

  /** Report an exit now, as a crashed helper would. */
  exitNow(code: number | null = 0, signal: NodeJS.Signals | null = null): void {
    if (this.exited) return;
    this.exited = true;
    this.emit('exit', code, signal);
  }

  /** Write one JSON event line. */
  emitEvent(value: Record<string, unknown>): void {
    this.stdout.write(`${JSON.stringify(value)}\n`);
  }

  /** Write raw stdout, for malformed-line cases. */
  emitRaw(text: string): void {
    this.stdout.write(text);
  }
}

/** One recorded spawn invocation and the fake process it returned. */
interface SpawnCall {
  readonly command: string;
  readonly args: readonly string[];
  readonly process: FakeRecorderProcess;
}

/** A fake launcher that records the command line and hands out fresh processes. */
function spawnFactory(): { calls: SpawnCall[]; spawnProcess: RecorderCaptureProviderOptions['spawnProcess'] } {
  const calls: SpawnCall[] = [];
  const spawnProcess = (command: string, args: readonly string[]): RecorderProcess => {
    const process = new FakeRecorderProcess();
    calls.push({ command, args: [...args], process });
    return process;
  };
  return { calls, spawnProcess };
}

/** Read the value of one `--flag` in a recorded command line. */
function flagValue(args: readonly string[], flag: string): string | undefined {
  const index = args.indexOf(flag);
  return index < 0 ? undefined : args[index + 1];
}

/** A native provider that answers with a fixed frame, or the given overrides. */
function fakeNative(overrides: Partial<NativeCaptureProvider> = {}): NativeCaptureProvider {
  const frame: CaptureFrame = {
    jpeg: Uint8Array.from([0xff, 0xd8, 0xff, 0xd9]),
    width: 2,
    height: 1,
    capturedAt: 42,
    hash: 'aaaaaaaaaaaaaaaa',
  };
  return {
    name: 'fake-native',
    async permission() {
      return 'granted';
    },
    async capture() {
      return frame;
    },
    async state() {
      return { locked: false, displayAsleep: false };
    },
    async helperAvailable() {
      return false;
    },
    ...overrides,
  };
}

/** Write one frame file under the transient frames directory. */
function writeFrameFile(directories: TestDirectories, name: string): string {
  mkdirSync(directories.framesDirectory, { recursive: true });
  const path = join(directories.framesDirectory, name);
  writeFileSync(path, JPEG);
  return path;
}

/** Build a provider over fresh directories with every seam faked. */
function makeProvider(
  directories: TestDirectories,
  compile: ReturnType<typeof compileRunner>,
  spawn: ReturnType<typeof spawnFactory>,
  overrides: RecorderCaptureProviderOptions = {},
): { provider: ReturnType<typeof createRecorderCaptureProvider>; events: Array<{ event: string; detail?: Record<string, unknown> }> } {
  const events: Array<{ event: string; detail?: Record<string, unknown> }> = [];
  const provider = createRecorderCaptureProvider({
    videosDirectory: directories.videosDirectory,
    framesDirectory: directories.framesDirectory,
    helperDirectory: directories.helperDirectory,
    run: compile.run,
    spawnProcess: spawn.spawnProcess,
    logger: (event, detail) => {
      events.push({ event, detail });
    },
    nativeProvider: fakeNative(),
    ...overrides,
  });
  return { provider, events };
}

/** A frame event pointing at a real (placeholder) file. */
function frameEvent(path: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    event: 'frame',
    path,
    capturedAt: 1_000,
    width: 1280,
    height: 720,
    hash: '0123456789abcdef',
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Start-up, frames, and state
// ---------------------------------------------------------------------------

test('the first capture compiles once, spawns one helper, and hands over the queued frame', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider, events } = makeProvider(directories, compile, spawn, {
    segmentSeconds: 90,
    fps: 3,
    idleSeconds: 45,
    pauseApps: ['com.apple.Safari', 'slack'],
  });

  assert.equal(provider.name, 'recorder-screencapturekit');
  const pending = provider.capture();
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');

  // The compile ran once, through xcrun swiftc, and produced a binary path.
  assert.equal(compile.calls.length, 1);
  assert.equal(compile.calls[0]?.command, 'xcrun');
  assert.equal(compile.calls[0]?.args[0], 'swiftc');
  const spawnCall = spawn.calls[0];
  assert.ok(spawnCall, 'one spawn call was recorded');
  assert.ok(existsSync(spawnCall.command), 'the spawned binary exists');

  // Every recorder flag is derived from the options.
  assert.equal(flagValue(spawnCall.args, '--frames-dir'), directories.framesDirectory);
  assert.equal(flagValue(spawnCall.args, '--videos-dir'), directories.videosDirectory);
  assert.equal(flagValue(spawnCall.args, '--segment-seconds'), '90');
  assert.equal(flagValue(spawnCall.args, '--frame-interval'), '0.333');
  assert.equal(flagValue(spawnCall.args, '--fps'), '3');
  assert.equal(flagValue(spawnCall.args, '--idle-seconds'), '45');
  assert.equal(flagValue(spawnCall.args, '--pause-apps'), 'com.apple.Safari,slack');

  // A state line is adopted as-is, app metadata and idle seconds included.
  spawnCall.process.emitEvent({
    event: 'state',
    locked: false,
    displayAsleep: false,
    idleSeconds: 7,
    app: { bundleId: 'com.apple.Safari', name: 'Safari', windowTitle: 'Example' },
    recording: true,
  });
  await until(async () => (await provider.state()).idleSeconds === 7, 'the state line to arrive');
  assert.deepEqual(await provider.state(), {
    locked: false,
    displayAsleep: false,
    idleSeconds: 7,
    app: { bundleId: 'com.apple.Safari', name: 'Safari', windowTitle: 'Example' },
  } satisfies CaptureProviderState);

  // A frame event releases the waiting capture; the file backs the bytes.
  const framePath = writeFrameFile(directories, '1000-0123456789abcdef.jpg');
  spawnCall.process.emitEvent(frameEvent(framePath));
  const frame = await pending;
  assert.deepEqual([...frame.jpeg], [...JPEG]);
  assert.equal(frame.width, 1280);
  assert.equal(frame.height, 720);
  assert.equal(frame.capturedAt, 1_000);
  assert.equal(frame.hash, '0123456789abcdef');
  assert.deepEqual(frame.app, { bundleId: 'com.apple.Safari', name: 'Safari', windowTitle: 'Example' });
  assert.equal(frame.idleSeconds, 7);
  assert.equal(existsSync(framePath), false, 'the hand-off file is deleted once read');

  // A second capture reuses the same compile and the same child process.
  const secondPath = writeFrameFile(directories, '1500-fedcba9876543210.jpg');
  spawnCall.process.emitEvent(
    frameEvent(secondPath, { capturedAt: 1_500, hash: 'fedcba9876543210' }),
  );
  const second = await provider.capture();
  assert.equal(second.capturedAt, 1_500);
  assert.equal(second.hash, 'fedcba9876543210');
  assert.equal(compile.calls.length, 1, 'the cached binary is reused');
  assert.equal(spawn.calls.length, 1, 'the helper process is reused');
  assert.deepEqual(
    events.filter((entry) => entry.event.startsWith('capture.recorder')),
    [],
    'a healthy start logs nothing',
  );
});

test('an empty queue times out as no_frame, and the next capture takes a late frame', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider } = makeProvider(directories, compile, spawn, { frameTimeoutMs: 40 });

  // Start the helper first so the state line exists before the deadline is set.
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);
  process.emitEvent({ event: 'state', locked: false, displayAsleep: false, idleSeconds: 1 });
  await until(async () => (await provider.state()).idleSeconds === 1, 'the state line to arrive');

  await assert.rejects(
    provider.capture(),
    (error: unknown) =>
      error instanceof CaptureError &&
      error.code === 'no_frame' &&
      /has not produced a frame/.test(error.message),
  );

  // A frame that arrives after a timeout is still captured by the next call.
  const latePath = writeFrameFile(directories, '2000-ffffffffffffffff.jpg');
  process.emitEvent(frameEvent(latePath, { capturedAt: 2_000, hash: 'ffffffffffffffff' }));
  const frame = await provider.capture();
  assert.equal(frame.capturedAt, 2_000);
  assert.equal(frame.hash, 'ffffffffffffffff');
});

test('only the newest frames are kept: older hand-off files are deleted', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider } = makeProvider(directories, compile, spawn);
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);

  const paths: string[] = [];
  for (let index = 0; index < 6; index += 1) {
    const path = writeFrameFile(directories, `${index}-000000000000000${index}.jpg`);
    paths.push(path);
    process.emitEvent(frameEvent(path, { capturedAt: index + 1 }));
  }
  // The queue holds four; the two oldest are gone, and the capture reads the
  // oldest frame that survived.
  await until(
    () => !existsSync(paths[0] as string) && !existsSync(paths[1] as string),
    'the oldest hand-off files to be pruned',
  );
  const frame = await provider.capture();
  assert.equal(frame.capturedAt, 3);
  await until(() => !existsSync(paths[2] as string), 'the read frame file to be deleted');
});

test('state reports a locked, sleeping screen and the latest app metadata', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider } = makeProvider(directories, compile, spawn);
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);

  // No state line yet: the provider does not invent a lock.
  assert.deepEqual(await provider.state(), { locked: false, displayAsleep: false });

  process.emitEvent({
    event: 'state',
    locked: true,
    displayAsleep: true,
    idleSeconds: 300,
    app: { bundleId: 'com.apple.loginwindow' },
    recording: false,
    reason: 'locked',
  });
  await until(async () => (await provider.state()).locked === true, 'the locked state to arrive');
  assert.deepEqual(await provider.state(), {
    locked: true,
    displayAsleep: true,
    idleSeconds: 300,
    app: { bundleId: 'com.apple.loginwindow' },
  });
});

test('segment events are logged and known unknown events are ignored', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider, events } = makeProvider(directories, compile, spawn);
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);

  process.emitEvent({
    event: 'segment',
    path: join(directories.videosDirectory, '2026-12-01', '1000-2000.mp4'),
    startAt: 1_000,
    endAt: 2_000,
    bytes: 123_456,
  });
  process.emitEvent({ event: 'something-else' });
  process.emitRaw('not json at all\n');
  await until(
    () =>
      events.some((entry) => entry.event === 'capture.recorder.segment') &&
      events.some((entry) => entry.event === 'capture.recorder.unknown_event') &&
      events.some((entry) => entry.event === 'capture.recorder.bad_line'),
    'the segment, unknown, and bad-line events to be logged',
  );

  const segment = events.find((entry) => entry.event === 'capture.recorder.segment');
  assert.ok(segment, 'the segment event is logged');
  assert.deepEqual(segment.detail, {
    path: join(directories.videosDirectory, '2026-12-01', '1000-2000.mp4'),
    startAt: 1_000,
    endAt: 2_000,
    bytes: 123_456,
  });
  assert.ok(events.some((entry) => entry.event === 'capture.recorder.unknown_event'));
  assert.ok(events.some((entry) => entry.event === 'capture.recorder.bad_line'));
  assert.equal(provider.name, 'recorder-screencapturekit');
});

test('a malformed frame line is dropped and a valid frame still arrives', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider } = makeProvider(directories, compile, spawn);
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);
  process.emitEvent({ event: 'state', locked: false, displayAsleep: false });
  await until(async () => (await provider.state()).idleSeconds === undefined, 'the state line to arrive');

  process.emitEvent({ event: 'frame', capturedAt: 1_000, width: 10, height: 10 });
  process.emitEvent({ event: 'frame', path: 7, capturedAt: 1_000 });

  const pending = provider.capture();
  const path = writeFrameFile(directories, '1000-1111111111111111.jpg');
  process.emitEvent(frameEvent(path, { capturedAt: 1_000 }));
  const frame = await pending;
  assert.equal(frame.capturedAt, 1_000);
});

test('the permission probe reuses the native provider', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  let asked = 0;
  const native = fakeNative({
    async permission(): Promise<CapturePermission> {
      asked += 1;
      return 'denied';
    },
  });
  const provider = createRecorderCaptureProvider({
    videosDirectory: directories.videosDirectory,
    framesDirectory: directories.framesDirectory,
    helperDirectory: directories.helperDirectory,
    run: compile.run,
    spawnProcess: spawn.spawnProcess,
    nativeProvider: native,
  });
  assert.equal(await provider.permission(), 'denied');
  assert.equal(asked, 1);
  assert.equal(compile.calls.length, 0, 'asking for permission compiles nothing');
});

// ---------------------------------------------------------------------------
// Failure and fallback
// ---------------------------------------------------------------------------

test('a compilation failure falls back to the native provider and logs it once', async () => {
  const directories = freshDirectories();
  const compile = compileRunner(() => ({ code: 1, stderr: 'error: no such module ScreenCaptureKit' }));
  const spawn = spawnFactory();
  let captures = 0;
  const native = fakeNative({
    async capture() {
      captures += 1;
      return { jpeg: JPEG, width: 5, height: 4, capturedAt: 9, hash: 'bbbbbbbbbbbbbbbb' };
    },
  });
  const { provider, events } = makeProvider(directories, compile, spawn, { nativeProvider: native });

  assert.equal(await provider.recorderAvailable(), false);
  const frame = await provider.capture();
  assert.equal(frame.width, 5);
  await provider.capture();
  assert.equal(captures, 2, 'every capture falls back once the recorder is unavailable');
  assert.equal(compile.calls.length, 1, 'the failed compile is not retried');
  assert.equal(spawn.calls.length, 0, 'nothing is spawned after a failed compile');
  const unavailable = events.filter((entry) => entry.event === 'capture.recorder.unavailable');
  assert.equal(unavailable.length, 1);
  assert.equal(unavailable[0]?.detail?.reason, 'compile_failed');
  assert.deepEqual(await provider.state(), await native.state());
});

test('a spawn error falls back to the native provider', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider, events } = makeProvider(directories, compile, spawn);
  const pending = provider.capture();
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);
  process.emit('error', new Error('spawn ENOENT'));
  await settle();

  const frame = await pending;
  assert.equal(frame.capturedAt, 42, 'the native frame is returned');
  const failed = events.find((entry) => entry.event === 'capture.recorder.failed');
  assert.ok(failed);
  assert.equal(failed.detail?.reason, 'spawn_failed');
});

test('an unexpected exit falls back to the native provider instead of throwing', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider, events } = makeProvider(directories, compile, spawn);
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);
  process.exitNow(3, null);
  await settle();

  const frame = await provider.capture();
  assert.equal(frame.capturedAt, 42);
  const failed = events.find((entry) => entry.event === 'capture.recorder.failed');
  assert.ok(failed);
  assert.equal(failed.detail?.reason, 'recorder_exited');
});

test('a permission_denied event is thrown as a CaptureError, not a skip', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider, events } = makeProvider(directories, compile, spawn, { frameTimeoutMs: 40 });
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);
  process.emitEvent({ event: 'state', locked: false, displayAsleep: false });
  process.emitEvent({
    event: 'error',
    code: 'permission_denied',
    message: 'Screen Recording permission was denied',
  });
  await until(
    () => events.some((entry) => entry.event === 'capture.recorder.error'),
    'the permission error to be logged',
  );

  await assert.rejects(
    provider.capture(),
    (error: unknown) =>
      error instanceof CaptureError &&
      error.code === 'permission_denied' &&
      /permission/i.test(error.message),
  );
});

// ---------------------------------------------------------------------------
// Disposal
// ---------------------------------------------------------------------------

test('dispose stops the helper with SIGTERM and removes the transient frame queue', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider, events } = makeProvider(directories, compile, spawn);
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);
  const queued = writeFrameFile(directories, '1000-2222222222222222.jpg');
  process.emitEvent(frameEvent(queued));
  await settle();
  assert.equal(existsSync(directories.framesDirectory), true);

  await provider.dispose();
  assert.ok(process.signals.includes('SIGTERM'), 'the helper is asked to finish and stop');
  assert.equal(existsSync(queued), false, 'a queued frame file is deleted');
  assert.equal(existsSync(directories.framesDirectory), false, 'the transient queue directory is removed');
  await until(
    () => events.some((entry) => entry.event === 'capture.recorder.stopped'),
    'the stopped event to be logged',
  );

  // Idempotent: a second dispose is a no-op, and nothing new is compiled.
  await provider.dispose();
  assert.equal(compile.calls.length, 1);
  assert.equal(process.signals.filter((signal) => signal === 'SIGTERM').length, 1);
  assert.equal(await provider.recorderAvailable(), false);
});

// ---------------------------------------------------------------------------
// Pause and resume: the user's switch reaches the helper as a signal
// ---------------------------------------------------------------------------

test('pause signals the helper, drops queued frames, and capture answers no_frame', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  let nativeCaptures = 0;
  const native = fakeNative({
    async capture() {
      nativeCaptures += 1;
      return { jpeg: JPEG, width: 5, height: 4, capturedAt: 9 };
    },
  });
  const { provider } = makeProvider(directories, compile, spawn, { nativeProvider: native, frameTimeoutMs: 40 });
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);
  // The first stdout line is what proves the helper's signal handlers are live,
  // so wait for a state field only that line can set before pausing.
  process.emitEvent({ event: 'state', locked: false, displayAsleep: false, idleSeconds: 3 });
  await until(async () => (await provider.state()).idleSeconds === 3, 'the state line to arrive');

  const queued = writeFrameFile(directories, '1000-3333333333333333.jpg');
  process.emitEvent(frameEvent(queued));
  await settle();

  provider.pause();
  assert.ok(process.signals.includes('SIGUSR1'), 'the helper is told to finalize and stop');
  await until(() => !existsSync(queued), 'the queued hand-off frame to be dropped');

  // While paused, no frame is taken and no fallback screenshot is taken: the
  // paused span must never reach the engine.
  await assert.rejects(
    provider.capture(),
    (error: unknown) => error instanceof CaptureError && error.code === 'no_frame',
  );
  assert.equal(nativeCaptures, 0, 'a paused recorder never falls back to a screenshot');

  // A resume reopens the helper's writer; the next frame is captured normally.
  provider.resume();
  assert.ok(process.signals.includes('SIGUSR2'), 'the helper is told to record again');
  const freshPath = writeFrameFile(directories, '2000-4444444444444444.jpg');
  process.emitEvent(frameEvent(freshPath, { capturedAt: 2_000, hash: '4444444444444444' }));
  const frame = await provider.capture();
  assert.equal(frame.capturedAt, 2_000);
});

test('a pause requested before the helper output is delivered on its first line', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider } = makeProvider(directories, compile, spawn);
  const pending = provider.recorderAvailable();
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);

  // No stdout line yet: a signal could still hit the default terminate action,
  // so the request waits for proof the helper is ready.
  provider.pause();
  assert.equal(process.signals.length, 0, 'nothing is signalled before the helper reports readiness');

  process.emitEvent({ event: 'state', locked: false, displayAsleep: false });
  await until(() => process.signals.includes('SIGUSR1'), 'the pending pause to be delivered');
  assert.equal(await pending, true);
  // The helper is paused: no frame is served even if one was queued before.
  await assert.rejects(provider.capture(), (error: unknown) => error instanceof CaptureError && error.code === 'no_frame');
  provider.resume();
  assert.ok(process.signals.includes('SIGUSR2'));
});

test('a pause and resume before the first line leave the newly started helper running', async () => {
  const directories = freshDirectories();
  const compile = compileRunner();
  const spawn = spawnFactory();
  const { provider } = makeProvider(directories, compile, spawn);
  assert.equal(await provider.recorderAvailable(), true);
  await waitFor(() => spawn.calls.length === 1, 'the helper to spawn');
  const process = spawn.calls[0]?.process;
  assert.ok(process);

  provider.pause();
  provider.resume();
  process.emitEvent({ event: 'state', locked: false, displayAsleep: false });
  await settle();
  assert.deepEqual(
    process.signals.filter((signal) => signal === 'SIGUSR1' || signal === 'SIGUSR2'),
    [],
    'the helper starts unpaused, so a reconciled pause-then-resume sends nothing',
  );
});

test('the embedded helper source handles the pause signals the provider sends', () => {
  // The Node provider sends SIGUSR1/SIGUSR2; the Swift text is the only place
  // that can install those handlers, so the contract is pinned here.
  assert.match(RECORDER_SOURCE, /SIGUSR1/);
  assert.match(RECORDER_SOURCE, /SIGUSR2/);
  assert.match(RECORDER_SOURCE, /setUserPaused/);
  assert.match(RECORDER_SOURCE, /userPaused/);
});
