'use strict';

/** Thrown by route handlers to produce a JSON error with a specific status. */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const bad = (message) => new HttpError(400, message);
const notFound = (message = 'Not found.') => new HttpError(404, message);
const forbidden = (message = 'You do not have access to that.') => new HttpError(403, message);

/** Trim a string field and enforce presence/length. */
function text(value, field, { required = false, max = 5000, min = 0 } = {}) {
  const str = typeof value === 'string' ? value.trim() : '';
  if (!str) {
    if (required) throw bad(`${field} is required.`);
    return '';
  }
  if (str.length < min) throw bad(`${field} must be at least ${min} characters.`);
  if (str.length > max) throw bad(`${field} must be under ${max} characters.`);
  return str;
}

/** Parse a price given in major units ("12.50") into integer minor units. */
function priceCents(value, { required = false } = {}) {
  if (value === '' || value === null || value === undefined) {
    if (required) throw bad('Price is required.');
    return 0;
  }
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) throw bad('Price must be a positive number.');
  if (amount > 100_000_000) throw bad('Price is too large.');
  return Math.round(amount * 100);
}

const slugify = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'shop';

module.exports = { HttpError, bad, notFound, forbidden, text, priceCents, slugify };
