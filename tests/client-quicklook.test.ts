/**
 * The day card's Quick look: the pure segment decisions the overlay makes and
 * the one lazy media read behind it.
 *
 * The overlay itself is covered by the typecheck and the bundle build; these
 * cases pin the decisions that would otherwise only be visible with a browser
 * and a real card — which segment prev/next moves to, where automatic playback
 * stops, how a capture time and a position read, and which segments are
 * playable at all. The read is exercised with a stubbed `fetch`, so the suite
 * asserts the exact route, query, and headers the host receives without a
 * server, including that a card's own media URLs are used as sent and never
 * rebuilt by the client.
 */
import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import { PANEL_CARD_MEDIA_PATH } from '../src/panel-contract.js';
import type { PanelCardMedia, PanelCardMediaResponse } from '../src/panel-contract.js';
import { fetchCardMedia } from '../src/client/data.js';
import { EN, ZH } from '../src/client/locale.js';
import {
  QUICK_LOOK_ERROR_MAX_LENGTH,
  quickLookAdvance,
  quickLookCaption,
  quickLookFrameAlt,
  quickLookKind,
  quickLookPosition,
  quickLookSegments,
  quickLookStep,
  quickLookSummary,
  quickLookTimestamp,
  truncateQuickLookError,
} from '../src/client/format.js';
import type { Translate } from '../src/client/format.js';

/** A translator over one dictionary that fills `{name}` placeholders. */
function translator(dictionary: Record<string, string>): Translate {
  return (key, params) => {
    const template = dictionary[key] ?? key;
    if (params === undefined) return template;
    return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
      const value = params[name];
      return value === undefined ? placeholder : String(value);
    });
  };
}

const enT = translator(EN);
const zhT = translator(ZH);

/** One card's media with two video clips; each case overrides only what it reads. */
function mediaView(fields: Partial<PanelCardMedia> = {}): PanelCardMedia {
  return {
    card: {
      record_id: 7,
      start_ts: 1_792_385_520,
      end_ts: 1_792_386_120,
      title: 'Writing the DSH plugin',
    },
    kind: 'video',
    segments: [
      {
        url: '/api/dayflow/media?kind=video&path=2026-10-19%2Fclip-1.mp4',
        captured_at: '2026-10-19T09:12:00+08:00',
        file_size: 4096,
      },
      {
        url: '/api/dayflow/media?kind=video&path=2026-10-19%2Fclip-2.mp4',
        captured_at: '2026-10-19T09:13:00+08:00',
        file_size: 8192,
      },
    ],
    total_bytes: 12_288,
    ...fields,
  };
}

const originalFetch = globalThis.fetch;

interface FetchCall {
  readonly url: string;
  readonly init: RequestInit | undefined;
}

let calls: FetchCall[] = [];

/** Replace the global fetch for one case and record every call it sees. */
function stubFetch(handler: (url: string, init: RequestInit | undefined) => Response | Promise<Response>): void {
  calls = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return handler(String(input), init);
  }) as typeof fetch;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

afterEach(() => {
  globalThis.fetch = originalFetch;
  calls = [];
});

test('a kind the overlay cannot play reads as the empty state', () => {
  assert.equal(quickLookKind('video'), 'video');
  assert.equal(quickLookKind('frames'), 'frames');
  assert.equal(quickLookKind('none'), 'none');
  // A newer host, a downgraded response, or a missing field must not guess a
  // player: the overlay explains the empty state instead of a broken request.
  assert.equal(quickLookKind('audio'), 'none');
  assert.equal(quickLookKind(''), 'none');
  assert.equal(quickLookKind(undefined), 'none');
});

test('only segments with a URL are playable and they keep the host order', () => {
  assert.deepEqual(quickLookSegments(undefined), []);
  assert.deepEqual(quickLookSegments([]), []);

  const media = mediaView();
  assert.deepEqual(
    quickLookSegments(media.segments).map((segment) => segment.url),
    media.segments.map((segment) => segment.url),
  );

  // An empty URL would make `<video src>` re-request the page itself, so such a
  // row is dropped and the position counter still matches what plays.
  const withBlank = [
    { url: '/api/dayflow/media?kind=frame&path=a.jpg' },
    { url: '' },
    { url: '/api/dayflow/media?kind=frame&path=b.jpg' },
  ];
  assert.deepEqual(
    quickLookSegments(withBlank).map((segment) => segment.url),
    ['/api/dayflow/media?kind=frame&path=a.jpg', '/api/dayflow/media?kind=frame&path=b.jpg'],
  );
});

test('previous and next wrap around the segments', () => {
  assert.equal(quickLookStep(0, 3, 1), 1);
  assert.equal(quickLookStep(1, 3, 1), 2);
  assert.equal(quickLookStep(2, 3, 1), 0, 'next on the last segment wraps to the first');
  assert.equal(quickLookStep(0, 3, -1), 2, 'previous on the first segment wraps to the last');
  assert.equal(quickLookStep(2, 3, -1), 1);
  // A one-segment card has nowhere else to go; an empty answer has no index.
  assert.equal(quickLookStep(0, 1, 1), 0);
  assert.equal(quickLookStep(0, 1, -1), 0);
  assert.equal(quickLookStep(0, 0, 1), 0);
  // An out-of-range index still lands on a real segment.
  assert.equal(quickLookStep(-1, 3, 1), 0);
  assert.equal(quickLookStep(9, 3, 1), 1);
});

test('automatic playback advances but stops at the last segment', () => {
  assert.equal(quickLookAdvance(0, 3), 1);
  assert.equal(quickLookAdvance(1, 3), 2);
  assert.equal(quickLookAdvance(2, 3), 2, 'the last segment stays on screen instead of looping');
  assert.equal(quickLookAdvance(0, 1), 0);
  assert.equal(quickLookAdvance(0, 0), 0);
  assert.equal(quickLookAdvance(9, 3), 2);
});

test('the position read-out is one-based and bounded by the count', () => {
  assert.equal(quickLookPosition(0, 3), '1 / 3');
  assert.equal(quickLookPosition(1, 3), '2 / 3');
  assert.equal(quickLookPosition(2, 3), '3 / 3');
  assert.equal(quickLookPosition(0, 1), '1 / 1');
  assert.equal(quickLookPosition(5, 3), '3 / 3');
  assert.equal(quickLookPosition(-2, 3), '1 / 3');
  assert.equal(quickLookPosition(0, 0), '');
  assert.equal(quickLookPosition(0, -1), '');
});

test('a segment capture time reads as the panel clock', () => {
  // Built from a local instant and re-parsed, so the assertion does not depend
  // on the machine's time zone.
  const at = new Date(2026, 9, 19, 9, 12).toISOString();
  assert.equal(quickLookTimestamp(at, 'en-US'), '9:12 AM');
  assert.equal(quickLookTimestamp(at, 'zh-CN'), '09:12');
  assert.equal(quickLookTimestamp(at), '9:12 AM', 'the panel language defaults to en-US');
  // The host may have no capture time for a segment; the caption drops it
  // instead of showing a guessed clock.
  assert.equal(quickLookTimestamp(undefined, 'en-US'), '');
  assert.equal(quickLookTimestamp('', 'en-US'), '');
  assert.equal(quickLookTimestamp('not-a-date', 'en-US'), '');
});

test('the caption pairs the position with the capture time', () => {
  const at = new Date(2026, 9, 19, 9, 12).toISOString();
  assert.equal(quickLookCaption(1, 3, at, 'en-US'), '2 / 3 · 9:12 AM');
  assert.equal(quickLookCaption(1, 3, at, 'zh-CN'), '2 / 3 · 09:12');
  assert.equal(quickLookCaption(0, 2, undefined, 'en-US'), '1 / 2');
  assert.equal(quickLookCaption(0, 0, at, 'en-US'), '');
});

test('a frame names its position for the alternative text', () => {
  assert.equal(quickLookFrameAlt(1, 7, enT), 'Frame 2 of 7');
  assert.equal(quickLookFrameAlt(1, 7, zhT), '第 2 帧，共 7 帧');
  assert.equal(quickLookFrameAlt(9, 3, enT), 'Frame 3 of 3');
  assert.equal(quickLookFrameAlt(-4, 3, enT), 'Frame 1 of 3');
  assert.equal(quickLookFrameAlt(0, 1, enT), 'Frame 1 of 1');
});

test('the header read-out counts the playable segments, with their size when known', () => {
  assert.equal(quickLookSummary(0, 0, enT), '');
  assert.equal(quickLookSummary(0, 12_288, enT), '');
  assert.equal(quickLookSummary(1, 12_400, enT), '1 segment · 12.1 KB');
  assert.equal(quickLookSummary(3, 12_288, enT), '3 segments · 12 KB');
  assert.equal(quickLookSummary(2, 4_194_304, enT), '2 segments · 4 MB');
  // A host that reported no size shows the count alone rather than `0 B`.
  assert.equal(quickLookSummary(3, 0, enT), '3 segments');
  assert.equal(quickLookSummary(3, Number.NaN, enT), '3 segments');
  assert.equal(quickLookSummary(3, 12_288, zhT), '3 段 · 12 KB');
});

test('a long media failure is trimmed to the overlay’s one error line', () => {
  const long = 'x'.repeat(400);
  const cut = truncateQuickLookError(long);
  assert.equal(cut.length, QUICK_LOOK_ERROR_MAX_LENGTH + 1, 'the ellipsis is the extra character');
  assert.ok(cut.endsWith('…'));
  assert.equal(truncateQuickLookError('  watch failed  '), 'watch failed');
  assert.equal(truncateQuickLookError('short'), 'short');
  assert.equal(truncateQuickLookError('abcdef', 3), 'abc…');
});

test('the quick look read is one GET of the card-media route', async () => {
  const payload: PanelCardMediaResponse = { media: mediaView() };
  stubFetch(() => jsonResponse(payload));
  const controller = new AbortController();
  const answer = await fetchCardMedia(7, controller.signal);
  assert.deepEqual(answer, payload);
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, `${PANEL_CARD_MEDIA_PATH}?record_id=7`);
  assert.equal(calls[0]?.init?.method, undefined, 'the read stays a GET');
  assert.equal(calls[0]?.init?.credentials, 'same-origin');
  assert.deepEqual(calls[0]?.init?.headers, { accept: 'application/json' });
  assert.equal(calls[0]?.init?.signal, controller.signal);
});

test('a card’s own media URLs are played as sent, never rebuilt', async () => {
  const media = mediaView({
    kind: 'frames',
    segments: [
      { url: '/api/dayflow/media?kind=frame&path=2026-10-19%2Fframe-1.jpg', captured_at: '2026-10-19T09:12:00+08:00' },
      { url: '/api/dayflow/media?kind=frame&path=2026-10-19%2Fframe-2.jpg', captured_at: '2026-10-19T09:13:00+08:00' },
    ],
    total_bytes: 0,
  });
  stubFetch(() => jsonResponse({ media }));
  const answer = await fetchCardMedia(7);
  assert.equal(calls[0]?.init?.signal, undefined, 'an omitted signal stays off the request');

  const playable = quickLookSegments(answer.media.segments);
  assert.deepEqual(
    playable.map((segment) => segment.url),
    media.segments.map((segment) => segment.url),
  );
  assert.equal(quickLookKind(answer.media.kind), 'frames');
  assert.equal(quickLookSummary(playable.length, answer.media.total_bytes, enT), '2 segments');
});

test('a rejected media read keeps the host error readable', async () => {
  stubFetch(() => jsonResponse({ error: 'No timeline card with record ID 9999.' }, 404));
  await assert.rejects(() => fetchCardMedia(9999), /No timeline card with record ID 9999\./);

  stubFetch(() => new Response('not json', { status: 500 }));
  await assert.rejects(() => fetchCardMedia(7), /Dayflow request failed \(500\)\./);
});
