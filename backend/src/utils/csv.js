/**
 * Convert an array of row objects into a CSV string.
 * The first row's keys become the header.
 */
function toCsv(rows) {
  if (!rows || rows.length === 0) return '';

  const headers = Object.keys(rows[0]);
  const lines = [headers.join(',')];

  for (const row of rows) {
    const values = headers.map((h) => {
      let val = row[h] == null ? '' : String(row[h]);
      // Neutralize spreadsheet formula injection characters
      if (/^[=+\-@\t\r]/.test(val)) {
        val = `'${val}`;
      }
      // Escape fields that contain commas, quotes, or line breaks (LF or CR)
      if (val.includes(',') || val.includes('"') || val.includes('\n') || val.includes('\r')) {
        return `"${val.replace(/"/g, '""')}"`;
      }
      return val;
    });
    lines.push(values.join(','));
  }

  return lines.join('\n');
}

module.exports = { toCsv };
