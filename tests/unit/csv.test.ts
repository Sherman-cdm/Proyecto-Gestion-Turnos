import { describe, expect, it } from "vitest";
import { buildCsvDocument, sanitizeCsvCell } from "@/lib/csv";

describe("CSV Security & RFC 4180 (src/lib/csv.ts)", () => {
  it("neutraliza intentos de CSV Formula Injection (CWE-1236)", () => {
    expect(sanitizeCsvCell('=HYPERLINK("https://evil.test","click")')).toBe(
      `"'=HYPERLINK(""https://evil.test"",""click"")"`,
    );
    expect(sanitizeCsvCell("+cmd|' /C calc'!A0")).toBe(`"'+cmd|' /C calc'!A0"`);
    expect(sanitizeCsvCell("-2+3+cmd|' /C calc'!A0")).toBe(`"'-2+3+cmd|' /C calc'!A0"`);
    expect(sanitizeCsvCell("@SUM(1+1)*cmd|' /C calc'!A0")).toBe(`"'@SUM(1+1)*cmd|' /C calc'!A0"`);
    expect(sanitizeCsvCell("  =1+1")).toBe(`"'  =1+1"`);
    expect(sanitizeCsvCell("\t=1+1")).toBe(`"'\t=1+1"`);
  });

  it("escapa comillas dobles, comas y saltos de línea según RFC 4180", () => {
    expect(sanitizeCsvCell('Lucas "El Pro", Martínez')).toBe(`"Lucas ""El Pro"", Martínez"`);
    expect(sanitizeCsvCell("Línea 1\nLínea 2")).toBe(`"Línea 1\nLínea 2"`);
    expect(sanitizeCsvCell("Juan Pérez")).toBe("Juan Pérez");
    expect(sanitizeCsvCell(21000)).toBe("21000");
    expect(sanitizeCsvCell(null)).toBe("");
    expect(sanitizeCsvCell(undefined)).toBe("");
  });

  it("construye documento CSV con BOM UTF-8 y CRLF estándar", () => {
    const csv = buildCsvDocument(
      ["ID", "Cliente", "Total"],
      [
        ["bk_1", "=SUM(A1:A2)", 21000],
        ["bk_2", "Martín Gómez", 29000],
      ],
    );

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toBe(
      '\uFEFFID,Cliente,Total\r\nbk_1,"\'=SUM(A1:A2)",21000\r\nbk_2,Martín Gómez,29000',
    );
  });
});
