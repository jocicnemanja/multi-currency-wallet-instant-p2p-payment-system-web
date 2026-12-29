const UTF8_BOM = '\uFEFF';

export function downloadCsvFile(filename: string, csvContent: string): void {
  const payload = csvContent.startsWith(UTF8_BOM) ? csvContent : `${UTF8_BOM}${csvContent}`;
  const blob = new Blob([payload], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
