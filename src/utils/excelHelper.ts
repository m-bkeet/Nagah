import readXlsxFile from 'read-excel-file/browser';
import writeXlsxFile from 'write-excel-file/browser';

export type SheetRows = Record<string, any>[];

function normalizeCellValue(val: any): string | number | boolean | Date | null {
  if (val === undefined || val === null) return '';
  if (val instanceof Date) return isNaN(val.getTime()) ? '' : val;
  if (typeof val === 'number') return Number.isFinite(val) ? val : '';
  if (typeof val === 'boolean') return val;
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val).slice(0, 32000);
    } catch {
      return String(val).slice(0, 32000);
    }
  }
  return String(val).slice(0, 32000);
}

function rowsToSheetMatrix(rows: SheetRows) {
  const safeRows = Array.isArray(rows) && rows.length > 0 ? rows : [{ info: 'لا توجد بيانات' }];
  const headerSet = new Set<string>();
  for (const row of safeRows) {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => headerSet.add(k));
    }
  }
  const headers = Array.from(headerSet);
  if (headers.length === 0) {
    return [[{ value: 'info', fontWeight: 'bold' as const }], [{ value: 'لا توجد بيانات' }]];
  }
  const headerRow = headers.map((h) => ({ value: h, fontWeight: 'bold' as const }));
  const dataRows = safeRows.map((row) =>
    headers.map((h) => ({ value: normalizeCellValue(row?.[h]) }))
  );
  return [headerRow, ...dataRows];
}

function matrixToObjects(matrix: any[][], defval: any = ''): SheetRows {
  if (!Array.isArray(matrix) || matrix.length === 0) return [];
  const headerRowIndex = matrix.findIndex(
    (r) => Array.isArray(r) && r.some((cell) => cell !== null && cell !== undefined && String(cell).trim() !== '')
  );
  if (headerRowIndex === -1) return [];

  const rawHeaders = matrix[headerRowIndex] || [];
  const headers = rawHeaders.map((h: any, idx: number) => {
    const val = h !== null && h !== undefined ? String(h).trim() : '';
    return val || `Column_${idx + 1}`;
  });

  const objects: SheetRows = [];
  for (let i = headerRowIndex + 1; i < matrix.length; i++) {
    const row = matrix[i];
    if (!Array.isArray(row)) continue;
    const hasValue = row.some((c) => c !== null && c !== undefined && String(c).trim() !== '');
    if (!hasValue) continue;
    const obj: Record<string, any> = {};
    for (let c = 0; c < headers.length; c++) {
      const cell = row[c];
      obj[headers[c]] = cell === null || cell === undefined ? defval : cell;
    }
    objects.push(obj);
  }
  return objects;
}

export function parseCsvToObjects(text: string): SheetRows {
  const cleanText = String(text || '').replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }
  return matrixToObjects(rows, '');
}

export async function readExcelFileSheets(
  file: File,
  defval: any = ''
): Promise<{ sheetNames: string[]; sheets: Record<string, SheetRows> }> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) {
    const text = await file.text();
    const rows = parseCsvToObjects(text);
    return { sheetNames: ['CSV'], sheets: { CSV: rows } };
  }

  const parsedSheets = await readXlsxFile(file);
  const sheetNames: string[] = [];
  const sheets: Record<string, SheetRows> = {};
  for (const s of parsedSheets) {
    sheetNames.push(s.sheet);
    sheets[s.sheet] = matrixToObjects(s.data, defval);
  }
  return { sheetNames, sheets };
}

export async function downloadSingleSheetExcel(
  rows: SheetRows,
  filename: string
): Promise<void> {
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  const matrix = rowsToSheetMatrix(rows);
  await writeXlsxFile(matrix as any).toFile(safeName);
}

export async function downloadStructuredSheetsExcel(
  sheets: Array<{ title: string; headers?: string[]; rows?: (string | number)[][] }>,
  filename: string
): Promise<string> {
  const safeName = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  const sanitizedSheets = (sheets.length > 0 ? sheets : [{ title: 'البيانات', headers: ['ملاحظة'], rows: [['لا توجد بيانات']] }]).map((s, idx) => {
    const cleanTitle = (s.title || `ورقة_${idx + 1}`).replace(/[\\/?*[\]:]/g, '').trim().slice(0, 31) || `Sheet${idx + 1}`;
    const matrix: any[][] = [];
    if (s.headers && s.headers.length > 0) {
      matrix.push(s.headers.map(h => ({ value: String(h ?? ''), fontWeight: 'bold' as const })));
    }
    if (s.rows && s.rows.length > 0) {
      for (const r of s.rows) {
        matrix.push((r || []).map(cell => ({ value: normalizeCellValue(cell) })));
      }
    }
    if (matrix.length === 0) {
      matrix.push([{ value: 'لا توجد بيانات', fontWeight: 'bold' as const }]);
    }
    return {
      sheet: cleanTitle,
      data: matrix
    };
  });

  if (sanitizedSheets.length === 1) {
    await writeXlsxFile(sanitizedSheets[0].data as any, { sheet: sanitizedSheets[0].sheet } as any).toFile(safeName);
  } else {
    await writeXlsxFile(sanitizedSheets as any).toFile(safeName);
  }
  return safeName;
}

