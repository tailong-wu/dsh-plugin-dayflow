/**
 * The recorder capture provider: native ScreenCaptureKit video, plus the frames
 * the capture engine stores.
 *
 * 0.14.0 turns the native port into a recorder: a long-lived Swift helper
 * (`recorder-source.ts`) captures the main display continuously into segmented
 * H.264 mp4 files and, from the same stream, writes one JPEG frame per
 * configured interval with its 9x8 dHash. This module owns the Node side: it
 * compiles that helper lazily with `swiftc` (cached by source digest, exactly
 * like the screenshot helper), spawns it, parses its JSON lines, and hands the
 * engine one frame per `capture()` call.
 *
 * The helper enforces the privacy gate itself — no frames and no video while
 * the screen is locked, the display is asleep, input has been idle, or the
 * frontmost app matches a pause pattern — so a paused screen produces no events
 * at all. The user's own pause switch is delivered out of band: `pause()` sends
 * the helper SIGUSR1 (finalizing the open segment and stopping the keyframe
 * writer) and `resume()` sends SIGUSR2 (reopening a segment on the next sample),
 * so the recording stops within about a second instead of at the engine's next
 * tick. The signals are only sent once the helper has written its first stdout
 * line, which proves its handlers are installed; a pause requested before then
 * is reconciled when that line arrives. `capture()` therefore waits up to two frame intervals for the next
 * frame and then throws `CaptureError('no_frame')`, which the engine records as
 * a skip rather than an error. A real failure (the compiler, the spawn, or the
 * helper process itself) falls back to the plain native provider, so a machine
 * that cannot run ScreenCaptureKit still captures JPEG frames the old way.
 *
 * Nothing here writes to the journal; the videos land beside it and the
 * transient JPEG queue lives in a private temporary directory that is removed
 * on `dispose()`. A frame file is deleted once its bytes are read.
 * @module dsh-plugin-dayflow/capture/recorder
 */

import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { chmod, mkdir, readFile, rename, rm, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { RECORDER_SOURCE } from './recorder-source.js';
import {
  CaptureError,
  createNativeCaptureProvider,
  defaultCaptureRunner,
  jpegDimensions,
  swiftCompileTarget,
} from './provider.js';
import type {
  CaptureAppInfo,
  CaptureCommandRunner,
  CaptureFrame,
  CapturePermission,
  CaptureProvider,
  CaptureProviderState,
  NativeCaptureProvider,
} from './provider.js';

/** The provider name reported on frames and by diagnostics. */
const PROVIDER_NAME = 'recorder-screencapturekit';

/** `swiftc -O` on the recorder takes a few seconds; leave headroom for a cold SDK. */
const COMPILE_TIMEOUT_MS = 180_000;

/** A frame this long after the last one is enough for the engine to skip a tick. */
const MIN_FRAME_TIMEOUT_MS = 500;

/** The first capture may wait for the Screen Recording prompt and the first sample. */
const FIRST_FRAME_GRACE_MS = 5_000;

/** Only the newest few frames matter: the engine stores one per interval. */
const MAX_QUEUED_FRAMES = 4;

/** A stdout line larger than this is a bug, not a JSON event. */
const MAX_LINE_LENGTH = 64 * 1024;

/** Mode for the private binary, source, and temporary frame queue. */
const HELPER_FILE_MODE = 0o700;

/** Mode for private files and directories only this user may read. */
const FILE_MODE = 0o600;
const DIRECTORY_MODE = 0o700;

/** How long `dispose()` lets a SIGTERM'd helper finish its segment before SIGKILL. */
const STOP_TIMEOUT_MS = 3_000;

/** Defaults matching the resolved capture configuration. */
const DEFAULT_SEGMENT_SECONDS = 60;
const DEFAULT_FPS = 2;
const DEFAULT_IDLE_SECONDS = 120;

/** A dHash is 64 bits written as 16 lowercase hex characters. */
const DHASH_PATTERN = /^[0-9a-f]{16}$/i;

/** One frame event queued for `capture()`, before its bytes are read. */
interface QueuedFrame {
  readonly path: string;
  readonly capturedAt: number;
  readonly width: number;
  readonly height: number;
  readonly hash?: string;
}

/**
 * The child-process surface this module uses, so a test can substitute a fake
 * without spawning a real recorder.
 */
export interface RecorderProcess {
  readonly stdout: NodeJS.ReadableStream | null;
  readonly stderr: NodeJS.ReadableStream | null;
  on(event: 'error', listener: (error: Error) => void): unknown;
  on(event: 'exit', listener: (code: number | null, signal: NodeJS.Signals | null) => void): unknown;
  once(event: 'exit', listener: (code: number | null, signal: NodeJS.Signals | null) => void): unknown;
  kill(signal?: NodeJS.Signals): boolean;
}

/** Starts the recorder helper; the production default is `child_process.spawn`. */
export type RecorderSpawn = (command: string, args: readonly string[]) => RecorderProcess;

/** Options for {@link createRecorderCaptureProvider}; every field has a default. */
export interface RecorderCaptureProviderOptions {
  /** Where finished video segments land; defaults to `<tmpdir>/dayflow-recorder/videos`. */
  videosDirectory?: string;
  /** Where transient JPEG frames land; defaults to `<tmpdir>/dayflow-recorder/frames`. */
  framesDirectory?: string;
  /** Where the compiled Swift binary is cached; defaults to `<tmpdir>/dayflow-recorder/bin`. */
  helperDirectory?: string;
  /** Seconds per video segment. */
  segmentSeconds?: number;
  /** Stream frame rate; the JPEG interval is its reciprocal unless overridden. */
  fps?: number;
  /** Seconds between JPEG frames; defaults to `1 / fps`. */
  frameIntervalSeconds?: number;
  /** Idle seconds after which the helper pauses; 0 disables the idle gate. */
  idleSeconds?: number;
  /** Frontmost-app patterns (exact bundle id or name substring) that pause capture. */
  pauseApps?: readonly string[];
  /** Injectable compile runner, mainly for tests; defaults to `child_process.execFile`. */
  run?: CaptureCommandRunner;
  /** Injectable process launcher, mainly for tests. */
  spawnProcess?: RecorderSpawn;
  /** How long `capture()` waits for the next frame; defaults to two frame intervals. */
  frameTimeoutMs?: number;
  /** The provider the permission probe and every failure fall back to. */
  nativeProvider?: NativeCaptureProvider;
  /** Structured event sink; the default is silent. */
  logger?: (event: string, detail?: Record<string, unknown>) => void;
}

/** The recorder provider: the capture seam plus recorder-specific helpers. */
export interface RecorderCaptureProvider extends CaptureProvider {
  /** Whether the helper compiled, started, and has not exited. */
  recorderAvailable(): Promise<boolean>;
  /** The recorder always reports a state; absent events read as "unknown/normal". */
  state(): Promise<CaptureProviderState>;
  /** Deliver the user's pause to the helper (SIGUSR1); safe before start. */
  pause(): void;
  /** Deliver the user's resume to the helper (SIGUSR2); safe before start. */
  resume(): void;
  /** Stop the helper and drop the transient frame queue. Safe to call twice. */
  dispose(): Promise<void>;
}

/** The message of an unknown thrown value, for logs. */
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Whether a value is a JSON object we can read by key. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Read a positive whole number, or undefined. */
function positiveInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : undefined;
}

/** Format a seconds value without a trailing run of zeros or a bare dot. */
function formatSeconds(value: number): string {
  if (Number.isInteger(value)) return String(value);
  return value.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
}

/** A short random suffix for one-shot compile files. */
function randomSuffix(): string {
  return randomBytes(8).toString('hex');
}

/** The default launcher: a piped child process, cast to the narrow surface above. */
function defaultSpawn(command: string, args: readonly string[]): RecorderProcess {
  return spawn(command, [...args], { stdio: ['ignore', 'pipe', 'pipe'] }) as unknown as RecorderProcess;
}

/**
 * Create the recorder capture provider.
 *
 * The provider compiles and spawns the helper on first use, not at
 * construction, so a profile that never captures pays nothing. Every call site
 * shares one helper process: `capture()` reads the newest queued frame,
 * `state()` returns the latest state line, and a failure in either the compiler
 * or the process reroutes `capture()` and `state()` to
 * {@link createNativeCaptureProvider}.
 * @param options - directory, timing, and injectable-seam overrides.
 * @returns the provider; every call degrades to the native provider on failure.
 */
export function createRecorderCaptureProvider(
  options: RecorderCaptureProviderOptions = {},
): RecorderCaptureProvider {
  const videosDirectory = options.videosDirectory ?? join(tmpdir(), 'dayflow-recorder', 'videos');
  // The JPEG hand-off queue belongs to this provider instance alone: a second
  // profile (or a reloaded one) must never clear another recorder's frames.
  const framesDirectory =
    options.framesDirectory ?? join(tmpdir(), `dayflow-recorder-frames-${process.pid}-${randomSuffix()}`, 'frames');
  // The binary cache is shared between runs on purpose: a source-digest name
  // means a cached helper is reused instead of recompiled on every start.
  const helperDirectory = options.helperDirectory ?? join(tmpdir(), 'dayflow-recorder', 'bin');
  const segmentSeconds = options.segmentSeconds ?? DEFAULT_SEGMENT_SECONDS;
  const framesPerSecond = options.fps ?? DEFAULT_FPS;
  const frameIntervalSeconds = options.frameIntervalSeconds ?? 1 / Math.max(1, framesPerSecond);
  const idleSeconds = options.idleSeconds ?? DEFAULT_IDLE_SECONDS;
  const pauseApps = [...(options.pauseApps ?? [])];
  const run = options.run ?? defaultCaptureRunner;
  const spawnProcess = options.spawnProcess ?? defaultSpawn;
  const logger = options.logger ?? (() => undefined);
  const frameTimeoutMs =
    options.frameTimeoutMs ?? Math.max(MIN_FRAME_TIMEOUT_MS, Math.round(frameIntervalSeconds * 2000));

  /** The native provider used for permission and every fallback. */
  let nativeProvider: NativeCaptureProvider | undefined;
  const native = (): NativeCaptureProvider => (nativeProvider ??= options.nativeProvider ?? createNativeCaptureProvider());

  /** The one compilation attempt; `false` means this machine cannot record. */
  let startPromise: Promise<boolean> | undefined;
  /** Why the recorder is unavailable; set once, so the fallback is stable. */
  let unavailableReason: string | undefined;
  /** Whether the helper exited after it started, which also means fall back. */
  let exitedUnexpectedly = false;
  let disposed = false;

  /** The user's pause switch, delivered to the helper as a signal when it can be. */
  let userPaused = false;
  /**
   * Whether the helper has written any stdout line yet.
   *
   * Signal handlers are installed before the helper writes its first line, so a
   * line proves a SIGUSR1/SIGUSR2 reaches a live handler instead of the default
   * terminate action; a pause requested before that is reconciled here.
   */
  let helperReady = false;

  /** The running helper and its line buffers. */
  let child: RecorderProcess | undefined;
  let stdoutBuffer = '';
  let stderrTail = '';

  /** The latest state line; the defaults say "unknown but normal". */
  let lastState: CaptureProviderState = { locked: false, displayAsleep: false };
  let sawState = false;

  /** The most recent helper-reported error, surfaced when no frame arrives. */
  let lastErrorCode: string | undefined;
  let lastErrorMessage: string | undefined;

  /** Frames waiting to be read, oldest first, and the callers waiting for one. */
  const frameQueue: QueuedFrame[] = [];
  const waiters: Array<() => void> = [];

  /** Where this exact recorder source's binary lives. */
  function binaryPath(): string {
    const digest = createHash('sha256').update(RECORDER_SOURCE).digest('hex').slice(0, 12);
    return join(helperDirectory, `dayflow-recorder-${digest}`);
  }

  /**
   * Compile the recorder into the helper directory, atomically.
   *
   * The output is written under a one-shot name and renamed into place, so a
   * concurrent reader never sees a half-written executable, and a binary built
   * from the same source by an earlier run is reused as-is. The arguments are
   * pinned alongside the source because the deployment target is part of the
   * same compatibility contract as the code.
   * @returns whether an executable helper exists afterwards.
   */
  async function compileRecorder(): Promise<boolean> {
    try {
      await mkdir(helperDirectory, { recursive: true, mode: DIRECTORY_MODE });
      const target = binaryPath();
      if (existsSync(target)) return true;

      const sourcePath = join(helperDirectory, `recorder-${randomSuffix()}.swift`);
      const builtPath = `${sourcePath}.bin`;
      const args = ['swiftc', '-O'];
      const compileTarget = swiftCompileTarget();
      if (compileTarget !== undefined) args.push('-target', compileTarget);
      args.push('-o', builtPath, sourcePath);
      try {
        await writeFile(sourcePath, RECORDER_SOURCE, { mode: FILE_MODE });
        const compiled = await run('xcrun', args, { timeoutMs: COMPILE_TIMEOUT_MS });
        if (compiled.code !== 0 || !existsSync(builtPath)) {
          logger('capture.recorder.compile_failed', {
            code: compiled.code,
            stderr: compiled.stderr.slice(0, 500),
          });
          return false;
        }
        await chmod(builtPath, HELPER_FILE_MODE).catch(() => undefined);
        await rename(builtPath, target);
        return true;
      } finally {
        await rm(sourcePath, { force: true }).catch(() => undefined);
        await rm(builtPath, { force: true }).catch(() => undefined);
      }
    } catch (error) {
      logger('capture.recorder.compile_failed', { error: errorMessage(error) });
      return false;
    }
  }

  /** Create the video, frame, and binary directories; clear a stale frame queue. */
  async function prepareDirectories(): Promise<void> {
    await mkdir(helperDirectory, { recursive: true, mode: DIRECTORY_MODE });
    await mkdir(videosDirectory, { recursive: true, mode: DIRECTORY_MODE });
    // The frame directory is a transient queue: files from a crashed run are
    // never consumed and would otherwise accumulate.
    await rm(framesDirectory, { recursive: true, force: true }).catch(() => undefined);
    await mkdir(framesDirectory, { recursive: true, mode: DIRECTORY_MODE });
  }

  /** The helper's command line; every flag the Swift parser accepts. */
  function recorderArguments(): string[] {
    return [
      '--frames-dir',
      framesDirectory,
      '--videos-dir',
      videosDirectory,
      '--segment-seconds',
      formatSeconds(segmentSeconds),
      '--frame-interval',
      formatSeconds(frameIntervalSeconds),
      '--fps',
      formatSeconds(framesPerSecond),
      '--idle-seconds',
      formatSeconds(idleSeconds),
      '--pause-apps',
      pauseApps.join(','),
    ];
  }

  /** Record a final failure and release every waiting capture. */
  function failRecorder(reason: string, message: string): void {
    if (exitedUnexpectedly) return;
    exitedUnexpectedly = true;
    unavailableReason ??= reason;
    lastErrorCode ??= 'capture_failed';
    lastErrorMessage ??= message;
    logger('capture.recorder.failed', { reason, message });
    resolveWaiters();
  }

  /** Spawn the helper once and wire its streams and lifecycle. */
  function launch(): void {
    const process = spawnProcess(binaryPath(), recorderArguments());
    child = process;
    process.stdout?.on('data', (chunk: Buffer | string) => feedStdout(chunk.toString()));
    process.stderr?.on('data', (chunk: Buffer | string) => {
      stderrTail = `${stderrTail}${chunk.toString()}`.slice(-2000);
    });
    process.on('error', (error) => {
      failRecorder('spawn_failed', error.message);
    });
    process.on('exit', (code, signal) => {
      helperReady = false;
      if (disposed) {
        logger('capture.recorder.stopped', { code, signal });
        return;
      }
      const detail = stderrTail.trim();
      failRecorder(
        'recorder_exited',
        `the recorder exited (code ${String(code)}, signal ${String(signal)})${detail === '' ? '' : `: ${detail}`}`,
      );
    });
  }

  /** Compile and launch the helper; the memoised result is the start contract. */
  function ensureStarted(): Promise<boolean> {
    startPromise ??= startRecorder();
    return startPromise;
  }

  /** One start attempt: compile, prepare directories, spawn. */
  async function startRecorder(): Promise<boolean> {
    if (process.platform !== 'darwin') {
      unavailableReason = 'not-macos';
      logger('capture.recorder.unavailable', { reason: unavailableReason });
      return false;
    }
    if (!(await compileRecorder())) {
      unavailableReason = 'compile_failed';
      logger('capture.recorder.unavailable', { reason: unavailableReason });
      return false;
    }
    try {
      await prepareDirectories();
      launch();
      return true;
    } catch (error) {
      unavailableReason = 'spawn_failed';
      logger('capture.recorder.unavailable', { reason: unavailableReason, error: errorMessage(error) });
      return false;
    }
  }

  /** Whether this provider should delegate to the native provider. */
  async function useNative(): Promise<boolean> {
    if (disposed || unavailableReason !== undefined || exitedUnexpectedly) return true;
    const started = await ensureStarted();
    return !started || exitedUnexpectedly;
  }

  /** Append a stdout chunk and dispatch every complete line. */
  function feedStdout(chunk: string): void {
    stdoutBuffer += chunk;
    for (;;) {
      const newline = stdoutBuffer.indexOf('\n');
      if (newline < 0) break;
      const line = stdoutBuffer.slice(0, newline).trim();
      stdoutBuffer = stdoutBuffer.slice(newline + 1);
      if (line !== '') {
        markHelperReady();
        handleLine(line);
      }
    }
    if (stdoutBuffer.length > MAX_LINE_LENGTH) {
      logger('capture.recorder.buffer_overflow', { bytes: stdoutBuffer.length });
      stdoutBuffer = '';
    }
  }

  /** Parse one JSON line and route its event. */
  function handleLine(line: string): void {
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch {
      logger('capture.recorder.bad_line', { line: line.slice(0, 200) });
      return;
    }
    if (!isRecord(value)) return;
    switch (value.event) {
      case 'frame':
        handleFrameEvent(value);
        return;
      case 'state':
        handleStateEvent(value);
        return;
      case 'segment':
        handleSegmentEvent(value);
        return;
      case 'error':
        handleErrorEvent(value);
        return;
      default:
        logger('capture.recorder.unknown_event', { event: String(value.event) });
    }
  }

  /** Read the app metadata out of a state line, dropping malformed fields. */
  function readAppInfo(value: unknown): CaptureAppInfo | undefined {
    if (!isRecord(value)) return undefined;
    const app: CaptureAppInfo = {};
    if (typeof value.bundleId === 'string' && value.bundleId !== '') app.bundleId = value.bundleId;
    if (typeof value.name === 'string' && value.name !== '') app.name = value.name;
    if (typeof value.windowTitle === 'string' && value.windowTitle !== '') app.windowTitle = value.windowTitle;
    return Object.keys(app).length > 0 ? app : undefined;
  }

  /** Adopt one state line as the latest provider state. */
  function handleStateEvent(value: Record<string, unknown>): void {
    const state: CaptureProviderState = {
      locked: value.locked === true,
      displayAsleep: value.displayAsleep === true,
    };
    const app = readAppInfo(value.app);
    if (app !== undefined) state.app = app;
    const idle = value.idleSeconds;
    if (typeof idle === 'number' && Number.isFinite(idle) && idle >= 0) state.idleSeconds = idle;
    lastState = state;
    sawState = true;
  }

  /** Queue one frame event, keeping only the newest few and deleting the rest. */
  function handleFrameEvent(value: Record<string, unknown>): void {
    const path = value.path;
    const capturedAt = value.capturedAt;
    if (typeof path !== 'string' || path === '') return;
    if (typeof capturedAt !== 'number' || !Number.isFinite(capturedAt) || capturedAt <= 0) return;
    const hash = typeof value.hash === 'string' && DHASH_PATTERN.test(value.hash) ? value.hash.toLowerCase() : undefined;
    frameQueue.push({
      path,
      capturedAt,
      width: positiveInteger(value.width) ?? 0,
      height: positiveInteger(value.height) ?? 0,
      ...(hash === undefined ? {} : { hash }),
    });
    while (frameQueue.length > MAX_QUEUED_FRAMES) {
      const dropped = frameQueue.shift();
      if (dropped !== undefined) void unlink(dropped.path).catch(() => undefined);
    }
    resolveWaiters();
  }

  /** Log one finished video segment; the file is the deliverable, not the log. */
  function handleSegmentEvent(value: Record<string, unknown>): void {
    const path = value.path;
    if (typeof path !== 'string' || path === '') return;
    logger('capture.recorder.segment', {
      path,
      startAt: typeof value.startAt === 'number' ? value.startAt : undefined,
      endAt: typeof value.endAt === 'number' ? value.endAt : undefined,
      bytes: typeof value.bytes === 'number' ? value.bytes : undefined,
    });
  }

  /** Remember one helper error; a permission refusal is thrown to the caller. */
  function handleErrorEvent(value: Record<string, unknown>): void {
    const code = typeof value.code === 'string' && value.code !== '' ? value.code : 'capture_failed';
    const message = typeof value.message === 'string' && value.message !== '' ? value.message : 'the recorder reported an error';
    lastErrorCode = code;
    lastErrorMessage = message;
    logger('capture.recorder.error', { code, message });
  }

  /** Send one signal to the started helper, tolerating an already-gone child. */
  function sendSignal(signal: NodeJS.Signals): void {
    const current = child;
    if (current === undefined) return;
    try {
      current.kill(signal);
    } catch (error) {
      logger('capture.recorder.signal_failed', { signal, error: errorMessage(error) });
    }
  }

  /** Adopt the helper as ready to receive signals; reconcile a pending pause. */
  function markHelperReady(): void {
    if (helperReady) return;
    helperReady = true;
    if (userPaused) sendSignal('SIGUSR1');
  }

  /** Delete every queued hand-off frame: a paused span must not reach the engine. */
  function dropQueuedFrames(): void {
    const queued = frameQueue.splice(0);
    for (const entry of queued) void unlink(entry.path).catch(() => undefined);
    resolveWaiters();
  }

  /** Deliver the user's pause: stop the helper's writer and drop stale frames. */
  function pause(): void {
    if (disposed) return;
    userPaused = true;
    dropQueuedFrames();
    if (helperReady) sendSignal('SIGUSR1');
  }

  /** Deliver the user's resume: let the helper open a new segment. */
  function resume(): void {
    if (disposed) return;
    userPaused = false;
    if (helperReady) sendSignal('SIGUSR2');
  }

  /** Release every capture waiting for the next frame. */
  function resolveWaiters(): void {
    if (waiters.length === 0) return;
    for (const wake of waiters.splice(0)) wake();
  }

  /** Wait until a frame arrives, the recorder fails, or the timeout elapses. */
  function waitForFrame(milliseconds: number): Promise<void> {
    return new Promise((resolve) => {
      let settled = false;
      const wake = (): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        const index = waiters.indexOf(wake);
        if (index >= 0) waiters.splice(index, 1);
        resolve();
      };
      const timer = setTimeout(wake, Math.max(1, milliseconds));
      waiters.push(wake);
    });
  }

  /** Read one queued frame's bytes, then delete the transient file. */
  async function readQueuedFrame(entry: QueuedFrame): Promise<CaptureFrame | undefined> {
    try {
      const jpeg = await readFile(entry.path);
      if (jpeg.byteLength === 0) return undefined;
      const size =
        entry.width > 0 && entry.height > 0
          ? { width: entry.width, height: entry.height }
          : jpegDimensions(jpeg);
      const frame: CaptureFrame = {
        jpeg,
        width: size.width,
        height: size.height,
        capturedAt: entry.capturedAt,
      };
      if (entry.hash !== undefined) frame.hash = entry.hash;
      if (lastState.app !== undefined) frame.app = lastState.app;
      if (lastState.idleSeconds !== undefined) frame.idleSeconds = lastState.idleSeconds;
      return frame;
    } catch (error) {
      logger('capture.recorder.frame_read_failed', { path: entry.path, error: errorMessage(error) });
      return undefined;
    } finally {
      // The engine keeps its own copy; this file is only the hand-off buffer.
      await unlink(entry.path).catch(() => undefined);
    }
  }

  /** Stop the helper, letting it finish the open segment before SIGKILL. */
  function stopChild(): Promise<void> {
    const current = child;
    child = undefined;
    if (current === undefined) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const finish = (): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(() => {
        try {
          current.kill('SIGKILL');
        } catch {
          // The process is already gone.
        }
        finish();
      }, STOP_TIMEOUT_MS);
      current.once('exit', finish);
      try {
        current.kill('SIGTERM');
      } catch {
        finish();
      }
    });
  }

  /** Capture one frame from the recorder, or throw when there is none. */
  async function capture(): Promise<CaptureFrame> {
    // A paused recorder has nothing to hand over and must not fall back to a
    // screenshot, which would log the paused moment the gate exists to prevent.
    if (userPaused) throw new CaptureError('capture is paused by the user', 'no_frame');
    if (await useNative()) return native().capture();

    // The first frame may wait for the Screen Recording prompt and the first
    // sample, so give a cold start longer than the steady-state frame interval.
    const deadline = Date.now() + (sawState ? frameTimeoutMs : Math.max(frameTimeoutMs, FIRST_FRAME_GRACE_MS));
    for (;;) {
      const entry = frameQueue.shift();
      if (entry !== undefined) {
        const frame = await readQueuedFrame(entry);
        if (frame !== undefined) return frame;
        continue;
      }
      if (disposed || exitedUnexpectedly) return native().capture();
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        if (lastErrorCode === 'permission_denied') {
          throw new CaptureError(
            `the recorder cannot capture the screen: ${lastErrorMessage ?? 'permission denied'}`,
            'permission_denied',
          );
        }
        throw new CaptureError('the recorder has not produced a frame yet', 'no_frame');
      }
      await waitForFrame(remaining);
    }
  }

  /** The latest state line, or the native provider's probe after a fallback. */
  async function state(): Promise<CaptureProviderState> {
    if (disposed) return { locked: false, displayAsleep: false };
    if (await useNative()) return native().state();
    return { ...lastState };
  }

  /** Ask the native provider about the Screen Recording permission. */
  async function permission(): Promise<CapturePermission> {
    try {
      return await native().permission();
    } catch {
      return 'unknown';
    }
  }

  /** Whether the helper compiled, started, and has not exited. */
  async function recorderAvailable(): Promise<boolean> {
    if (disposed) return false;
    if (unavailableReason !== undefined || exitedUnexpectedly) return false;
    return ensureStarted();
  }

  /** Stop the helper and delete the transient frame queue. */
  async function dispose(): Promise<void> {
    if (disposed) return;
    disposed = true;
    userPaused = false;
    helperReady = false;
    resolveWaiters();
    await stopChild();
    const queued = frameQueue.splice(0);
    for (const entry of queued) void unlink(entry.path).catch(() => undefined);
    await rm(framesDirectory, { recursive: true, force: true }).catch(() => undefined);
    await nativeProvider?.dispose?.();
  }

  return {
    name: PROVIDER_NAME,
    permission,
    capture,
    state,
    pause,
    resume,
    dispose,
    recorderAvailable,
  };
}
