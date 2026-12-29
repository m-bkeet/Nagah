/**
 * Converts Arabic-Indic (٠-٩) and Persian/Extended Arabic-Indic (۰-۹) digits
 * into standard ASCII English digits (0-9) and strips invisible bidi marks.
 */
export function normalizeSecretDigits(value: string): string {
  return String(value ?? '')
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .trim();
}
