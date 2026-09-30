const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

// Unambiguous alphabet: letters + digits, as shown in the agreed pattern.
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const RANDOM_LENGTH = 6;

function randomSuffix(): string {
  const values = new Uint32Array(RANDOM_LENGTH);
  crypto.getRandomValues(values);
  let out = "";
  for (let i = 0; i < RANDOM_LENGTH; i++) {
    out += ALPHABET[values[i] % ALPHABET.length];
  }
  return out;
}

function toLocalDate(value: Date | string): Date {
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? new Date() : value;
  }
  // A bare "2026-09-29" parses as UTC midnight, which reads as the day before
  // in any timezone behind UTC — build it as a local date instead.
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (dateOnly) {
    return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]));
  }
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? new Date() : parsed;
}

/**
 * Builds a lot number in the form `LOT-2026-SEP-29-EHAEFF`.
 *
 * The date part comes from the lot's own purchase date (not "now"), so a
 * backdated consignment carries the date it was actually bought on. The random
 * tail is what makes each lot unique, so every lot gets its own full number
 * rather than a shared base with a -1/-2 suffix.
 */
export function generateLotNumber(purchaseDate: Date | string = new Date()): string {
  const date = toLocalDate(purchaseDate);
  const year = date.getFullYear();
  const month = MONTHS[date.getMonth()];
  const day = String(date.getDate()).padStart(2, "0");
  return `LOT-${year}-${month}-${day}-${randomSuffix()}`;
}
