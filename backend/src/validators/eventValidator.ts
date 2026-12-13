import { AppError } from '../errors/AppError';

export interface ValidateEventOptions {
  partial?: boolean;
}

const REQUIRED_STRING_FIELDS = ['code', 'name', 'venue', 'category'] as const;

function isValidDate(value: unknown): boolean {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    return false;
  }

  const parsed = value instanceof Date ? value : new Date(value);
  return !Number.isNaN(parsed.getTime());
}

export function validateEventInput(
  body: unknown,
  { partial = false }: ValidateEventOptions = {}
): void {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    throw new AppError('Invalid event payload', 400);
  }

  const record = body as Record<string, unknown>;

  for (const field of REQUIRED_STRING_FIELDS) {
    const value = record[field];
    if (partial && value === undefined) {
      continue;
    }
    if (typeof value !== 'string' || value.trim() === '') {
      throw new AppError(`${field} must be a non-empty string`, 400);
    }
  }

  if (!partial || record.dateTime !== undefined) {
    if (!isValidDate(record.dateTime)) {
      throw new AppError('dateTime must be a valid date', 400);
    }
  }

  if (!partial || record.price !== undefined) {
    if (
      typeof record.price !== 'number' ||
      !Number.isFinite(record.price) ||
      record.price < 0
    ) {
      throw new AppError('price must be a non-negative number', 400);
    }
  }

  if (!partial || record.seatsAvailable !== undefined) {
    if (
      typeof record.seatsAvailable !== 'number' ||
      !Number.isInteger(record.seatsAvailable) ||
      record.seatsAvailable < 0
    ) {
      throw new AppError('seatsAvailable must be a non-negative integer', 400);
    }
  }
}
