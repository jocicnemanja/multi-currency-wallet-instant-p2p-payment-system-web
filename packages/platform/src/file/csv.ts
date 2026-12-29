const FORMULA_TRIGGER_PATTERN = /^[\t\r\n ]*[=+\-@]|^[\t\r]/;
const PLAIN_NUMBER_PATTERN = /^[+-]?\d+(?:\.\d+)?$/;

/**
 * Escapes a single CSV cell per RFC 4180 while neutralizing spreadsheet
 * formula injection (OWASP CSV Injection), preserving plain signed numbers.
 */
export function escapeCsvCell(raw: string): string {
  const needsFormulaNeutralization =
    FORMULA_TRIGGER_PATTERN.test(raw) && !PLAIN_NUMBER_PATTERN.test(raw.trim());
  const sanitized = needsFormulaNeutralization ? `'${raw}` : raw;
  return /[",\r\n]/.test(sanitized) ? `"${sanitized.replace(/"/g, '""')}"` : sanitized;
}

export function serializeCsv(
  headers: readonly string[],
  rows: readonly (readonly string[])[],
): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\n');
}
