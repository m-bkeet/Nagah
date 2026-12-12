import readXlsxFile from 'read-excel-file/node';
import writeXlsxFile from 'write-excel-file/node';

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

function sanitizeSheetName(name: string, index: number, seen: Set<string>): string {
  const cleaned = String(name || `Sheet_${index + 1}`)
    .replace(/[\\/?*[\]:]/g, '_')
    .trim()
    .slice(0, 31) || `Sheet_${index + 1}`;
  if (!seen.has(cleaned)) {
    seen.add(cleaned);
    return cleaned;
  }
  const suffix = `_${index + 1}`;
  const candidate = `${cleaned.slice(0, 31 - suffix.length)}${suffix}`;
  seen.add(candidate);
  return candidate;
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

export async function readWorkbookSheetsFromBuffer(
  buffer: Buffer,
  options?: { fileName?: string; defval?: any }
): Promise<{ sheetNames: string[]; sheets: Record<string, SheetRows> }> {
  const fileName = (options?.fileName || '').toLowerCase();
  const defval = options?.defval !== undefined ? options.defval : '';

  if (fileName.endsWith('.csv')) {
    const rows = parseCsvToObjects(buffer.toString('utf8'));
    return { sheetNames: ['CSV'], sheets: { CSV: rows } };
  }

  try {
    const parsedSheets = await readXlsxFile(buffer);
    const sheetNames: string[] = [];
    const sheets: Record<string, SheetRows> = {};
    for (const s of parsedSheets) {
      sheetNames.push(s.sheet);
      sheets[s.sheet] = matrixToObjects(s.data, defval);
    }
    return { sheetNames, sheets };
  } catch (err) {
    // Fallback to CSV only if input looks like plain delimited text
    const sample = buffer.slice(0, 512).toString('utf8');
    if (!sample.includes('\u0000') && (sample.includes(',') || sample.includes('\n'))) {
      const rows = parseCsvToObjects(buffer.toString('utf8'));
      if (rows.length > 0) {
        return { sheetNames: ['CSV'], sheets: { CSV: rows } };
      }
    }
    throw err;
  }
}

export async function buildExcelBuffer(
  sheets: Array<{ name: string; rows: SheetRows }>
): Promise<Buffer> {
  const seen = new Set<string>();
  const payload = sheets.map((s, idx) => ({
    sheet: sanitizeSheetName(s.name, idx, seen),
    data: rowsToSheetMatrix(s.rows)
  }));
  return await writeXlsxFile(payload as any).toBuffer();
}
