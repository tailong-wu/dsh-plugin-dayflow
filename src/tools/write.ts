/**
 * The six editing tools.
 *
 * The category tools write only through the running Dayflow app over its
 * Unix-domain socket, because the app owns the category store and must refresh
 * its UI; an owned profile has no native category write on this line, so those
 * three refuse there. The two activity tools and the goal tool are
 * dual-backend: an owned profile writes the plugin's own journal natively
 * inside `withJournalWrite` (no Dayflow app and no "Allow edits" switch),
 * while a Dayflow profile sends the edit to the app over the bridge. A
 * Dayflow-profile call is allowed only while the app's own "Allow edits" switch
 * is on, decided per call so the answer is never stale.
 * @module dsh-plugin-dayflow/tools/write
 */

import { defineTool } from '@deepseek-ai/dsh-tools';
import type { ToolDefinition } from '@deepseek-ai/dsh-tools';

import { deleteOwnedActivity, updateOwnedActivity } from '../activities.js';
import { sendBridgeOperation } from '../bridge.js';
import { DayflowError } from '../errors.js';
import { renderWrite } from '../format.js';
import { setOwnedDayGoal } from '../goals.js';
import type { SetDayGoalInput } from '../goals.js';
import { withJournalWrite } from '../journal.js';
import { compactArgs, DATE_DESCRIPTION, dayArgument, jsonValue } from './shared.js';
import type { ToolRuntime } from './shared.js';

/**
 * Send one category edit to the Dayflow app, refusing when the app path is not
 * available: owned profiles have no native category write, and the app's own
 * switch must be on for a Dayflow profile.
 * @param runtime - the plugin runtime.
 * @param operation - bridge operation name.
 * @param args - operation arguments.
 * @param signal - caller cancellation.
 * @returns the app's response payload as a JSON value.
 */
async function sendEdit(
  runtime: ToolRuntime,
  operation: string,
  args: Record<string, unknown>,
  signal: AbortSignal,
): Promise<ReturnType<typeof jsonValue>> {
  if (!runtime.config.dayflow) {
    throw new DayflowError(
      'Editing the owned journal is not part of this release. Use journal_import to add Dayflow data, or select source: dayflow for app edits.',
      'invalid_input',
    );
  }
  if (!runtime.preferences().editsEnabled) {
    throw new DayflowError(
      'Editing is off. Turn on "Allow edits" in Dayflow → Settings → AI Tools, then try again.',
      'edits_disabled',
    );
  }
  const data = await sendBridgeOperation(operation, compactArgs(args), {
    socketPath: runtime.config.agentSocket,
    signal,
  });
  return jsonValue(data);
}

/** What a bridge-only edit needs: the running app and its own switch. */
const EDITS_HINT = 'Requires "Allow edits" in Dayflow → Settings → AI Tools and the Dayflow app running.';
/** What a dual-backend edit needs: the journal natively, or the app's bridge. */
const BACKEND_EDITS_HINT =
  'On an owned profile this edits the local journal natively and needs no Dayflow app; a Dayflow profile ' +
  'requires "Allow edits" in Dayflow → Settings → AI Tools and the app running.';

/**
 * Build the editing tool set for one plugin instance.
 * @param runtime - the plugin runtime.
 * @returns the tool definitions, ready to register.
 */
export function writeTools(runtime: ToolRuntime): ToolDefinition[] {
  return [
    defineTool({
      name: 'dayflow_update_activity',
      description:
        `Change one activity's title or category by record ID. ${BACKEND_EDITS_HINT}`,
      parameters: {
        record_id: { type: 'integer', required: true, description: 'Activity ID from dayflow_timeline.' },
        title: { type: 'string', description: 'New title. Omit to keep the current one.' },
        category: { type: 'string', description: 'New category name. Omit to keep the current one.' },
      },
      output: {
        schema: { type: 'json' },
        render: (args, value) =>
          [{ type: 'text', text: renderWrite(`Updated activity #${args.record_id}`, value as Record<string, unknown>) }],
      },
      async execute(args, exec) {
        if (!runtime.config.dayflow) {
          return jsonValue(
            withJournalWrite(runtime.config.journalPath, (db) =>
              updateOwnedActivity(db, {
                record_id: args.record_id,
                ...(args.title === undefined ? {} : { title: args.title }),
                ...(args.category === undefined ? {} : { category: args.category }),
              }),
            ),
          );
        }
        return sendEdit(
          runtime,
          'activity_update',
          { record_id: args.record_id, title: args.title, category: args.category },
          exec.signal,
        );
      },
      presentCall: (args) => ({ card: 'generic', kind: 'edit', title: `Update Dayflow activity #${args.record_id}` }),
    }),

    defineTool({
      name: 'dayflow_delete_activity',
      description:
        'Delete one activity. This also removes its underlying observations and cannot be fully undone. ' +
        `Destructive: confirm with the user before calling. ${BACKEND_EDITS_HINT}`,
      parameters: {
        record_id: { type: 'integer', required: true, description: 'Activity ID from dayflow_timeline.' },
      },
      output: {
        schema: { type: 'json' },
        render: (args, value) =>
          [{ type: 'text', text: renderWrite(`Deleted activity #${args.record_id}`, value as Record<string, unknown>) }],
      },
      async execute(args, exec) {
        if (!runtime.config.dayflow) {
          return jsonValue(
            withJournalWrite(runtime.config.journalPath, (db) =>
              deleteOwnedActivity(db, { record_id: args.record_id }),
            ),
          );
        }
        return sendEdit(runtime, 'activity_delete', { record_id: args.record_id }, exec.signal);
      },
      presentCall: (args) => ({ card: 'generic', kind: 'delete', title: `Delete Dayflow activity #${args.record_id}` }),
    }),

    defineTool({
      name: 'dayflow_create_category',
      description: 'Create a timeline category with a name and hex color. ' + EDITS_HINT,
      parameters: {
        name: { type: 'string', required: true, description: 'New category name.' },
        color: { type: 'string', description: 'Hex color such as #F96E00. Optional.' },
        description: { type: 'string', description: 'What belongs in this category; Dayflow uses it when classifying.' },
      },
      output: {
        schema: { type: 'json' },
        render: (args, value) =>
          [{ type: 'text', text: renderWrite(`Created category "${args.name}"`, value as Record<string, unknown>) }],
      },
      async execute(args, exec) {
        return sendEdit(
          runtime,
          'category_add',
          { name: args.name, color: args.color, description: args.description },
          exec.signal,
        );
      },
      presentCall: (args) => ({ card: 'generic', kind: 'edit', title: `Create Dayflow category "${args.name}"` }),
    }),

    defineTool({
      name: 'dayflow_update_category',
      description:
        'Rename a category, change its color, or change its description. Past activities keep their original label ' +
        `on rename. ${EDITS_HINT}`,
      parameters: {
        name: { type: 'string', required: true, description: 'Current category name.' },
        new_name: { type: 'string', description: 'New name. Omit to keep it.' },
        color: { type: 'string', description: 'New hex color. Omit to keep it.' },
        description: { type: 'string', description: 'New classifier description. Omit to keep it.' },
      },
      output: {
        schema: { type: 'json' },
        render: (args, value) =>
          [{ type: 'text', text: renderWrite(`Updated category "${args.name}"`, value as Record<string, unknown>) }],
      },
      async execute(args, exec) {
        return sendEdit(
          runtime,
          'category_update',
          { name: args.name, new_name: args.new_name, color: args.color, description: args.description },
          exec.signal,
        );
      },
      presentCall: (args) => ({ card: 'generic', kind: 'edit', title: `Update Dayflow category "${args.name}"` }),
    }),

    defineTool({
      name: 'dayflow_delete_category',
      description:
        'Delete a category. Past activities keep the label but lose its color and filters. ' +
        `Destructive: confirm with the user before calling. ${EDITS_HINT}`,
      parameters: {
        name: { type: 'string', required: true, description: 'Category name to delete.' },
      },
      output: {
        schema: { type: 'json' },
        render: (args, value) =>
          [{ type: 'text', text: renderWrite(`Deleted category "${args.name}"`, value as Record<string, unknown>) }],
      },
      async execute(args, exec) {
        return sendEdit(runtime, 'category_remove', { name: args.name }, exec.signal);
      },
      presentCall: (args) => ({ card: 'generic', kind: 'delete', title: `Delete Dayflow category "${args.name}"` }),
    }),

    defineTool({
      name: 'dayflow_set_goal',
      description:
        'Set or replace a day\'s focus target and distraction limit, with optional focus and distraction category ' +
        `lists. ${BACKEND_EDITS_HINT}`,
      parameters: {
        date: { type: 'string', description: DATE_DESCRIPTION },
        focus_minutes: { type: 'integer', required: true, description: 'Target focused minutes for the day.' },
        distraction_limit_minutes: { type: 'integer', description: 'Distraction budget in minutes. Optional.' },
        focus_categories: {
          type: 'array',
          items: { type: 'string' },
          description: 'Category names that count as focus. Optional.',
        },
        distraction_categories: {
          type: 'array',
          items: { type: 'string' },
          description: 'Category names that count as distraction. Optional.',
        },
      },
      output: {
        schema: { type: 'json' },
        render: (_args, value) =>
          [
            {
              type: 'text',
              text: renderWrite('Saved the day goal', (value ?? {}) as Record<string, unknown>),
            },
          ],
      },
      async execute(args, exec) {
        if (!runtime.config.dayflow) {
          // An omitted date is today's Dayflow day: the 04:00 boundary is
          // applied by the shared day resolver, so 1 AM writes yesterday's goal.
          const input: SetDayGoalInput = {
            day: dayArgument(args.date).dayKey,
            focus_minutes: args.focus_minutes,
            ...(args.distraction_limit_minutes === undefined
              ? {}
              : { distraction_limit_minutes: args.distraction_limit_minutes }),
            ...(args.focus_categories === undefined ? {} : { focus_categories: args.focus_categories }),
            ...(args.distraction_categories === undefined
              ? {}
              : { distraction_categories: args.distraction_categories }),
          };
          return jsonValue(withJournalWrite(runtime.config.journalPath, (db) => setOwnedDayGoal(db, input)));
        }
        return sendEdit(
          runtime,
          'goal_set',
          {
            date: args.date,
            focus_minutes: args.focus_minutes,
            distraction_limit_minutes: args.distraction_limit_minutes,
            focus_categories: args.focus_categories,
            distraction_categories: args.distraction_categories,
          },
          exec.signal,
        );
      },
      presentCall: (args) => ({
        card: 'generic',
        kind: 'edit',
        title: `Set Dayflow day goal · ${args.date ?? 'today'}`,
      }),
    }),
  ];
}
