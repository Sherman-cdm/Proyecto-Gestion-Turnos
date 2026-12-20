/**
 * Utilidades Seguras de Exportación CSV (`src/lib/csv.ts`).
 *
 * Responsabilidad:
 *   Prevenir vulnerabilidades de CSV Formula Injection (CWE-1236) al exportar
 *   reportes financieros (`/(dashboard)/finanzas`) para Excel / Google Sheets,
 *   escapar comillas según RFC 4180 y anteponer BOM UTF-8 para tildes en español.
 */

export type CsvCellValue = string | number | boolean | null | undefined;

const FORMULA_INJECTION_REGEX = /^[\s]*[=+\-@\t\r]/;

/**
 * Escapa una celda individual siguiendo RFC 4180 y neutralizando fórmulas peligrosas.
 */
export function sanitizeCsvCell(value: CsvCellValue): string {
  if (value === null || value === undefined) {
    return "";
  }

  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }

  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  let normalized = value;
  let neutralized = false;

  if (FORMULA_INJECTION_REGEX.test(normalized)) {
    normalized = `'${normalized}`;
    neutralized = true;
  }

  const escaped = normalized.replace(/"/g, '""');
  const needsQuotes = neutralized || /[",\r\n]/.test(normalized);

  return needsQuotes ? `"${escaped}"` : escaped;
}

/**
 * Construye un documento CSV completo con BOM UTF-8 (`\uFEFF`) y saltos CRLF estándar.
 */
export function buildCsvDocument(
  headers: readonly string[],
  rows: readonly (readonly CsvCellValue[])[],
): string {
  const headerLine = headers.map(sanitizeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(sanitizeCsvCell).join(","));
  return `\uFEFF${[headerLine, ...dataLines].join("\r\n")}`;
}
