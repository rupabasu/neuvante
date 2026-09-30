import * as crypto from 'crypto';

const MONTHS = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const RANDOM_LENGTH = 6;

function randomSuffix(): string {
  const bytes = crypto.randomBytes(RANDOM_LENGTH);
  let out = '';
  for (let i = 0; i < RANDOM_LENGTH; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}

/**
 * Builds a lot number in the form `LOT-2026-SEP-29-EHAEFF`, dated by the lot's
 * purchase date. This mirrors the client-side generator in
 * `perfume/client/lib/lot-number.ts` — the client normally supplies the number
 * so it can show it before saving, and this is the fallback for API callers
 * that don't.
 */
export function generateLotNumber(purchaseDate: Date = new Date()): string {
  const date =
    purchaseDate instanceof Date && !isNaN(purchaseDate.getTime())
      ? purchaseDate
      : new Date();
  const year = date.getFullYear();
  const month = MONTHS[date.getMonth()];
  const day = String(date.getDate()).padStart(2, '0');
  return `LOT-${year}-${month}-${day}-${randomSuffix()}`;
}

/**
 * Returns `preferred` when it's free, otherwise a freshly generated number.
 * `lotNumber` is unique in the schema, so this keeps a duplicate submission
 * (a double-click, a retried request) from failing the whole transaction.
 */
export async function resolveUniqueLotNumber(
  findByLotNumber: (lotNumber: string) => Promise<unknown>,
  preferred: string | null | undefined,
  purchaseDate: Date,
): Promise<string> {
  let candidate = preferred?.trim() || generateLotNumber(purchaseDate);
  for (let attempt = 0; attempt < 5; attempt++) {
    const existing = await findByLotNumber(candidate);
    if (!existing) return candidate;
    candidate = generateLotNumber(purchaseDate);
  }
  return candidate;
}
