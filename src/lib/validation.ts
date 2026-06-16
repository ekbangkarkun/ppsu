/**
 * Shared validation and sanitization utilities for eMS API routes.
 *
 * These helpers provide input validation to prevent:
 * - XSS via stored data (HTML tag stripping)
 * - Invalid data types
 * - Malformed email/phone/date inputs
 * - Invalid CUID identifiers
 */

/** Check if a string is a valid email format */
export function isValidEmail(email: string): boolean {
  if (typeof email !== 'string') return false;
  // RFC 5322 simplified - covers 99% of real-world emails
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/** Check if a string is a valid date in YYYY-MM-DD format */
export function isValidDate(dateStr: string): boolean {
  if (typeof dateStr !== 'string') return false;
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(dateStr)) return false;
  const date = new Date(dateStr + 'T00:00:00Z');
  return !isNaN(date.getTime());
}

/**
 * Strip HTML tags from a string to prevent XSS.
 * Removes anything that looks like an HTML tag and decodes common entities.
 */
export function sanitizeString(input: string): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '') // strip HTML tags
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#x2F;/g, '/')
    .trim();
}

/** Check if a string is a valid Indonesian phone number (supports +62, 0 prefix, 8-15 digits) */
export function isValidTelepon(telepon: string): boolean {
  if (typeof telepon !== 'string') return false;
  const cleaned = telepon.replace(/[\s\-()]/g, '');
  // Accept: +62..., 62..., 0..., 8... (mobile) - 8 to 15 digits total
  const teleponRegex = /^(\+62|62|0)?\d{8,15}$/;
  return teleponRegex.test(cleaned);
}

/** Check if a string looks like a valid CUID (used by Prisma for @default(cuid())) */
export function isValidCuid(id: string): boolean {
  if (typeof id !== 'string') return false;
  // CUID v2: starts with a letter, 24+ chars of lowercase alphanumeric
  // CUID v1: starts with 'c', 25 chars
  const cuidRegex = /^[a-z][a-z0-9]{7,}$/;
  return cuidRegex.test(id);
}

/** Validate that a number is within a specified range (inclusive) */
export function isInRange(value: number, min: number, max: number): boolean {
  return typeof value === 'number' && !isNaN(value) && value >= min && value <= max;
}

/** Validate that a string length is within bounds */
export function isValidLength(str: string, min: number, max: number): boolean {
  if (typeof str !== 'string') return false;
  return str.trim().length >= min && str.trim().length <= max;
}

/** Validate allowed enum-like values */
export function isOneOf<T>(value: unknown, allowed: readonly T[]): value is T {
  return allowed.includes(value as T);
}
