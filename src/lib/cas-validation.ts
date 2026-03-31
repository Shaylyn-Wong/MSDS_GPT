/**
 * Validate a CAS Registry Number.
 * Format: digits-digits-digit (e.g., 7732-18-5)
 * Checksum: last digit = (sum of each digit * position from right) mod 10
 */

const CAS_REGEX = /^\d{2,7}-\d{2}-\d$/;

export function isValidCASFormat(cas: string): boolean {
  return CAS_REGEX.test(cas);
}

export function isValidCASChecksum(cas: string): boolean {
  const digits = cas.replace(/-/g, "");
  const checkDigit = parseInt(digits[digits.length - 1], 10);
  let sum = 0;
  for (let i = digits.length - 2; i >= 0; i--) {
    sum += parseInt(digits[i], 10) * (digits.length - 1 - i);
  }
  return sum % 10 === checkDigit;
}

export function isValidCAS(cas: string): boolean {
  return isValidCASFormat(cas) && isValidCASChecksum(cas);
}
