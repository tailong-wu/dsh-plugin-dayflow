/**
 * Panel styles, expressed only in the harness's design tokens so the panel
 * follows the active theme and the client's own typography.
 *
 * The ring sizes respond to the panel's own width through a container query,
 * because the right Sidebar can be docked, split, or fullscreen. Hover styling
 * is limited to fine pointers; touch devices open a day on tap instead.
 * @module dsh-plugin-dayflow/client/styles
 */

const STYLE_ID = 'dsh-plugin-dayflow-panel';

export const PANEL_CSS = `
.dfp-header-button {
  color: var(--dsw-alias-label-secondary);
}

.dfp-header-button:hover:not(:disabled) {
  color: var(--dsw-alias-label-primary);
}

/* The conversation header runs out of room on narrow viewports; the tooltip
 * still names the action, so the label collapses to the icon there. */
@media (max-width: 720px) {
  .dfp-header-button .dfp-toggle-label {
    display: none;
  }
  .dfp-header-button {
    padding: 0 6px;
  }
}

.dfp-root {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
}

.dfp-view {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--dsh-scrollbar-thumb, transparent) transparent;
}

.dfp-spacer {
  flex: 1;
}

/* ── Toolbar ─────────────────────────────────────────────────────────── */

.dfp-icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 26px;
  height: 26px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  cursor: pointer;
  transition: background-color 120ms ease, color 120ms ease;
}

.dfp-icon-button:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
}

.dfp-icon-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-today-button {
  height: 24px;
  padding: 0 10px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-today-button:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-today-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

/* ── Month header ────────────────────────────────────────────────────── */

.dfp-month-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px;
  padding: 6px 6px 6px 8px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}

.dfp-month-heading {
  flex: 1;
  min-width: 0;
  padding-left: 2px;
}

.dfp-month-label {
  display: block;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dfp-month-sub {
  display: block;
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Calendar grid ───────────────────────────────────────────────────── */

.dfp-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  padding: 8px 6px 2px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  text-align: center;
}

.dfp-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px 1px;
  padding: 0 6px 8px;
}

.dfp-blank {
  min-height: 40px;
}

.dfp-cell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  min-width: 0;
  padding: 2px 0 3px;
  border: 0;
  border-radius: var(--dsw-radius-md);
  background: transparent;
  color: inherit;
  cursor: pointer;
  transition: background-color 120ms ease;
}

.dfp-cell:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: -2px;
}

.dfp-cell.is-selected {
  background: var(--dsw-alias-interactive-bg-hover);
  box-shadow: inset 0 0 0 1px var(--dsw-alias-border-l3);
}

.dfp-cell.is-today .dfp-cell-date {
  font-weight: 600;
}

.dfp-cell.is-today .dfp-cell-ring::after {
  content: '';
  position: absolute;
  inset: -2px;
  border: 1px solid var(--dsw-alias-border-l3);
  border-radius: 50%;
  pointer-events: none;
}

.dfp-cell.is-no-data .dfp-cell-date {
  color: var(--dsw-alias-label-tertiary);
  opacity: 0.75;
}

.dfp-cell-ring {
  position: relative;
  width: 34px;
  height: 34px;
  flex: none;
}

.dfp-cell-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.dfp-cell-date {
  font-size: 11px;
  line-height: 13px;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}

.dfp-cell-total {
  font-size: 8px;
  line-height: 10px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
}

@container (min-width: 380px) {
  .dfp-cell-ring {
    width: 38px;
    height: 38px;
  }
  .dfp-cell-date {
    font-size: 12px;
    line-height: 14px;
  }
  .dfp-cell-total {
    font-size: 9px;
    line-height: 11px;
  }
}

@container (min-width: 470px) {
  .dfp-cell-ring {
    width: 44px;
    height: 44px;
  }
  .dfp-cell-date {
    font-size: 12px;
  }
  .dfp-cell-total {
    font-size: 9.5px;
  }
}

@container (min-width: 560px) {
  .dfp-cell-ring {
    width: 52px;
    height: 52px;
  }
  .dfp-cell-date {
    font-size: 13px;
    line-height: 15px;
  }
  .dfp-cell-total {
    font-size: 10px;
    line-height: 12px;
  }
}

@container (min-width: 640px) {
  .dfp-cell-ring {
    width: 58px;
    height: 58px;
  }
  .dfp-cell-date {
    font-size: 14px;
    line-height: 16px;
  }
  .dfp-cell-total {
    font-size: 10.5px;
    line-height: 12px;
  }
}

@container (min-width: 760px) {
  .dfp-cell-ring {
    width: 64px;
    height: 64px;
  }
  .dfp-cell-date {
    font-size: 15px;
    line-height: 17px;
  }
}

@media (hover: hover) and (pointer: fine) {
  .dfp-cell:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}

/* ── The ring ────────────────────────────────────────────────────────── */

.dfp-ring {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}

.dfp-ring-track {
  stroke: var(--dsw-alias-border-l3);
  opacity: 0.5;
}

.dfp-ring--empty .dfp-ring-track {
  stroke: var(--dsw-alias-border-l2);
  opacity: 0.9;
}

.dfp-ring--pending .dfp-ring-track {
  stroke: var(--dsw-alias-state-warn-primary);
  opacity: 0.55;
  stroke-dasharray: 2.5 2.5;
  animation: dfp-ring-pulse 2.4s ease-in-out infinite;
}

.dfp-ring--no-data .dfp-ring-track {
  opacity: 0.35;
  stroke-dasharray: 1 4;
}

.dfp-ring-seg {
  pointer-events: stroke;
  transition: opacity 120ms ease, filter 120ms ease;
}

.dfp-ring-seg.is-active {
  filter: brightness(1.12);
}

.dfp-ring:has(.dfp-ring-seg.is-active) .dfp-ring-seg:not(.is-active) {
  opacity: 0.5;
}

@keyframes dfp-ring-pulse {
  0%, 100% {
    opacity: 0.35;
  }
  50% {
    opacity: 0.7;
  }
}

/* ── View switch ─────────────────────────────────────────────────────── */

.dfp-view-switch {
  display: inline-flex;
  flex: none;
  margin-right: 4px;
}

/* The switch gets its own row, so the four views stay reachable at any
 * sidebar width; the track can scroll if a language's labels still overflow. */
.dfp-subhead {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 2px;
  padding: 4px 6px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
  overflow-x: auto;
  scrollbar-width: thin;
}

.dfp-subhead .dfp-view-switch {
  margin-right: 0;
}

.dfp-view-switch .tab {
  padding: 0 10px;
  font-size: 12px;
}

/* ── Week swim lanes ─────────────────────────────────────────────────── */

.dfp-week {
  overflow: hidden;
}

.dfp-week-legend {
  border-top: 0;
  padding-top: 6px;
  padding-bottom: 6px;
}

.dfp-week-scroll {
  flex: 1;
  min-height: 0;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--dsh-scrollbar-thumb, transparent) transparent;
}

.dfp-week-grid,
.dfp-week-headrow {
  display: grid;
  grid-template-columns: 44px repeat(7, minmax(0, 1fr));
  position: relative;
  min-width: 560px;
}

/* The first hour label is centered on the grid's top edge, so the grid needs
 * headroom or the sticky head row paints over it. Margin, not padding: absolute
 * children place against the padding box, so padding would not move them. */
.dfp-week-grid {
  margin-top: 9px;
}

.dfp-week-headrow {
  position: sticky;
  top: 0;
  z-index: 3;
  background: var(--dsw-alias-bg-layer-1);
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}

.dfp-week-corner {
  display: block;
}

.dfp-week-axis {
  position: relative;
  grid-column: 1;
  grid-row: 1;
}

.dfp-week-hour {
  position: absolute;
  right: 8px;
  transform: translateY(-50%);
  font-size: 10px;
  line-height: 12px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.dfp-week-col {
  grid-row: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-left: 1px solid var(--dsw-alias-border-l1, var(--dsw-alias-border-l2));
}

.dfp-week-col.is-today {
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 5%, transparent);
}

.dfp-week-colhead {
  padding: 5px 2px 6px;
  text-align: center;
  min-width: 0;
  border-left: 1px solid var(--dsw-alias-border-l1, var(--dsw-alias-border-l2));
}

.dfp-week-colhead.is-today {
  background: var(--dsw-alias-bg-layer-3);
}

.dfp-wk-head {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
}

.dfp-wk-weekday {
  font-size: 10px;
  line-height: 14px;
  color: var(--dsw-alias-label-tertiary);
}

.dfp-wk-date {
  font-size: 13px;
  line-height: 18px;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}

.dfp-wk-date em {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-primary);
  color: var(--dsw-alias-label-primary-foreground);
  font-style: normal;
  font-weight: 600;
}


.dfp-week-colhead.is-selected,
.dfp-week-col.is-selected .dfp-week-lanes {
  box-shadow: inset 0 0 0 1.5px var(--dsw-alias-border-l4);
}

.dfp-week-lanes {
  position: relative;
  flex: 1;
  min-height: 0;
}

.dfp-week-line {
  position: absolute;
  left: 0;
  right: 0;
  border-top: 1px solid var(--dsw-alias-border-l1, var(--dsw-alias-border-l2));
  opacity: 0.6;
  pointer-events: none;
}

.dfp-week-card {
  position: absolute;
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-height: 18px;
  padding: 2px 4px;
  border: 0;
  border-left: 2.5px solid var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  color: var(--dsw-alias-label-primary);
  text-align: left;
  overflow: hidden;
  cursor: pointer;
  transition: filter 120ms ease;
}

.dfp-week-card:hover {
  filter: brightness(0.97) saturate(1.15);
}

.dfp-week-card:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: -1px;
}

.dfp-week-card-title {
  font-size: 11px;
  line-height: 14px;
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}

.dfp-week-card-summary {
  font-size: 10px;
  line-height: 13px;
  color: var(--dsw-alias-label-secondary);
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.dfp-week-empty {
  position: absolute;
  top: 12px;
  left: 0;
  right: 0;
  text-align: center;
  font-size: 10px;
  color: var(--dsw-alias-label-tertiary);
  opacity: 0.7;
}

/* ── Site badges ─────────────────────────────────────────────────────── */

.dfp-badge {
  display: inline-block;
  flex: none;
  object-fit: contain;
  background: var(--dsw-alias-bg-layer-3);
  vertical-align: -2px;
}

.dfp-badge-fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--dsw-alias-label-primary-foreground);
  font-weight: 600;
  line-height: 1;
  text-transform: uppercase;
}

.dfp-week-card-head {
  display: flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
}

/* The title is the only child allowed to shrink, so a badge never squeezes it
 * into an ellipsis of one character. */
.dfp-week-card-head .dfp-week-card-title {
  flex: 1;
  min-width: 0;
}

/* A card tall enough for two lines says more than an ellipsis does. */
.dfp-week-card.is-tall .dfp-week-card-title {
  white-space: normal;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.dfp-week-card-badge {
  border-radius: 3px;
}

.dfp-event-badge {
  border-radius: 4px;
}

/* ── Legend ──────────────────────────────────────────────────────────── */

.dfp-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  padding: 8px 12px;
  border-top: 1px solid var(--dsw-alias-border-l2);
}

.dfp-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

.dfp-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex: none;
}

/* ── Hover card ──────────────────────────────────────────────────────── */

.dfp-hovercard {
  position: fixed;
  z-index: 9000;
  max-width: 260px;
  min-width: 170px;
  padding: 9px 11px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-prominent, 0 8px 24px rgba(0, 0, 0, 0.14));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 17px;
  pointer-events: none;
}

.dfp-hc-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}

.dfp-hc-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-weight: 600;
}

.dfp-hc-total {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}

.dfp-hc-cats {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: 6px;
}

.dfp-hc-cat {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.dfp-hc-cat-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-hc-muted {
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

.dfp-hc-events {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-top: 8px;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l2);
}

.dfp-hc-event {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary);
}

.dfp-hc-note {
  margin-top: 8px;
  color: var(--dsw-alias-label-tertiary);
}

.dfp-hc-hint {
  margin-top: 8px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
}

/* ── Day header ──────────────────────────────────────────────────────── */

.dfp-day-head {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 6px 6px 6px 8px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}

.dfp-day-heading {
  flex: 1;
  min-width: 0;
  padding-left: 2px;
}

.dfp-day-title {
  display: block;
  font-size: 13px;
  line-height: 18px;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dfp-day-sub {
  display: block;
  font-size: 12px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ── Category filters ────────────────────────────────────────────────── */

.dfp-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  padding: 8px 12px;
}

.dfp-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  height: 24px;
  padding: 0 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-chip:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-chip:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-chip.is-active {
  background: var(--dsw-alias-label-primary);
  border-color: transparent;
  color: var(--dsw-alias-bg-layer-3);
}

.dfp-chip-meta {
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

.dfp-chip.is-active .dfp-chip-meta {
  color: inherit;
  opacity: 0.75;
}

.dfp-chip-clear {
  border-style: dashed;
}

/* ── Goal and review marks ───────────────────────────────────────────── */

.dfp-goal {
  padding: 9px 12px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}

.dfp-goal-title,
.dfp-ratings-title {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
}

.dfp-goal-meta {
  margin-top: 2px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 17px;
  font-variant-numeric: tabular-nums;
}

.dfp-goal-cats {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 10px;
  margin-top: 5px;
}

.dfp-cat {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}

.dfp-goal-empty {
  margin: 3px 0 0;
  padding: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 17px;
}

/* The goal editor: the title row's Set/Edit goal action and the form it opens.
 * The action sits on the title's own line and the form stays in the card, so
 * setting a goal never leaves the day view or pushes the timeline away. */

.dfp-goal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dfp-goal-edit {
  flex: none;
  height: 22px;
  padding: 0 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-goal-edit:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-goal-edit:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-goal-form {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 9px;
}

.dfp-goal-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.dfp-goal-label {
  padding: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
}

.dfp-goal-required {
  margin-left: 2px;
  color: var(--dsw-alias-state-warn-primary);
}

.dfp-goal-input {
  width: 100%;
  height: 27px;
  padding: 0 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  box-sizing: border-box;
}

.dfp-goal-input:focus-visible {
  border-color: var(--dsw-alias-label-tertiary);
  outline: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
}

.dfp-goal-input[aria-invalid='true'] {
  border-color: color-mix(in srgb, var(--dsw-static-red-500) 55%, var(--dsw-alias-border-l2));
}

.dfp-goal-input:disabled {
  opacity: 0.55;
}

.dfp-goal-hint {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
}

.dfp-goal-group {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.dfp-goal-group .dfp-goal-label {
  margin-bottom: 3px;
}

.dfp-goal-checks {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
}

.dfp-goal-check {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}

.dfp-goal-check input {
  flex: none;
  width: 13px;
  height: 13px;
  margin: 0;
  accent-color: var(--dsw-alias-label-primary);
  cursor: inherit;
}

.dfp-goal-check:has(input:disabled) {
  cursor: default;
  opacity: 0.55;
}

.dfp-goal-check-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-goal-error {
  margin: 0;
  color: color-mix(in srgb, var(--dsw-static-red-500) 82%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-goal-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.dfp-goal-save {
  flex: none;
  height: 24px;
  padding: 0 11px;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-label-primary-foreground);
  font-size: 12px;
  line-height: 18px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-goal-save:hover:not(:disabled) {
  opacity: 0.88;
}

.dfp-goal-save:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-goal-save:disabled {
  cursor: default;
  opacity: 0.45;
}

/* A docked sidebar leaves about 280px: the actions stack instead of clipping. */
@container (max-width: 300px) {
  .dfp-goal-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .dfp-goal-save {
    width: 100%;
  }
}

.dfp-ratings {
  padding: 8px 0 5px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}

.dfp-ratings-title {
  padding: 0 12px;
}

.dfp-rating-list {
  list-style: none;
  margin: 2px 0 0;
  padding: 0;
}

.dfp-rating {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0 6px;
  padding: 3px 12px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dfp-rating-time {
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}

.dfp-rating-sep {
  opacity: 0.7;
}

.dfp-rating-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--dsw-alias-label-secondary);
}

.dfp-rating-label .dfp-dot {
  width: 6px;
  height: 6px;
}

.dfp-rating-title {
  flex: 1;
  min-width: 0;
  max-width: 100%;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-rating-id {
  flex: none;
  opacity: 0.75;
  font-variant-numeric: tabular-nums;
}

/* ── Compact goal and review markers ────────────────────────────────── */

/* The month cell stacks its ring and a tiny meta row; the week column head
 * stacks its weekday/date block and the same row. Both stay inside the panel's
 * narrowest width, and a day without data renders nothing at all. */

.dfp-cell-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 4px;
  max-width: 100%;
  min-width: 0;
  min-height: 9px;
}

.dfp-goal-marker {
  box-sizing: border-box;
  position: relative;
  display: inline-block;
  width: 9px;
  height: 9px;
  flex: none;
  border: 1.5px solid var(--dsw-alias-state-business-primary);
  border-radius: 999px;
}

.dfp-goal-marker::after {
  content: '';
  position: absolute;
  inset: 2px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-primary);
}

.dfp-rating-dots {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  flex: none;
}

.dfp-rating-dot {
  width: 5px;
  height: 5px;
  flex: none;
  border-radius: 999px;
}

.dfp-hc-goal {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
  margin-top: 6px;
}

.dfp-hc-label {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
}

.dfp-hc-goal-text {
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}

.dfp-hc-ratings {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 5px;
}

.dfp-hc-rating {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}

.dfp-hc-rating .dfp-dot {
  width: 6px;
  height: 6px;
}

.dfp-hc-rating-label {
  color: var(--dsw-alias-label-secondary);
  font-variant-numeric: tabular-nums;
}

.dfp-week-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 2px 3px;
  min-width: 0;
  margin-top: 2px;
}

.dfp-week-goal {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  max-width: 100%;
  min-width: 0;
  padding: 0 4px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 12%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 15px;
  white-space: nowrap;
}

.dfp-week-goal .dfp-goal-marker {
  width: 7px;
  height: 7px;
  border-width: 1px;
}

.dfp-week-goal .dfp-goal-marker::after {
  inset: 1px;
}

.dfp-week-goal-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}

/* The calendar's rings grow with the panel, so their meta row grows with them. */
@container (min-width: 470px) {
  .dfp-cell-meta {
    gap: 5px;
    min-height: 10px;
  }
  .dfp-goal-marker {
    width: 10px;
    height: 10px;
  }
  .dfp-rating-dots {
    gap: 2.5px;
  }
  .dfp-rating-dot {
    width: 6px;
    height: 6px;
  }
}

@container (min-width: 640px) {
  .dfp-cell-meta {
    gap: 6px;
    min-height: 11px;
  }
  .dfp-goal-marker {
    width: 11px;
    height: 11px;
    border-width: 1.75px;
  }
  .dfp-goal-marker::after {
    inset: 2.5px;
  }
  .dfp-rating-dots {
    gap: 3px;
  }
  .dfp-rating-dot {
    width: 7px;
    height: 7px;
  }
}

/* ── Timeline ────────────────────────────────────────────────────────── */

.dfp-events {
  list-style: none;
  margin: 0;
  padding: 0;
}

.dfp-event {
  display: flex;
  gap: 10px;
  padding: 9px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, var(--dsw-alias-border-l2));
}

.dfp-event-time {
  flex: none;
  width: 56px;
  font-size: 12px;
  line-height: 17px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
}

.dfp-event-duration {
  display: block;
  color: var(--dsw-alias-label-tertiary);
  opacity: 0.85;
}

.dfp-event-body {
  min-width: 0;
  flex: 1;
}

.dfp-event-title {
  display: block;
  font-size: 13px;
  line-height: 19px;
  color: var(--dsw-alias-label-primary);
  overflow-wrap: anywhere;
}

.dfp-event-meta {
  display: flex;
  align-items: center;
  gap: 5px;
  flex-wrap: wrap;
  margin-top: 1px;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
}

.dfp-event-summary {
  margin: 4px 0 0;
  font-size: 12px;
  line-height: 17px;
  color: var(--dsw-alias-label-secondary);
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* Card review: the quiet per-card Edit/Delete entries and the inline forms they
 * open. The two controls stay hidden until the row is hovered or holds focus,
 * and are always visible on a touch device, where there is no hover to reveal
 * them. Both the edit form and the delete confirmation stay inside the card
 * row, so reviewing a card never leaves the day view. */

.dfp-event-head {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.dfp-event-head .dfp-event-title {
  flex: 1;
  min-width: 0;
}

.dfp-event-actions {
  flex: none;
  display: flex;
  align-items: center;
  gap: 4px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 120ms ease;
}

.dfp-event:hover .dfp-event-actions,
.dfp-event:focus-within .dfp-event-actions {
  opacity: 1;
  pointer-events: auto;
}

@media (hover: none) {
  .dfp-event-actions {
    opacity: 1;
    pointer-events: auto;
  }
}

.dfp-event-action {
  height: 20px;
  padding: 0 7px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 15px;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-event-action:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-event-action.is-danger {
  color: color-mix(in srgb, var(--dsw-static-red-500) 78%, var(--dsw-alias-label-secondary));
}

.dfp-event-action.is-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-static-red-500) 12%, transparent);
  color: color-mix(in srgb, var(--dsw-static-red-500) 88%, var(--dsw-alias-label-primary));
}

.dfp-event-action.is-confirm {
  border-color: color-mix(in srgb, var(--dsw-static-red-500) 42%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dsw-static-red-500) 12%, transparent);
  color: color-mix(in srgb, var(--dsw-static-red-500) 82%, var(--dsw-alias-label-primary));
  font-weight: 600;
}

.dfp-event-action.is-confirm:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-static-red-500) 20%, transparent);
}

.dfp-event-action:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-event-action:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-event-edit {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 3px;
}

.dfp-event-edit-fields {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.dfp-event-field {
  display: flex;
  flex: 1 1 140px;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.dfp-event-label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 15px;
}

.dfp-event-input,
.dfp-event-select {
  width: 100%;
  height: 27px;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  box-sizing: border-box;
}

.dfp-event-select {
  cursor: pointer;
}

.dfp-event-input:focus-visible,
.dfp-event-select:focus-visible {
  border-color: var(--dsw-alias-label-tertiary);
  outline: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
}

.dfp-event-input[aria-invalid='true'],
.dfp-event-select[aria-invalid='true'] {
  border-color: color-mix(in srgb, var(--dsw-static-red-500) 55%, var(--dsw-alias-border-l2));
}

.dfp-event-input:disabled,
.dfp-event-select:disabled {
  opacity: 0.55;
}

.dfp-event-edit-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.dfp-event-save {
  flex: none;
  height: 24px;
  padding: 0 11px;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-label-primary-foreground);
  font-size: 12px;
  line-height: 18px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-event-save:hover:not(:disabled) {
  opacity: 0.88;
}

.dfp-event-save:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-event-save:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-event-confirm {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin-top: 3px;
  padding: 7px 9px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-static-red-500) 34%, var(--dsw-alias-border-l1));
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-static-red-500) 7%, transparent);
}

.dfp-event-confirm-text {
  margin: 0;
  color: color-mix(in srgb, var(--dsw-static-red-500) 78%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-event-confirm-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.dfp-event-error {
  margin: 0;
  color: color-mix(in srgb, var(--dsw-static-red-500) 82%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

/* A docked sidebar leaves about 280px: the two fields stack instead of pushing
 * the select past the card's edge. */
@container (max-width: 300px) {
  .dfp-event-edit-fields {
    flex-direction: column;
    align-items: stretch;
  }
}

/* Card quick look: the per-card play entry and the overlay it opens.
 *
 * The entry rides the card's quiet action row, so it appears with Edit/Delete
 * on hover or focus and stays visible on a touch device. The overlay portals
 * under the document body; a dimmed backdrop sits over the whole app, and the
 * dialog holds one media area plus its controls. The video/frame area keeps its
 * own aspect and never grows past half the viewport, so the controls stay
 * reachable on a short window; the phone-width query tightens the padding and
 * the media cap again. */

.dfp-event-action.is-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  padding: 0;
}

.dfp-quicklook-overlay {
  position: fixed;
  inset: 0;
  z-index: 9100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: color-mix(in srgb, #000 44%, transparent);
}

.dfp-quicklook {
  display: flex;
  flex-direction: column;
  width: min(760px, 100%);
  max-height: min(660px, 100%);
  min-height: 0;
  overflow: hidden;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-lg);
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-prominent, 0 8px 24px rgba(0, 0, 0, 0.24));
  color: var(--dsw-alias-label-primary);
}

.dfp-quicklook-head {
  display: flex;
  flex: none;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 12px 9px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
}

.dfp-quicklook-heading {
  flex: 1;
  min-width: 0;
}

.dfp-quicklook-title {
  display: block;
  overflow: hidden;
  font-size: 13px;
  line-height: 19px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-quicklook-sub {
  display: block;
  overflow: hidden;
  margin-top: 1px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-quicklook-close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dfp-quicklook-close:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-quicklook-close:focus-visible,
.dfp-quicklook-control:focus-visible,
.dfp-quicklook-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-quicklook-body {
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: auto;
  padding: 12px;
}

.dfp-quicklook-player {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.dfp-quicklook-video {
  display: block;
  width: 100%;
  max-height: min(440px, 52vh);
  border-radius: var(--dsw-radius-md);
  background: #000;
}

.dfp-quicklook-frame {
  display: block;
  width: 100%;
  max-height: min(440px, 52vh);
  margin: 0 auto;
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-3);
  object-fit: contain;
}

.dfp-quicklook-controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.dfp-quicklook-control {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}

.dfp-quicklook-control:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-quicklook-control:disabled {
  cursor: default;
  opacity: 0.4;
}

.dfp-quicklook-caption {
  min-width: 90px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.dfp-quicklook-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 40px 24px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
  text-align: center;
}

.dfp-quicklook-state-title {
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}

.dfp-quicklook-state-detail {
  max-width: 46ch;
  overflow-wrap: anywhere;
}

.dfp-quicklook-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0;
  color: color-mix(in srgb, var(--dsw-static-red-500) 82%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-quicklook-button {
  flex: none;
  height: 24px;
  padding: 0 11px;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-label-primary-foreground);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-quicklook-button:hover {
  opacity: 0.88;
}

@media (max-width: 560px) {
  .dfp-quicklook-overlay {
    padding: 10px;
  }

  .dfp-quicklook {
    max-height: 100%;
  }

  .dfp-quicklook-body {
    padding: 9px;
  }

  .dfp-quicklook-video,
  .dfp-quicklook-frame {
    max-height: 44vh;
  }
}

/* ── States ──────────────────────────────────────────────────────────── */

.dfp-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 36px 24px;
  text-align: center;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
}

.dfp-state-title {
  color: var(--dsw-alias-label-secondary);
  font-size: 13px;
}

.dfp-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-3);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
}

.dfp-banner span {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-note {
  margin: 0;
  padding: 10px 12px;
  border-top: 1px solid var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 17px;
}

/* ── Journal insights ────────────────────────────────────────────────── */

.dfp-insights {
  gap: 10px;
  padding: 10px;
  background:
    radial-gradient(120% 70% at 100% 0%, color-mix(in srgb, var(--dsw-static-blue-500) 7%, transparent), transparent 60%),
    var(--dsw-alias-bg-base);
}

.dfp-insights-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 2px 2px 0;
}

.dfp-insights-heading {
  flex: 1;
  min-width: 0;
}

.dfp-insights-title {
  display: block;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  line-height: 20px;
  font-weight: 600;
  letter-spacing: -0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-insights-sub {
  display: block;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

/* One tinted card per source; the accent rides the stripe and the count. */

.dfp-insights-section {
  --dfp-accent: var(--dsw-static-blue-500);
  position: relative;
  overflow: hidden;
  flex: none;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: color-mix(in srgb, var(--dfp-accent) 3.5%, var(--dsw-alias-bg-layer-1));
  box-shadow: var(--dsw-elevation-soft);
}

.dfp-insights-section::before {
  content: '';
  position: absolute;
  top: 12px;
  bottom: 12px;
  inset-inline-start: 0;
  width: 3px;
  border-radius: 0 999px 999px 0;
  background: var(--dfp-accent);
  opacity: 0.85;
}

.dfp-insights-section.is-tasks {
  --dfp-accent: var(--dsw-static-blue-500);
}

.dfp-insights-section.is-review {
  --dfp-accent: var(--dsw-static-amber-500);
}

.dfp-insights-section.is-memory {
  --dfp-accent: color-mix(in srgb, var(--dsw-static-blue-500) 42%, var(--dsw-static-red-500));
}

.dfp-insights-section.is-reflections {
  --dfp-accent: var(--dsw-static-green-500);
}

.dfp-insights-section.is-briefs {
  --dfp-accent: color-mix(in srgb, var(--dsw-static-blue-500) 55%, var(--dsw-static-green-500));
}

.dfp-insights-section.is-closes {
  --dfp-accent: color-mix(in srgb, var(--dsw-static-amber-500) 42%, var(--dsw-static-blue-500));
}

.dfp-insights-section-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px 12px 8px 14px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
}

.dfp-insights-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 3px;
  background: var(--dfp-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dfp-accent) 16%, transparent);
}

.dfp-insights-section-title {
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-insights-count {
  flex: none;
  min-width: 20px;
  height: 18px;
  margin-left: auto;
  padding: 0 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dfp-accent) 14%, transparent);
  color: color-mix(in srgb, var(--dfp-accent) 80%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 18px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.dfp-insights-list {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 2px 0 4px;
  list-style: none;
}

.dfp-insights-row {
  padding: 8px 12px 8px 14px;
  transition: background 120ms ease;
}

.dfp-insights-row + .dfp-insights-row {
  border-top: 0.5px solid var(--dsw-alias-border-l1);
}

.dfp-insights-row:hover {
  background: color-mix(in srgb, var(--dfp-accent) 6%, transparent);
}

.dfp-insights-row-head {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}

.dfp-insights-row-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 19px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-insights-badge {
  display: inline-flex;
  align-items: center;
  flex: none;
  height: 17px;
  padding: 0 6px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--dfp-accent) 13%, transparent);
  color: color-mix(in srgb, var(--dfp-accent) 78%, var(--dsw-alias-label-primary));
  font-size: 10px;
  line-height: 17px;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-transform: lowercase;
}

.dfp-insights-badge.is-warn {
  background: color-mix(in srgb, var(--dsw-static-amber-500) 16%, transparent);
  color: var(--dsw-static-amber-600);
}

/* Kind colours keep the review / memory / reflection badges readable. */

.dfp-insights-badge.is-loop,
.dfp-insights-badge.is-correction {
  background: color-mix(in srgb, var(--dsw-static-amber-500) 15%, transparent);
  color: var(--dsw-static-amber-600);
}

.dfp-insights-badge.is-distillation,
.dfp-insights-badge.is-week {
  background: color-mix(in srgb, var(--dsw-static-blue-500) 14%, transparent);
  color: var(--dsw-static-blue-600);
}

.dfp-insights-badge.is-improvement,
.dfp-insights-badge.is-day,
.dfp-insights-badge.is-preference {
  background: color-mix(in srgb, var(--dsw-static-green-500) 15%, transparent);
  color: color-mix(in srgb, var(--dsw-static-green-500) 70%, var(--dsw-alias-label-primary));
}

.dfp-insights-badge.is-task_proposal {
  background: color-mix(in srgb, var(--dsw-static-blue-500) 42%, var(--dsw-static-red-500) 12%, transparent);
  color: color-mix(in srgb, var(--dsw-static-blue-500) 55%, var(--dsw-static-red-500));
}

.dfp-insights-meta {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 0 5px;
  margin-top: 3px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dfp-insights-kind {
  color: var(--dsw-alias-label-secondary);
}

.dfp-insights-num,
.dfp-insights-period,
.dfp-insights-target {
  font-variant-numeric: tabular-nums;
}

.dfp-insights-sep {
  opacity: 0.7;
}

.dfp-insights-date {
  display: inline-flex;
  align-items: center;
  height: 17px;
  padding: 0 6px;
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10.5px;
  font-variant-numeric: tabular-nums;
  line-height: 17px;
}

.dfp-insights-progress {
  display: block;
  overflow: hidden;
  width: 96px;
  height: 3px;
  margin-top: 7px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--dfp-accent) 16%, transparent);
}

.dfp-insights-progress > span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--dfp-accent), color-mix(in srgb, var(--dfp-accent) 55%, white));
}

.dfp-insights-body {
  display: -webkit-box;
  overflow: hidden;
  margin: 4px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 17px;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.dfp-insights-empty {
  margin: 0;
  padding: 9px 12px 9px 14px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 17px;
}

/* The read-only Briefs list. Each row is one button: the badge, title, and
 * stored date sit on the head, and the full body folds out underneath it. The
 * list row carries no padding of its own so the whole head is the target. */

.dfp-brief {
  padding: 0;
}

/* The head owns the hover tint; the row itself stays flat. */
.dfp-brief:hover {
  background: transparent;
}

.dfp-brief-head {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 8px 10px 8px 14px;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.dfp-brief-head:hover {
  background: color-mix(in srgb, var(--dfp-accent) 6%, transparent);
}

.dfp-brief-head:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: -2px;
}

.dfp-brief-head .dfp-insights-row-title {
  flex: 1;
}

.dfp-brief-head .dfp-insights-date {
  flex: none;
}

/* The fold mark: a small rotated corner that points down when closed. */
.dfp-brief-chevron {
  flex: none;
  width: 7px;
  height: 7px;
  margin-inline-start: 3px;
  border-right: 1.5px solid var(--dsw-alias-label-tertiary);
  border-bottom: 1.5px solid var(--dsw-alias-label-tertiary);
  transform: rotate(45deg) translate(-1px, -1px);
  transition: transform 120ms ease;
}

.dfp-brief-chevron.is-open {
  transform: rotate(-135deg) translate(-1px, -1px);
}

.dfp-brief-body {
  padding: 0 12px 10px 14px;
}

/* The stored body is shown verbatim: newlines and the closing
 * "Memory health: …" paragraph keep their shape, and long words wrap. */
.dfp-brief-text {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* A docked sidebar leaves about 280px: the date drops under the title on its
 * own line instead of squeezing the title into the chevron. */
@container (max-width: 300px) {
  .dfp-brief-head {
    flex-wrap: wrap;
  }

  .dfp-brief-head .dfp-insights-date {
    order: 3;
    flex-basis: 100%;
  }
}

/* The read-only Close history list. One compact head per run — job badge, the
 * day or week it covers, the status word, the retry count, and the stored
 * updated date — with a stored failure or skip reason folded to one line
 * underneath. The row is display-only: no hover target, no button. */

.dfp-close-row {
  padding: 8px 12px 9px 14px;
}

.dfp-close-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
}

.dfp-close-job {
  flex: none;
  height: 17px;
  padding: 0 6px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--dfp-accent) 13%, transparent);
  color: color-mix(in srgb, var(--dfp-accent) 78%, var(--dsw-alias-label-primary));
  font-size: 10px;
  line-height: 17px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

/* The day or week label takes the free width and may wrap on a docked sidebar
 * instead of pushing the status and date off the row. */
.dfp-close-day {
  flex: 1 1 auto;
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

.dfp-close-status {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 16px;
  font-weight: 600;
}

/* A running or pending close stays neutral; only a completed close is green,
 * and a failed or skipped one takes the restrained amber warning. */
.dfp-close-status.is-running {
  color: var(--dsw-alias-label-secondary);
}

.dfp-close-status.is-complete {
  color: color-mix(in srgb, var(--dsw-static-green-500) 72%, var(--dsw-alias-label-primary));
}

.dfp-close-status.is-failed,
.dfp-close-status.is-skipped {
  color: var(--dsw-static-amber-600);
}

.dfp-close-row.is-failed,
.dfp-close-row.is-skipped {
  background: color-mix(in srgb, var(--dsw-static-amber-500) 5%, transparent);
}

.dfp-close-attempts {
  flex: none;
  padding: 0 5px;
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-tertiary);
  font-size: 10px;
  line-height: 15px;
  font-variant-numeric: tabular-nums;
}

.dfp-close-updated {
  flex: none;
  margin-inline-start: auto;
}

/* The stored failure or skip reason shown as one line; the full text stays in
 * the element's title and label, so a long message never widens the panel. */
.dfp-close-error {
  overflow: hidden;
  margin: 4px 0 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.dfp-close-row.is-failed .dfp-close-error,
.dfp-close-row.is-skipped .dfp-close-error {
  color: var(--dsw-static-amber-600);
}

/* The ToDo-style add row under an editable section. */

.dfp-insights-add {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 2px 12px 10px 14px;
}

.dfp-insights-add-input {
  flex: 1;
  min-width: 0;
  height: 27px;
  padding: 0 10px;
  border: 0.5px dashed color-mix(in srgb, var(--dfp-accent) 42%, var(--dsw-alias-border-l2));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
}

.dfp-insights-add-input::placeholder {
  color: var(--dsw-alias-label-tertiary);
}

.dfp-insights-add-input:focus-visible {
  border-style: solid;
  border-color: var(--dfp-accent);
  outline: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dfp-accent) 16%, transparent);
}

.dfp-insights-add-button {
  flex: none;
  height: 27px;
  padding: 0 12px;
  border: 0.5px solid color-mix(in srgb, var(--dfp-accent) 30%, var(--dsw-alias-border-l2));
  border-radius: 8px;
  background: color-mix(in srgb, var(--dfp-accent) 12%, transparent);
  color: color-mix(in srgb, var(--dfp-accent) 82%, var(--dsw-alias-label-primary));
  font-size: 12px;
  line-height: 18px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-insights-add-button:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dfp-accent) 20%, transparent);
}

.dfp-insights-add-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-insights-add-button:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-insights-add-error {
  margin: 0;
  padding: 0 12px 8px 14px;
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
}

/* Review decisions and session unlinks.
 *
 * One quiet action row per review item: the kind's forward decision (Keep for
 * a distillation/loop, Accept for an improvement/task proposal) is the tinted
 * primary; Discard stays secondary; "Don't suggest again" is the restrained
 * danger action and opens an inline confirm instead of a browser dialog. The
 * row wraps rather than clips when the right Sidebar is docked narrow. */

.dfp-insights-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 7px;
}

.dfp-insights-action {
  height: 23px;
  padding: 0 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-insights-action.is-primary {
  border-color: color-mix(in srgb, var(--dfp-accent) 36%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dfp-accent) 13%, transparent);
  color: color-mix(in srgb, var(--dfp-accent) 82%, var(--dsw-alias-label-primary));
  font-weight: 600;
}

.dfp-insights-action.is-danger {
  color: color-mix(in srgb, var(--dsw-static-red-500) 78%, var(--dsw-alias-label-secondary));
}

.dfp-insights-action.is-confirm {
  border-color: color-mix(in srgb, var(--dsw-static-red-500) 42%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dsw-static-red-500) 12%, transparent);
  color: color-mix(in srgb, var(--dsw-static-red-500) 82%, var(--dsw-alias-label-primary));
  font-weight: 600;
}

.dfp-insights-action:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-insights-action.is-primary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dfp-accent) 22%, transparent);
  color: color-mix(in srgb, var(--dfp-accent) 86%, var(--dsw-alias-label-primary));
}

.dfp-insights-action.is-danger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-static-red-500) 12%, transparent);
  color: color-mix(in srgb, var(--dsw-static-red-500) 88%, var(--dsw-alias-label-primary));
}

.dfp-insights-action.is-confirm:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-static-red-500) 20%, transparent);
}

.dfp-insights-action:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-insights-action:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-insights-working {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dfp-insights-confirm {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 7px;
  padding: 5px 8px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-static-red-500) 34%, var(--dsw-alias-border-l1));
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-static-red-500) 7%, transparent);
}

.dfp-insights-confirm-text {
  flex: 1;
  min-width: 116px;
  color: color-mix(in srgb, var(--dsw-static-red-500) 78%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
}

.dfp-insights-action-error {
  margin: 0;
  padding: 4px 0 0;
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
}

/* The linked days under a long task: a day chip each with a quiet Unlink. */

.dfp-insights-sessions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 6px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dfp-insights-session {
  display: inline-flex;
  align-items: center;
  gap: 2px;
}

.dfp-insights-session-unlink {
  height: 19px;
  padding: 0 5px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font: inherit;
  font-size: 10.5px;
  line-height: 16px;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
  text-underline-offset: 2px;
  white-space: nowrap;
  cursor: pointer;
}

.dfp-insights-session-unlink:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-static-red-500) 10%, transparent);
  color: color-mix(in srgb, var(--dsw-static-red-500) 85%, var(--dsw-alias-label-primary));
}

.dfp-insights-session-unlink:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-insights-session-unlink:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-insights-session-error {
  margin: 3px 0 0;
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
}

/* A docked sidebar leaves about 280px; the action row wraps instead of
 * narrowing every button below a readable tap size. */
@container (max-width: 300px) {
  .dfp-insights-actions {
    gap: 4px;
  }

  .dfp-insights-action {
    flex: 1 1 auto;
  }
}

/* The empty journal explains the view instead of showing one bare line. */

.dfp-insights-intro {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 14px;
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--dsw-static-blue-500) 9%, transparent),
      color-mix(in srgb, var(--dsw-static-blue-500) 42%, var(--dsw-static-red-500) 6%, transparent) 52%,
      color-mix(in srgb, var(--dsw-static-green-500) 7%, transparent)
    ),
    var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
}

.dfp-insights-intro-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 20px;
}

.dfp-insights-intro-body {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.dfp-insights-intro-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 2px 0 0;
  padding: 0;
  list-style: none;
}

.dfp-insights-intro-item {
  --dfp-accent: var(--dsw-static-blue-500);
  display: flex;
  gap: 9px;
  align-items: flex-start;
}

.dfp-insights-intro-item:nth-child(2) {
  --dfp-accent: var(--dsw-static-amber-500);
}

.dfp-insights-intro-item:nth-child(3) {
  --dfp-accent: color-mix(in srgb, var(--dsw-static-blue-500) 42%, var(--dsw-static-red-500));
}

.dfp-insights-intro-item:nth-child(4) {
  --dfp-accent: var(--dsw-static-green-500);
}

.dfp-insights-intro-item .dfp-insights-badge {
  margin-top: 1px;
}

.dfp-insights-intro-text {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.dfp-insights-intro-hint {
  margin: 2px 0 0;
  padding-top: 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-tertiary);
  font-size: 11.5px;
  line-height: 17px;
}

/* The capture card offered right after a task add: it asks, previews the
 * matched days, and links them, all in one accent card above the sections. */

.dfp-insights-capture {
  --dfp-accent: var(--dsw-static-blue-500);
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 7px;
  padding: 12px 14px;
  border: 0.5px solid color-mix(in srgb, var(--dfp-accent) 32%, var(--dsw-alias-border-l1));
  border-radius: 12px;
  background:
    linear-gradient(
      155deg,
      color-mix(in srgb, var(--dfp-accent) 10%, transparent),
      color-mix(in srgb, var(--dfp-accent) 3%, transparent) 60%
    ),
    var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
}

.dfp-insights-capture-title {
  margin: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  font-weight: 600;
  line-height: 19px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-insights-capture-body {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
}

.dfp-insights-capture-summary {
  margin: 0;
  color: color-mix(in srgb, var(--dfp-accent) 78%, var(--dsw-alias-label-primary));
  font-size: 12px;
  font-weight: 600;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
}

.dfp-insights-capture-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.dfp-insights-capture-row {
  display: flex;
  align-items: baseline;
  gap: 8px;
  min-width: 0;
  padding: 3px 0;
}

.dfp-insights-capture-date {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

.dfp-insights-capture-minutes {
  flex: none;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
}

.dfp-insights-capture-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary);
  font-size: 11.5px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-insights-capture-more {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dfp-insights-capture-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 1px;
}

.dfp-insights-capture-button {
  height: 26px;
  padding: 0 12px;
  border: 0.5px solid color-mix(in srgb, var(--dfp-accent) 30%, var(--dsw-alias-border-l2));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-insights-capture-button.is-primary {
  background: color-mix(in srgb, var(--dfp-accent) 13%, transparent);
  color: color-mix(in srgb, var(--dfp-accent) 82%, var(--dsw-alias-label-primary));
  font-weight: 600;
}

.dfp-insights-capture-button:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dfp-accent) 20%, transparent);
  color: color-mix(in srgb, var(--dfp-accent) 82%, var(--dsw-alias-label-primary));
}

.dfp-insights-capture-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-insights-capture-button:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-insights-capture-error {
  margin: 0;
  padding-top: 6px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
}

/* The native capture status strip above the journal sections: one quiet line
 * with a tone dot, the state copy, and (when capture is configured) today's
 * frame count plus Pause/Resume. Off is gray, paused or unpermitted is amber,
 * recording is green; the strip never replaces the sections below it. */

.dfp-capture-line {
  --dfp-capture-tone: var(--dsw-alias-label-tertiary);
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 7px 11px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dfp-capture-tone) 4%, var(--dsw-alias-bg-layer-1));
  box-shadow: var(--dsw-elevation-soft);
}

.dfp-capture-line.is-on {
  --dfp-capture-tone: var(--dsw-static-green-500);
}

.dfp-capture-line.is-warn {
  --dfp-capture-tone: var(--dsw-static-amber-500);
}

.dfp-capture-line.is-off {
  --dfp-capture-tone: var(--dsw-alias-label-tertiary);
}

.dfp-capture-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 999px;
  background: var(--dfp-capture-tone);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dfp-capture-tone) 16%, transparent);
}

.dfp-capture-copy {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
}

.dfp-capture-state {
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 17px;
  font-weight: 600;
  white-space: nowrap;
}

.dfp-capture-hint {
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The active capture source the strip reports: the Dayflow app's database or
 * the owned native journal. It is context, not a warning, so it keeps the quiet
 * secondary tone; on a narrow sidebar it wraps inside its own flex item rather
 * than widening the strip or clipping the backend name. */
.dfp-capture-source {
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-capture-side {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.dfp-capture-frames {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.dfp-capture-button {
  height: 24px;
  padding: 0 11px;
  border: 0.5px solid color-mix(in srgb, var(--dfp-capture-tone) 32%, var(--dsw-alias-border-l2));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 17px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-capture-button:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dfp-capture-tone) 18%, transparent);
  color: var(--dsw-alias-label-primary);
}

.dfp-capture-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-capture-button:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-capture-off-hint {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
}

.dfp-capture-error {
  flex-basis: 100%;
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
}

/* The first-run guide under the capture strip: it appears only while the host
 * reports first_run (no Dayflow database, no owned journal, capture off) and
 * lists the settings that switch native capture on plus the automatic source
 * switch. Its single action asks the host to write capture.enabled: true for the
 * profile; the other settings stay manual edits, so the card still adds no tab,
 * header, or second view beyond that one button. The card wraps and hyphen-free
 * breaks on a narrow sidebar; only host tokens are used, so both light and dark
 * themes adapt on their own. */

.dfp-first-run {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 8px;
  padding: 12px 13px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-left: 2.5px solid var(--dsw-static-blue-500);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
}

/* A denied Screen Recording permission is the card's one amber state: the
 * permission, not the profile switch, is what has to change first, so the left
 * accent and the warning box below take the warning tone while the capture
 * action stays on screen as a disabled label saying why. */

.dfp-first-run.is-blocked {
  border-left-color: var(--dsw-static-amber-600);
}

.dfp-first-run-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 12.5px;
  font-weight: 600;
  line-height: 18px;
  overflow-wrap: anywhere;
}

.dfp-first-run-body {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 17px;
  overflow-wrap: anywhere;
}

/* The blocked-permission warning inside the card: a tinted box that names the
 * exact System Settings path and the host app, in the warning tone the capture
 * strip already uses for the same condition. It carries one link — the deep
 * link that opens the Screen Recording pane — drawn in the warning tone so the
 * action reads as part of the warning rather than as a second card control. */

.dfp-first-run-warning {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 9px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-static-amber-500) 38%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-static-amber-500) 12%, transparent);
}

.dfp-first-run-warning-title {
  margin: 0;
  color: var(--dsw-static-amber-600);
  font-size: 11.5px;
  line-height: 17px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.dfp-first-run-warning-body {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

/* The warning's one link: an ordinary anchor into the Screen Recording pane.
 * It sits at its own width so its focus ring hugs the label, and it takes the
 * amber tone rather than the guides' blue so it is not read as another action
 * button. The href is the view's constant, not copy, so nothing here changes
 * with the language. */

.dfp-first-run-warning-link {
  align-self: flex-start;
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
  text-underline-offset: 2px;
  overflow-wrap: anywhere;
}

.dfp-first-run-warning-link:hover {
  color: color-mix(in srgb, var(--dsw-static-amber-600) 78%, var(--dsw-alias-label-primary));
}

.dfp-first-run-warning-link:focus-visible {
  border-radius: 3px;
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-first-run-steps {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding-left: 18px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 17px;
}

.dfp-first-run-step {
  overflow-wrap: anywhere;
}

.dfp-first-run-docs {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
  margin: 0;
  padding-top: 8px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
}

.dfp-first-run-link {
  color: var(--dsw-alias-state-business-primary, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  text-decoration: underline;
  text-decoration-color: color-mix(in srgb, currentColor 45%, transparent);
  text-underline-offset: 2px;
  overflow-wrap: anywhere;
}

.dfp-first-run-link:hover {
  color: var(--dsw-alias-label-primary);
}

.dfp-first-run-link:focus-visible {
  border-radius: 3px;
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-first-run-footnote {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 15px;
  overflow-wrap: anywhere;
}

/* The card's one action: it sits on its own row between the steps and the
 * setup notes, filled with the guide's blue accent so the next step reads as a
 * button, not another line of copy. Pending disables it; success replaces it
 * with the restart notice, and a failure prints one shortened line underneath
 * while the button stays so the user can retry. */

.dfp-first-run-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
}

.dfp-first-run-action {
  flex: none;
  height: 26px;
  padding: 0 12px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-static-blue-500) 32%, var(--dsw-alias-border-l2));
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-static-blue-500) 13%, transparent);
  color: color-mix(in srgb, var(--dsw-static-blue-500) 82%, var(--dsw-alias-label-primary));
  font: inherit;
  font-size: 11.5px;
  line-height: 17px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-first-run-action:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-static-blue-500) 22%, transparent);
  color: color-mix(in srgb, var(--dsw-static-blue-500) 88%, var(--dsw-alias-label-primary));
}

.dfp-first-run-action:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-first-run-action:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-first-run-result {
  flex-basis: 100%;
  margin: 0;
  color: color-mix(in srgb, var(--dsw-static-green-500) 72%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-first-run-error {
  flex-basis: 100%;
  margin: 0;
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

/* The analysis status strip sits directly under the capture line: the same
 * quiet shape one step smaller, and deliberately without any control. Grey is
 * off or a stopped worker, amber is a gate the profile has to unblock, green is
 * a live worker; the call/token budget and any failure count sit on the right.
 * Only host tokens are used, so both light and dark themes adapt on their own. */

.dfp-analysis-line {
  --dfp-analysis-tone: var(--dsw-alias-label-tertiary);
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 6px 11px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: color-mix(in srgb, var(--dfp-analysis-tone) 3%, var(--dsw-alias-bg-layer-1));
  box-shadow: var(--dsw-elevation-soft);
}

.dfp-analysis-line.is-on {
  --dfp-analysis-tone: var(--dsw-static-green-500);
}

.dfp-analysis-line.is-warn {
  --dfp-analysis-tone: var(--dsw-static-amber-500);
}

.dfp-analysis-line.is-off {
  --dfp-analysis-tone: var(--dsw-alias-label-tertiary);
}

.dfp-analysis-dot {
  flex: none;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dfp-analysis-tone);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dfp-analysis-tone) 14%, transparent);
}

.dfp-analysis-copy {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
}

.dfp-analysis-state {
  color: var(--dsw-alias-label-primary);
  font-size: 11.5px;
  line-height: 16px;
  font-weight: 600;
  white-space: nowrap;
}

/* The active model the next analysis call would use: the named entry's label,
 * or its provider/model pair, behind the consent destination word. It is
 * context, not a warning, so it keeps the quiet secondary tone; on a narrow
 * sidebar it wraps inside its own flex item rather than widening the strip. */
.dfp-analysis-model {
  min-width: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-analysis-hint {
  overflow: hidden;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dfp-analysis-last {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* The one-sentence consent disclosure. It takes its own full-width row so a
 * narrow sidebar wraps it instead of clipping the privacy copy; it stays quiet
 * because it is context, not a warning. */
.dfp-analysis-privacy {
  flex: 1 1 100%;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 15px;
  white-space: normal;
}

.dfp-analysis-side {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.dfp-analysis-failed {
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}

.dfp-analysis-budget {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* The scheduled close strip is the third and slimmest status line: the day
 * boundary, the last stored close, the weekly close, and the catch-up window in
 * one quiet row with no control of its own. Grey is disabled automation, amber
 * is a failed last close, green is a live schedule; wrapping on a narrow sidebar
 * is the normal case, so the copy keeps its own flex-wrap. Only host tokens are
 * used, so both light and dark themes adapt on their own. */

.dfp-close-line {
  --dfp-close-tone: var(--dsw-alias-label-tertiary);
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 3px 11px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dfp-close-tone) 3%, transparent);
}

.dfp-close-line.is-on {
  --dfp-close-tone: var(--dsw-static-green-500);
}

.dfp-close-line.is-warn {
  --dfp-close-tone: var(--dsw-static-amber-500);
}

.dfp-close-line.is-off {
  --dfp-close-tone: var(--dsw-alias-label-tertiary);
}

.dfp-close-dot {
  flex: none;
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: var(--dfp-close-tone);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--dfp-close-tone) 12%, transparent);
}

.dfp-close-copy {
  display: flex;
  flex: 1;
  min-width: 0;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 5px;
}

.dfp-close-state {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}

.dfp-close-last,
.dfp-close-weekly,
.dfp-close-catchup {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
}

.dfp-close-running {
  color: var(--dfp-close-tone);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  white-space: nowrap;
}


/* The Storage block under the three status lines: a collapsible card that
 * reports the plugin's own media roots — the frames directory and, when the
 * host answers it, the native video recordings directory — and carries its one
 * destructive action. The head is a real button — chevron, title, and, while
 * open, the media summary — so the block costs one quiet row while closed; its
 * body lists the read's numbers as a compact label/value grid, groups the
 * recordings rows under their own small heading, and keeps each directory path
 * in the host's code font, selectable, because that is the one value worth
 * copying. Cleanup reuses the review queue's inline-confirmation pattern: each
 * target's two danger choices swap into one confirm box, never a browser
 * dialog, and the result line stays outside that box so it remains readable
 * after the last file is gone. Colour comes only from host tokens, so both
 * themes adapt on their own. */

.dfp-storage {
  flex: none;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 10px;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
}

.dfp-storage-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  margin: 0;
  padding: 6px 11px;
  border: 0;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.dfp-storage-toggle:hover {
  background: color-mix(in srgb, var(--dsw-static-blue-500) 5%, transparent);
}

.dfp-storage-toggle:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: -2px;
}

/* The fold mark: the same small rotated corner the brief rows use. */
.dfp-storage-chevron {
  flex: none;
  width: 7px;
  height: 7px;
  border-right: 1.5px solid var(--dsw-alias-label-tertiary);
  border-bottom: 1.5px solid var(--dsw-alias-label-tertiary);
  transform: rotate(45deg) translate(-1px, -1px);
  transition: transform 120ms ease;
}

.dfp-storage-chevron.is-open {
  transform: rotate(-135deg) translate(-1px, -1px);
}

.dfp-storage-title {
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 17px;
  font-weight: 600;
  white-space: nowrap;
}

.dfp-storage-summary {
  min-width: 0;
  margin-left: auto;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.dfp-storage-body {
  display: flex;
  flex-direction: column;
  gap: 7px;
  padding: 2px 11px 10px;
}

.dfp-storage-body[hidden] {
  display: none;
}

.dfp-storage-note {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-storage-error {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  color: var(--dsw-static-amber-600);
  font-size: 11px;
  line-height: 16px;
}

/* The read-out grid: one label/value pair per row. 'display: contents' keeps
 * the rows flat on the grid while the markup stays a real definition list. */
.dfp-storage-rows {
  display: grid;
  grid-template-columns: minmax(0, auto) minmax(0, 1fr);
  gap: 3px 10px;
  margin: 0;
}

.dfp-storage-row {
  display: contents;
}

.dfp-storage-label {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  white-space: nowrap;
}

.dfp-storage-value {
  min-width: 0;
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}

/* The engine's one-day cleanup floor, shown beside a configured window of zero
 * so the read-out agrees with what the confirm question says. */
.dfp-storage-floor {
  color: var(--dsw-alias-label-tertiary);
}

.dfp-storage-path {
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 10.5px;
  line-height: 15px;
  user-select: text;
  overflow-wrap: anywhere;
}

/* The recordings read-out under its own small heading: the second media root
 * keeps its own rows and its own quiet empty state, so a profile that records
 * video reads as one block with two halves rather than a longer frame list. */
.dfp-storage-group {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.dfp-storage-group-title {
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 15px;
  font-weight: 600;
}

.dfp-storage-hint {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 15px;
}

/* The clean-up set under a hairline: two danger choices, or the one inline
 * confirm box they swap into. The notice names what pruning never deletes. */
.dfp-storage-cleanup {
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 1px;
  padding-top: 7px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
}

.dfp-storage-cleanup-title {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-weight: 600;
}

.dfp-storage-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* One clean-up target (frames, recordings, or both), each with its two modes:
 * a tiny title above the pair keeps three targets readable in a 280px dock. */
.dfp-storage-targets {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.dfp-storage-target {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.dfp-storage-target-title {
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 15px;
  font-weight: 600;
}

.dfp-storage-notice {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 10.5px;
  line-height: 15px;
  overflow-wrap: anywhere;
}

/* The one green line in the block: a finished cleanup reads as confirmation,
 * not as another warning, and stays visible after the numbers drop to zero. */
.dfp-storage-result {
  margin: 0;
  color: color-mix(in srgb, var(--dsw-static-green-500) 82%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
  overflow-wrap: anywhere;
}

/* A docked sidebar leaves about 280px: the label/value pairs stack instead of
 * squeezing the value column to nothing. */
@container (max-width: 300px) {
  .dfp-storage-rows {
    grid-template-columns: minmax(0, 1fr);
    gap: 1px;
  }

  .dfp-storage-value {
    margin-bottom: 4px;
  }

  .dfp-storage-summary {
    display: none;
  }
}


/* ── Settings view ───────────────────────────────────────────────────── */

/* The fourth view: one scrolling form, grouped by the configuration block it
 * edits. It reuses the insights view's tinted page so the two journal-side
 * views read alike, and every control is a native input so the panel keeps its
 * keyboard and accessibility behaviour without new primitives. */

.dfp-settings {
  gap: 10px;
  padding: 10px;
  background:
    radial-gradient(120% 70% at 100% 0%, color-mix(in srgb, var(--dsw-static-blue-500) 6%, transparent), transparent 60%),
    var(--dsw-alias-bg-base);
}

.dfp-settings-head {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 2px 2px 0;
}

.dfp-settings-title {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  font-size: 15px;
  line-height: 20px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.dfp-settings-sub {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-settings-readonly {
  margin: 2px 0 0;
  padding: 7px 10px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-static-amber-500) 42%, var(--dsw-alias-border-l1));
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-static-amber-500) 8%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-settings-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dfp-settings-section {
  flex: none;
  padding: 9px 12px 11px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: var(--dsw-elevation-soft);
}

.dfp-settings-section-title {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.dfp-settings-fields {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 8px;
}

/* One named sub-group inside a section: the recorder's four fields sit under
 * the capture block's shared switches, separated by a hairline so the video
 * keys read as their own set without becoming a second section. */
.dfp-settings-subgroup {
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-top: 1px;
  padding-top: 9px;
  border-top: 0.5px solid var(--dsw-alias-border-l1);
}

.dfp-settings-subgroup-title {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

/* The direct-endpoint card sits inside Analysis and owns its own read/write
 * route. The status line names the active call target before any editable
 * control, and the action row carries the save result beside its buttons. */
.dfp-settings-endpoint-status {
  margin: 0;
  padding: 5px 9px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 3%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 11.5px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-settings-endpoint-status.is-direct {
  border-color: color-mix(in srgb, var(--dsw-static-blue-500) 38%, var(--dsw-alias-border-l1));
  background: color-mix(in srgb, var(--dsw-static-blue-500) 7%, transparent);
  color: var(--dsw-alias-label-primary);
}

.dfp-settings-endpoint-warn {
  margin: 0;
  padding: 6px 9px;
  border: 0.5px solid color-mix(in srgb, var(--dsw-static-amber-500) 42%, var(--dsw-alias-border-l1));
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-static-amber-500) 9%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-settings-endpoint-state {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.dfp-settings-endpoint-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.dfp-settings-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.dfp-settings-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
  font-weight: 500;
}

.dfp-settings-hint {
  margin: 0;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 15px;
  overflow-wrap: anywhere;
}

.dfp-settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px 10px;
}

.dfp-settings-input {
  width: 100%;
  height: 27px;
  padding: 0 9px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  font-variant-numeric: tabular-nums;
  box-sizing: border-box;
}

.dfp-settings-input::placeholder {
  color: var(--dsw-alias-label-tertiary);
}

.dfp-settings-input:focus-visible {
  border-color: var(--dsw-alias-label-tertiary);
  outline: none;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--dsw-alias-label-primary) 8%, transparent);
}

.dfp-settings-input[aria-invalid='true'] {
  border-color: color-mix(in srgb, var(--dsw-static-red-500) 55%, var(--dsw-alias-border-l2));
}

.dfp-settings-input:disabled {
  opacity: 0.55;
}

.dfp-settings-select {
  appearance: auto;
}

.dfp-settings-check-field {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.dfp-settings-check {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
}

.dfp-settings-check input {
  flex: none;
  width: 13px;
  height: 13px;
  margin: 0;
  accent-color: var(--dsw-alias-label-primary);
  cursor: inherit;
}

.dfp-settings-check:has(input:disabled) {
  cursor: default;
  opacity: 0.6;
}

.dfp-settings-check-label {
  min-width: 0;
  overflow-wrap: anywhere;
}

.dfp-settings-models {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dfp-settings-model-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 8px;
  padding: 4px 8px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 2%, transparent);
  font-size: 11px;
  line-height: 16px;
}

.dfp-settings-model-id {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-weight: 600;
}

.dfp-settings-model-meta {
  flex: 1;
  min-width: 0;
  color: var(--dsw-alias-label-tertiary);
  overflow-wrap: anywhere;
}

.dfp-settings-model-remove {
  flex: none;
  height: 20px;
  padding: 0 8px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-settings-model-remove:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-settings-model-remove:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-settings-model-remove:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-settings-model-add {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr)) auto;
  gap: 6px;
  align-items: center;
}

.dfp-settings-button {
  flex: none;
  height: 27px;
  padding: 0 11px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-settings-button:hover:not(:disabled) {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}

.dfp-settings-button:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-settings-button:disabled {
  cursor: default;
  opacity: 0.45;
}

/* The actions stay on screen while the form scrolls: the save result belongs
 * beside the buttons that produced it. */
.dfp-settings-actions {
  position: sticky;
  bottom: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  padding: 8px 2px 2px;
  background: linear-gradient(transparent, var(--dsw-alias-bg-base) 32%);
}

.dfp-settings-save {
  flex: none;
  height: 27px;
  padding: 0 13px;
  border: 0;
  border-radius: 999px;
  background: var(--dsw-alias-label-primary);
  color: var(--dsw-alias-label-primary-foreground);
  font-size: 12px;
  line-height: 18px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

.dfp-settings-save:hover:not(:disabled) {
  opacity: 0.88;
}

.dfp-settings-save:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color);
  outline-offset: 1px;
}

.dfp-settings-save:disabled {
  cursor: default;
  opacity: 0.45;
}

.dfp-settings-status {
  color: var(--dsw-alias-label-tertiary);
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-settings-status.is-saved {
  color: var(--dsw-alias-state-success-primary);
}

.dfp-settings-status.is-error {
  color: color-mix(in srgb, var(--dsw-static-red-500) 82%, var(--dsw-alias-label-primary));
}

.dfp-settings-error {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin: 0;
  color: color-mix(in srgb, var(--dsw-static-red-500) 82%, var(--dsw-alias-label-primary));
  font-size: 11px;
  line-height: 16px;
  overflow-wrap: anywhere;
}

.dfp-settings-error-title {
  font-weight: 600;
}

.dfp-settings-error-detail {
  color: var(--dsw-alias-label-tertiary);
}

.dfp-settings-state {
  margin: 0;
  padding: 16px 10px;
  color: var(--dsw-alias-label-tertiary);
  font-size: 12px;
  line-height: 18px;
  text-align: center;
}

/* A docked sidebar leaves about 280px: the two-column rows become one column
 * and the model add row wraps, so no control clips. */
@container (max-width: 340px) {
  .dfp-settings-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .dfp-settings-model-add {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dfp-settings-model-add .dfp-settings-button {
    grid-column: 1 / -1;
  }

  .dfp-settings-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .dfp-settings-save {
    width: 100%;
  }

  .dfp-settings-endpoint-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .dfp-settings-endpoint-actions .dfp-settings-save,
  .dfp-settings-endpoint-actions .dfp-settings-button {
    width: 100%;
  }
}

`;

/**
 * Add the panel stylesheet to the page once.
 * @returns a disposer that removes it.
 */
export function installStyles(): () => void {
  if (typeof document === 'undefined') return () => {};
  const existing = document.querySelector<HTMLStyleElement>(`style[data-dsh-plugin="${STYLE_ID}"]`);
  if (existing !== null) return () => {};

  const style = document.createElement('style');
  style.dataset.dshPlugin = STYLE_ID;
  style.textContent = PANEL_CSS;
  document.head.append(style);
  return () => {
    style.remove();
  };
}
