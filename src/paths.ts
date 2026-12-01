/**
 * Filesystem locations owned by the Dayflow Mac app.
 *
 * The app keeps everything under `~/Library/Application Support/Dayflow`: the
 * SQLite database, the recordings, and the write bridge's socket.
 * @module dsh-plugin-dayflow/paths
 */

import { homedir } from 'node:os';
import { dirname, join } from 'node:path';

/** Directory the Dayflow Mac app stores its local data in. */
export function dayflowDataDir(): string {
  return join(homedir(), 'Library', 'Application Support', 'Dayflow');
}

/** The app's SQLite database, `chunks.sqlite`. */
export function defaultDatabasePath(): string {
  return join(dayflowDataDir(), 'chunks.sqlite');
}

/** Unix-domain socket the running app listens on for edits. */
export function defaultAgentSocketPath(): string {
  return join(dayflowDataDir(), 'agent.sock');
}

/**
 * The app's recordings directory: the short `.mp4` screen clips that its
 * `screenshots` rows point at.
 *
 * Read-only for the plugin: the panel's card quick look streams a clip from
 * this directory, and nothing here writes, moves, or deletes one. The directory
 * may also be absent (the app was installed after this plugin), which reads as
 * "no video" rather than an error.
 * @returns the recordings directory inside the app's data directory.
 */
export function defaultRecordingsDirectory(): string {
  return join(dayflowDataDir(), 'recordings');
}

/** The harness home that owns the plugin's journal and caches. */
export function dshDataDir(home = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh')): string {
  return home;
}

/** Directory owned by the Dayflow plugin, separate from Dayflow.app's files. */
export function journalDataDir(home?: string): string {
  return join(dshDataDir(home), 'dayflow');
}

/** The plugin-owned SQLite journal (`$DSH_HOME/dayflow/journal.sqlite`). */
export function defaultJournalPath(home?: string): string {
  return join(journalDataDir(home), 'journal.sqlite');
}

/**
 * The plugin's own frame directory: `<journal dir>/frames`.
 *
 * The capture engine writes one directory per Dayflow day under it, and the
 * panel's storage read/prune walk the same path. Keeping the definition in one
 * place means the writer and the reader cannot disagree about where the frames
 * are.
 * @param journalPath - the plugin-owned journal file.
 * @returns the frames directory that sits beside the journal.
 */
export function defaultFramesDirectory(journalPath: string): string {
  return join(dirname(journalPath), 'frames');
}

/**
 * The plugin's own video directory: `<journal dir>/videos`.
 *
 * The recorder writes one directory per Dayflow day under it, holding segmented
 * mp4 clips named `<startMs>-<endMs>.mp4`. Like the frames directory it sits
 * beside the journal, so the journal, its frames, and its videos move together.
 * @param journalPath - the plugin-owned journal file.
 * @returns the videos directory that sits beside the journal.
 */
export function defaultVideosDirectory(journalPath: string): string {
  return join(dirname(journalPath), 'videos');
}
