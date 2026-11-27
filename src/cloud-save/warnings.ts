/**
 * Cloud save's developer warnings. Each is logged at most once per app session, with a detail that
 * is only an error code, `timeout`, `schemaVersion` or field names: never a uid, a document value,
 * an error object or a raw error message.
 */
export const CLOUD_SAVE_WARNINGS = {
  /** First transient read failure; detail: the error code or `timeout`. */
  readRetrying: 'Cloud save could not reach the server; retrying in the background.',
  /** Permanent read or write error; detail: the error code. */
  unavailable:
    'Cloud save is not available for this Firebase project, so progress is saved on this device only.',
  /** The cloud copy has a newer schema; detail: `schemaVersion`. */
  newerSchema:
    'Cloud save data comes from a newer version of the game; cloud sync is paused for this session.',
  /** Cloud fields were ignored; detail: the field names. */
  invalidFields: 'Cloud save data had invalid fields, which were ignored.',
  /** First transient write failure; detail: the error code. */
  writeRetrying: 'Cloud save could not upload progress; retrying in the background.',
} as const;

export type CloudSaveWarning = keyof typeof CLOUD_SAVE_WARNINGS;
