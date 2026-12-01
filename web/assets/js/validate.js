import { BUG_CATEGORIES, FEEDBACK_CATEGORIES, LIMITS, PLAYER_ID_PATTERN } from './config.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Checks an optional email. Returns the cleaned value (null when empty) and an error, if any. */
export function checkEmail(raw) {
  const email = text(raw);
  if (!email) {
    return { email: null, error: '' };
  }
  if (email.length > LIMITS.emailMax || !EMAIL_PATTERN.test(email)) {
    return { email, error: 'Enter an email like name@example.com, or leave it empty.' };
  }
  return { email, error: '' };
}

function checkMessage(raw) {
  const message = text(raw);
  if (message.length < LIMITS.messageMin) {
    return { message, error: `Please write at least ${LIMITS.messageMin} characters.` };
  }
  if (message.length > LIMITS.messageMax) {
    return { message, error: `Please keep it under ${LIMITS.messageMax} characters.` };
  }
  return { message, error: '' };
}

function checkRating(raw, type) {
  if (type !== 'feedback' || raw === '' || raw == null) {
    return { rating: null, error: '' };
  }
  const rating = Number(raw);
  const valid = Number.isInteger(rating) && rating >= 1 && rating <= 5;
  return valid ? { rating, error: '' } : { rating: null, error: 'Choose from 1 to 5 stars.' };
}

/**
 * Validates the feedback or bug form. `type` is 'feedback' or 'bug'. Returns the cleaned values
 * and an `errors` object keyed by field name (empty when everything is fine).
 */
export function validateReport(type, fields) {
  const categories = type === 'feedback' ? FEEDBACK_CATEGORIES : BUG_CATEGORIES;
  const category = text(fields.category);
  const { message, error: messageError } = checkMessage(fields.message);
  const { email, error: emailError } = checkEmail(fields.email);
  const { rating, error: ratingError } = checkRating(fields.rating, type);

  const errors = {};
  if (!categories.includes(category)) {
    errors.category = 'Choose one of the options.';
  }
  if (messageError) {
    errors.message = messageError;
  }
  if (emailError) {
    errors.email = emailError;
  }
  if (ratingError) {
    errors.rating = ratingError;
  }
  return { values: { category, message, email, rating }, errors };
}

/** Validates the guest deletion request form. */
export function validateDeletionRequest(fields) {
  const playerId = text(fields.playerId);
  const reason = text(fields.reason);
  const { email, error: emailError } = checkEmail(fields.email);

  const errors = {};
  if (!PLAYER_ID_PATTERN.test(playerId)) {
    errors.playerId =
      'That doesn’t look like a player ID. Open this page from the game to fill it in.';
  }
  if (emailError) {
    errors.email = emailError;
  }
  if (reason.length > LIMITS.reasonMax) {
    errors.reason = `Please keep it under ${LIMITS.reasonMax} characters.`;
  }
  return { values: { playerId, email, reason: reason || null }, errors };
}
