import * as XLSX from 'xlsx';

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

export function parseSpreadsheetBuffer(buffer: Buffer): ParsedTableResult {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('Spreadsheet contains no sheets.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });

  if (!rawRows || rawRows.length === 0) {
    throw new Error('No data rows found in the uploaded file.');
  }

  const headers = Object.keys(rawRows[0]).map(h => String(h).trim()).filter(Boolean);
  const rows = rawRows.map(r => {
    const out: Record<string, string> = {};
    for (const h of headers) {
      out[h] = String(r[h] ?? '').trim();
    }
    return out;
  });

  return {
    headers,
    rows,
    suggestedMapping: suggestMapping(headers)
  };
}

export async function parsePdfBuffer(buffer: Buffer): Promise<ParsedTableResult> {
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

  // Try structured delimiter parsing first (CSV / Tab / Pipe / 2+ spaces)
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
        .filter((_, idx, arr) => !(delimiter === '|' && (idx === 0 || idx === arr.length - 1) && _ === ''));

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

    let remainder = line
      .replace(phoneMatch[0], ' ')
      .replace(email, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();

    // Split remainder by comma or dash if present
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
  let cleanUrl = urlInput.trim();
  if (!cleanUrl.startsWith('https://docs.google.com/spreadsheets/')) {
    throw new Error('Please provide a valid Google Sheets URL (linked to your Google Form responses).');
  }

  // Convert /edit or /view URL to CSV export URL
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
  return parseSpreadsheetBuffer(Buffer.from(arrayBuffer));
}
