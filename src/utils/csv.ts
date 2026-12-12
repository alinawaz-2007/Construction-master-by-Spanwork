/**
 * Dependency-free RFC 4180 compliant CSV parser and generator.
 * Handles quoted fields, embedded commas, escaped double quotes (""),
 * embedded newlines, CRLF/LF line endings, and UTF-8 BOMs.
 */

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
  rawRows: string[][];
}

export function parseCsvText(input: string): ParsedCsv {
  const cleanInput = input.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let currentField = '';
  let currentRow: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < cleanInput.length; i++) {
    const char = cleanInput[i];
    const nextChar = cleanInput[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++; // skip escaped quote
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentField.trim());
        currentField = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          records.push(currentRow);
        }
        currentRow = [];
        currentField = '';
        i++; // skip \n
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentField.trim());
        if (currentRow.some((cell) => cell !== '')) {
          records.push(currentRow);
        }
        currentRow = [];
        currentField = '';
      } else {
        currentField += char;
      }
    }
  }

  // Push trailing field/row
  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) {
      records.push(currentRow);
    }
  }

  if (records.length === 0) {
    return { headers: [], rows: [], rawRows: [] };
  }

  const headers = records[0].map((h) => h.trim());
  const dataRows = records.slice(1);

  const rows = dataRows.map((cells) => {
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      obj[header] = (cells[idx] ?? '').trim();
    });
    return obj;
  });

  return { headers, rows, rawRows: dataRows };
}

export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvText(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/csv;charset=utf-8;'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Normalizes header keys so CSV imports tolerate slight variations
 * (e.g., "Task Name", "task_name", "TaskName").
 */
export function getCsvField(row: Record<string, string>, candidates: string[]): string {
  const normalizedMap = new Map<string, string>();
  Object.entries(row).forEach(([k, v]) => {
    normalizedMap.set(k.toLowerCase().replace(/[^a-z0-9]/g, ''), v);
  });

  for (const candidate of candidates) {
    if (row[candidate] !== undefined) return row[candidate];
    const norm = candidate.toLowerCase().replace(/[^a-z0-9]/g, '');
    const found = normalizedMap.get(norm);
    if (found !== undefined) return found;
  }
  return '';
}
