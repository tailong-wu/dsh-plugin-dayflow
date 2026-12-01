/**
 * The day card's Quick look overlay: one card's recording or frame slideshow,
 * read only when the overlay opens.
 *
 * The day view is one read of one day; the media behind a card is a separate
 * read of files on disk, so the overlay asks for it lazily instead of widening
 * the day payload. Three answers share one shell: a video player that walks the
 * card's imported recording clips in order, a one-second slideshow for the
 * plugin's own captured frames, and an empty state that explains why a card has
 * neither. The overlay is a presentation layer, not a route: it lives above the
 * day view and closes back into it, so the panel keeps its single tab, its
 * single view switch, and its day-level refresh.
 *
 * Media bytes come from the host's own media route, so the overlay never builds
 * a file path: it hands each segment's URL to `<video src>` or `<img src>` as
 * the read answered it. The media is read here and never at the day's mount,
 * and the request aborts when the overlay closes.
 * @module dsh-plugin-dayflow/client/quick-look
 */

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import type { PanelCard } from '../panel-contract.js';
import { fetchCardMedia } from './data.js';
import type { CardMediaValue } from './data.js';
import {
  formatClock,
  panelLanguage,
  quickLookAdvance,
  quickLookCaption,
  quickLookFrameAlt,
  quickLookKind,
  quickLookSegments,
  quickLookStep,
  quickLookSummary,
  truncateQuickLookError,
} from './format.js';
import type { QuickLookSegment, Translate } from './format.js';

const CLOSE_GLYPH = (
  <path d="M4.6 4.6 11.4 11.4M11.4 4.6 4.6 11.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
);
const PLAY_GLYPH = <path d="M5.5 3.2 12.4 8l-6.9 4.8V3.2Z" fill="currentColor" />;
const PAUSE_GLYPH = <path d="M5.2 3.4h1.9v9.2H5.2zM8.9 3.4h1.9v9.2H8.9z" fill="currentColor" />;
const PREV_GLYPH = <path d="M10.8 3.2 4 8l6.8 4.8V3.2Z" fill="currentColor" />;
const NEXT_GLYPH = <path d="M5.2 3.2 12 8l-6.8 4.8V3.2Z" fill="currentColor" />;

/** Wrap one glyph in the fixed-size, decorative icon frame the overlay uses. */
function glyph(path: ReactNode): ReactNode {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      {path}
    </svg>
  );
}

/** Props for the quick-look overlay. */
export interface QuickLookProps {
  /** The card whose media the overlay shows. */
  card: PanelCard;
  /** The panel's bound translator. */
  t: Translate;
  /** Closes the overlay; the caller also restores focus to the card entry. */
  onClose: () => void;
}

/**
 * The video half of the overlay: one `<video>` walking the card's clips.
 *
 * Playback is sequential. A finished segment advances automatically, while the
 * previous/next buttons wrap at both ends — automatic playback stops on the
 * last clip instead of restarting the card, but the buttons always have
 * somewhere to go. A failed load keeps the player's segment on screen with the
 * host's retry button, and retrying remounts the element so the browser asks
 * for the bytes again.
 * @param props - the playable segments and the panel's translator and language.
 * @returns the player and its controls.
 */
function VideoView(props: {
  segments: readonly QuickLookSegment[];
  t: Translate;
  language: string;
}): ReactNode {
  const { segments, t, language } = props;
  const [index, setIndex] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [failure, setFailure] = useState('');
  const count = segments.length;
  const current = Math.min(Math.max(index, 0), Math.max(0, count - 1));

  // Nothing playable: the caller renders the empty state instead.
  if (count === 0) return null;
  const segment = segments[current];

  const step = (delta: 1 | -1): void => {
    setFailure('');
    setIndex((value) => quickLookStep(value, count, delta));
  };

  return (
    <div className="dfp-quicklook-player">
      <video
        key={`${segment.url}#${attempt}`}
        className="dfp-quicklook-video"
        src={segment.url}
        controls
        autoPlay
        playsInline
        preload="metadata"
        onEnded={() => {
          setFailure('');
          setIndex((value) => quickLookAdvance(value, count));
        }}
        onError={() => setFailure(t('quickLookVideoError'))}
      />
      {failure !== '' && (
        <p className="dfp-quicklook-error" role="alert">
          <span>{failure}</span>
          <button
            type="button"
            className="dfp-quicklook-button"
            onClick={() => {
              setFailure('');
              setAttempt((value) => value + 1);
            }}
          >
            {t('retry')}
          </button>
        </p>
      )}
      <div className="dfp-quicklook-controls">
        <button
          type="button"
          className="dfp-quicklook-control"
          aria-label={t('quickLookPrev')}
          title={t('quickLookPrev')}
          disabled={count < 2}
          onClick={() => step(-1)}
        >
          {glyph(PREV_GLYPH)}
        </button>
        <span className="dfp-quicklook-caption">
          {quickLookCaption(current, count, segment.captured_at, language)}
        </span>
        <button
          type="button"
          className="dfp-quicklook-control"
          aria-label={t('quickLookNext')}
          title={t('quickLookNext')}
          disabled={count < 2}
          onClick={() => step(1)}
        >
          {glyph(NEXT_GLYPH)}
        </button>
      </div>
    </div>
  );
}

/**
 * The frame half of the overlay: a one-second slideshow of the card's frames.
 *
 * The slideshow starts playing as the overlay opens and stops on pause, so a
 * click is the only thing between the user and a still frame. The position and
 * the frame's capture time ride under the image, and the play/pause and
 * previous/next buttons stay available for a card whose frames the user wants
 * to inspect one by one.
 * @param props - the playable frames and the panel's translator and language.
 * @returns the slideshow and its controls.
 */
function FramesView(props: {
  segments: readonly QuickLookSegment[];
  t: Translate;
  language: string;
}): ReactNode {
  const { segments, t, language } = props;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const count = segments.length;
  const current = Math.min(Math.max(index, 0), Math.max(0, count - 1));

  // One timer for the whole slideshow; it only exists while playing, and a
  // card with a single frame has nothing to advance to.
  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setInterval(() => {
      setIndex((value) => quickLookStep(value, count, 1));
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [playing, count]);

  // Nothing playable: the caller renders the empty state instead.
  if (count === 0) return null;
  const segment = segments[current];

  const step = (delta: 1 | -1): void => {
    setIndex((value) => quickLookStep(value, count, delta));
  };

  return (
    <div className="dfp-quicklook-player">
      <img
        className="dfp-quicklook-frame"
        src={segment.url}
        alt={quickLookFrameAlt(current, count, t)}
        draggable={false}
      />
      <div className="dfp-quicklook-controls">
        <button
          type="button"
          className="dfp-quicklook-control"
          aria-label={t(playing ? 'quickLookPause' : 'quickLookPlay')}
          title={t(playing ? 'quickLookPause' : 'quickLookPlay')}
          disabled={count < 2}
          onClick={() => setPlaying((value) => !value)}
        >
          {glyph(playing ? PAUSE_GLYPH : PLAY_GLYPH)}
        </button>
        <button
          type="button"
          className="dfp-quicklook-control"
          aria-label={t('quickLookPrev')}
          title={t('quickLookPrev')}
          disabled={count < 2}
          onClick={() => step(-1)}
        >
          {glyph(PREV_GLYPH)}
        </button>
        <span className="dfp-quicklook-caption">
          {quickLookCaption(current, count, segment.captured_at, language)}
        </span>
        <button
          type="button"
          className="dfp-quicklook-control"
          aria-label={t('quickLookNext')}
          title={t('quickLookNext')}
          disabled={count < 2}
          onClick={() => step(1)}
        >
          {glyph(NEXT_GLYPH)}
        </button>
      </div>
    </div>
  );
}

/**
 * Render the Quick look overlay for one card.
 *
 * The read is lazy and cancellable: it starts when the overlay mounts and its
 * controller aborts on unmount, so closing before the answer lands leaves no
 * state update behind. Escape and a backdrop press both close the overlay, and
 * focus returns to whatever opened it. The overlay is a dialog over the day
 * view, not a new tab, route, or view.
 * @param props - the card, the panel's translator, and the close action.
 * @returns the portal-rendered overlay, or `null` outside a browser.
 */
export function QuickLook(props: QuickLookProps): ReactNode {
  const { card, t, onClose } = props;
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [media, setMedia] = useState<CardMediaValue | undefined>(undefined);
  const [error, setError] = useState('');
  const [nonce, setNonce] = useState(0);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const returnFocus = useRef<Element | null>(null);
  const language = panelLanguage(t);

  // A dialog a keyboard user cannot leave is worse than no dialog: focus moves
  // to the close button on open and back to the card's own entry on close.
  useEffect(() => {
    returnFocus.current = typeof document === 'undefined' ? null : document.activeElement;
    closeRef.current?.focus();
    return () => {
      const previous = returnFocus.current;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  // One read per open (and per retry). The abort keeps a close during the fetch
  // from setting state on an overlay that is already gone.
  useEffect(() => {
    const controller = new AbortController();
    setPhase('loading');
    setMedia(undefined);
    setError('');
    fetchCardMedia(card.record_id, controller.signal).then(
      (answer) => {
        if (controller.signal.aborted) return;
        setMedia(answer.media);
        setPhase('ready');
      },
      (cause: unknown) => {
        if (controller.signal.aborted) return;
        setPhase('error');
        setError(truncateQuickLookError(cause instanceof Error ? cause.message : String(cause)));
      },
    );
    return () => {
      controller.abort();
    };
  }, [card.record_id, nonce]);

  const kind = quickLookKind(media?.kind);
  const segments = quickLookSegments(media?.segments);
  const summary = media === undefined ? '' : quickLookSummary(segments.length, media.total_bytes, t);
  const startClock = formatClock(card.start, language);
  const endClock = formatClock(card.end, language);
  const span = startClock !== '' && endClock !== '' ? `${startClock} – ${endClock}` : '';

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="dfp-quicklook-overlay" onClick={onClose}>
      <div
        className="dfp-quicklook"
        role="dialog"
        aria-modal="true"
        aria-label={t('quickLookDialogLabel')}
        onClick={(event) => {
          // The backdrop owns the close; a click inside the dialog is the user
          // working the player, not dismissing it.
          event.stopPropagation();
        }}
        onKeyDown={(event) => {
          // The day view closes on Escape through a window listener; stopping
          // the event here closes only the overlay that is on top of it.
          if (event.key !== 'Escape') return;
          event.stopPropagation();
          onClose();
        }}
      >
        <div className="dfp-quicklook-head">
          <div className="dfp-quicklook-heading">
            <span className="dfp-quicklook-title">{card.title === '' ? t('untitled') : card.title}</span>
            {(span !== '' || summary !== '') && (
              <span className="dfp-quicklook-sub">
                {span}
                {span !== '' && summary !== '' && ' · '}
                {summary}
              </span>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            className="dfp-quicklook-close"
            aria-label={t('quickLookClose')}
            title={t('quickLookClose')}
            onClick={onClose}
          >
            {glyph(CLOSE_GLYPH)}
          </button>
        </div>
        <div className="dfp-quicklook-body">
          {phase === 'loading' && <div className="dfp-quicklook-state">{t('quickLookLoading')}</div>}
          {phase === 'error' && (
            <div className="dfp-quicklook-state">
              <span className="dfp-quicklook-state-title">{t('quickLookError')}</span>
              {error !== '' && <span className="dfp-quicklook-state-detail">{error}</span>}
              <button
                type="button"
                className="dfp-quicklook-button"
                onClick={() => setNonce((value) => value + 1)}
              >
                {t('retry')}
              </button>
            </div>
          )}
          {phase === 'ready' && (kind === 'none' || segments.length === 0) && (
            <div className="dfp-quicklook-state">
              <span className="dfp-quicklook-state-title">{t('quickLookEmptyTitle')}</span>
              <span className="dfp-quicklook-state-detail">{t('quickLookEmptyBody')}</span>
            </div>
          )}
          {phase === 'ready' && segments.length > 0 && kind === 'video' && (
            <VideoView segments={segments} t={t} language={language} />
          )}
          {phase === 'ready' && segments.length > 0 && kind === 'frames' && (
            <FramesView segments={segments} t={t} language={language} />
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
