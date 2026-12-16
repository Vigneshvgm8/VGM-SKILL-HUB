import ExcelJS from 'exceljs';

export interface ParsedTableResult {
  headers: string[];
  rows: Record<string, string>[];
  suggestedMapping: {
    name: string;
    mobile: string;
    email: string;
    courseInterest: string;
    city: string;
  };
}

function suggestMapping(headers: string[]) {
  const findHeader = (patterns: RegExp[]) => {
    for (const p of patterns) {
      const match = headers.find(h => p.test(h));
      if (match) return match;
    }
    return '';
  };

  return {
    name: findHeader([/^(full\s*)?name$/i, /student/i, /candidate/i, /lead/i]),
    mobile: findHeader([/mobile/i, /phone/i, /contact/i, /whatsapp/i, /tel/i, /number/i]),
    email: findHeader([/e-?mail/i]),
    courseInterest: findHeader([/course/i, /program/i, /track/i, /interest/i, /domain/i]),
    city: findHeader([/city/i, /location/i, /place/i, /district/i])
  };
}

function isZipMagicBytes(buffer: Buffer): boolean {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  );
}

function isPdfMagicBytes(buffer: Buffer): boolean {
  return (
    buffer.length >= 5 &&
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  );
}

function isValidUtf8Text(buffer: Buffer): boolean {
  if (buffer.length === 0) return false;
  // Reject binary files containing NUL bytes
  if (buffer.includes(0x00)) return false;
  return true;
}

function cellValueToString(val: ExcelJS.CellValue): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim();
  }
  if (val instanceof Date) {
    return val.toISOString();
  }
  if (typeof val === 'object') {
    if ('text' in val && typeof val.text === 'string') return val.text.trim();
    if ('result' in val && val.result !== undefined) return String(val.result).trim();
    if ('richText' in val && Array.isArray(val.richText)) {
      return val.richText.map(rt => rt.text || '').join('').trim();
    }
  }
  return String(val).trim();
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvBuffer(buffer: Buffer): ParsedTableResult {
  if (!isValidUtf8Text(buffer)) {
    throw new Error('Invalid CSV file content. Expected UTF-8 text.');
  }

  const text = buffer.toString('utf-8').replace(/^\uFEFF/, '');
  const lines = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  if (lines.length < 2) {
    throw new Error('No data rows found in the uploaded CSV file.');
  }

  const headers = parseCsvLine(lines[0]).map((h, i) => h || `Column ${i + 1}`);
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.every(c => !c)) continue;
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    rows.push(obj);
  }

  if (rows.length === 0) {
    throw new Error('No data rows found in the uploaded CSV file.');
  }

  return {
    headers,
    rows,
    suggestedMapping: suggestMapping(headers)
  };
}

export async function parseSpreadsheetBuffer(buffer: Buffer, ext = '.xlsx'): Promise<ParsedTableResult> {
  const cleanExt = ext.toLowerCase();

  if (cleanExt === '.xls') {
    throw new Error('Legacy .xls format is not supported. Please convert and upload an .xlsx or .csv file.');
  }

  if (cleanExt === '.csv') {
    return parseCsvBuffer(buffer);
  }

  if (!isZipMagicBytes(buffer)) {
    throw new Error('Invalid .xlsx file content. File signature does not match an Excel workbook.');
  }

  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as any);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('Spreadsheet contains no worksheets.');
  }

  const headers: string[] = [];
  const headerRow = worksheet.getRow(1);
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    const val = cellValueToString(cell.value);
    if (val) {
      headers[colNumber - 1] = val;
    }
  });

  const validHeaderCols: Array<{ colNumber: number; name: string }> = [];
  headers.forEach((name, idx) => {
    if (name) {
      validHeaderCols.push({ colNumber: idx + 1, name });
    }
  });

  if (validHeaderCols.length === 0) {
    throw new Error('No header columns found in the uploaded spreadsheet.');
  }

  const rows: Record<string, string>[] = [];
  worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const out: Record<string, string> = {};
    let hasValue = false;
    for (const col of validHeaderCols) {
      const cellStr = cellValueToString(row.getCell(col.colNumber).value);
      out[col.name] = cellStr;
      if (cellStr) hasValue = true;
    }
    if (hasValue) {
      rows.push(out);
    }
  });

  if (rows.length === 0) {
    throw new Error('No data rows found in the uploaded file.');
  }

  const cleanHeaders = validHeaderCols.map(c => c.name);
  return {
    headers: cleanHeaders,
    rows,
    suggestedMapping: suggestMapping(cleanHeaders)
  };
}

export async function parsePdfBuffer(buffer: Buffer): Promise<ParsedTableResult> {
  if (!isPdfMagicBytes(buffer)) {
    throw new Error('Invalid PDF file content. File signature does not match %PDF-.');
  }

  const pdfModule: any = await import('pdf-parse');
  let rawText = '';

  if (typeof pdfModule.PDFParse === 'function') {
    const parser = new pdfModule.PDFParse({ data: buffer });
    const textResult = await parser.getText();
    rawText = textResult?.text || '';
    if (typeof parser.destroy === 'function') {
      await parser.destroy().catch(() => {});
    }
  } else if (typeof pdfModule.default === 'function') {
    const parsed = await pdfModule.default(buffer);
    rawText = parsed?.text || '';
  } else {
    throw new Error('PDF parser unavailable.');
  }

  const lines = rawText
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  if (lines.length === 0) {
    throw new Error('No readable text found in PDF.');
  }

  // Try structured delimiter parsing first (CSV / Tab / Pipe)
  const delimiter = lines[0].includes('\t')
    ? '\t'
    : lines[0].includes('|')
      ? '|'
      : lines[0].includes(',')
        ? ','
        : null;

  if (delimiter && lines.length >= 2) {
    const splitLine = (l: string) =>
      l
        .split(delimiter)
        .map(c => c.trim())
        .filter((val, idx, arr) => !(delimiter === '|' && (idx === 0 || idx === arr.length - 1) && val === ''));

    const headers = splitLine(lines[0]).map((h, i) => h || `Column ${i + 1}`);
    const rows: Record<string, string>[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = splitLine(lines[i]);
      if (cols.every(c => !c)) continue;
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] || '';
      });
      rows.push(obj);
    }
    if (rows.length > 0) {
      return { headers, rows, suggestedMapping: suggestMapping(headers) };
    }
  }

  // Fallback: extract lines containing phone numbers + emails/names
  const headers = ['Name', 'Mobile', 'Email', 'Course Interest', 'Raw Line'];
  const rows: Record<string, string>[] = [];
  const phoneRegex = /(\+?91[\s-]?)?[6-9\d][\d\s-]{8,13}\d/;
  const emailRegex = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

  for (const line of lines) {
    const phoneMatch = line.match(phoneRegex);
    if (!phoneMatch) continue;
    const mobile = phoneMatch[0].trim();
    const emailMatch = line.match(emailRegex);
    const email = emailMatch ? emailMatch[0].trim() : '';

    const remainder = line
      .replace(phoneMatch[0], ' ')
      .replace(email, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    const parts = remainder.split(/\s*[,|-]\s*/).filter(Boolean);
    const name = parts[0] || 'Unknown';
    const courseInterest = parts.slice(1).join(' ');

    rows.push({
      Name: name,
      Mobile: mobile,
      Email: email,
      'Course Interest': courseInterest,
      'Raw Line': line
    });
  }

  if (rows.length === 0) {
    throw new Error('Could not extract lead rows (name & phone numbers) from this PDF.');
  }

  return {
    headers,
    rows,
    suggestedMapping: suggestMapping(headers)
  };
}

export async function parseGoogleSheetUrl(urlInput: string): Promise<ParsedTableResult> {
  const cleanUrl = urlInput.trim();
  if (!cleanUrl.startsWith('https://docs.google.com/spreadsheets/')) {
    throw new Error('Please provide a valid Google Sheets URL (linked to your Google Form responses).');
  }

  const idMatch = cleanUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (!idMatch) {
    throw new Error('Could not extract Spreadsheet ID from the Google Sheets URL.');
  }
  const sheetId = idMatch[1];
  const gidMatch = cleanUrl.match(/[?&#]gid=(\d+)/);
  const gid = gidMatch ? gidMatch[1] : '0';
  const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;

  const response = await fetch(csvUrl);
  if (!response.ok) {
    throw new Error(
      `Unable to fetch Google Sheet (${response.status}). Make sure the sheet is shared as "Anyone with the link can view".`
    );
  }

  const arrayBuffer = await response.arrayBuffer();
  return parseSpreadsheetBuffer(Buffer.from(arrayBuffer), '.csv');
}
