/**
 * Lightweight RFC-4180 compliant CSV parser for browser-side preview & column mapping.
 */
export function parseCsvPreview(text, maxPreviewRows = 100) {
  const rows = [];
  let row = [];
  let current = '';
  let inQuotes = false;

  // Strip UTF-8 BOM if present
  const cleanText = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(current.trim());
        current = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(current.trim());
        if (row.some((cell) => cell !== '')) rows.push(row);
        row = [];
        current = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(current.trim());
        if (row.some((cell) => cell !== '')) rows.push(row);
        row = [];
        current = '';
      } else {
        current += ch;
      }
    }
  }

  if (current.length > 0 || row.length > 0) {
    row.push(current.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
  }

  if (rows.length === 0) {
    return { headers: [], dataRows: [], totalRows: 0 };
  }

  const headers = rows[0].map((h, idx) => h || `Column_${idx + 1}`);
  const dataRows = rows.slice(1).map((r, idx) => {
    const obj = { __rowIndex: idx + 1 };
    headers.forEach((h, colIdx) => {
      obj[h] = r[colIdx] ?? '';
    });
    return obj;
  });

  return {
    headers,
    dataRows: dataRows.slice(0, maxPreviewRows),
    allRows: dataRows,
    totalRows: dataRows.length,
  };
}
