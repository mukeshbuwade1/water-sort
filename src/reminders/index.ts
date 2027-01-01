/**
 * The comeback reminders: scheduled on the phone at 7 pm, days 1, 3 and 7 after the game was last
 * opened, with the ask after the level-3 win and the switch in Settings.
 */
export {
  answerReminderPrompt,
  canOfferReminderPrompt,
  isRemindersOn,
  markReminderPromptShown,
  REMINDER_PROMPT_LEVEL,
  type ReminderPromptAnswer,
  type RemindersState,
  setRemindersWanted,
  startReminders,
  useReminders,
} from '@/reminders/reminders';
export { REMINDER_HOUR } from '@/reminders/reminder-times';
