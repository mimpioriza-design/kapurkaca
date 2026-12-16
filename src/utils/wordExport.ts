/**
 * Mengekspor isi elemen dokumen cetak A4 menjadi berkas Microsoft Word (.doc)
 * yang mempertahankan kop surat, logo, tabel bergaris resmi, dan blok tanda tangan.
 */
export function exportElementToWordDoc(
  element: HTMLElement | null,
  filename: string,
  orientation: 'portrait' | 'landscape' = 'portrait'
): boolean {
  if (!element) return false;

  const safeFilename = filename.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().replace(/\s+/g, '_') || 'Dokumen_Administrasi_Guru';
  const pageSize = orientation === 'landscape' ? '29.7cm 21.0cm' : '21.0cm 29.7cm';

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>${safeFilename}</title>
        <style>
          @page Section1 {
            size: ${pageSize};
            margin: 1.4cm 1.6cm 1.4cm 1.6cm;
            mso-header-margin: 0.5cm;
            mso-footer-margin: 0.5cm;
          }
          div.Section1 { page: Section1; }
          body {
            font-family: "Times New Roman", Georgia, serif;
            font-size: 11pt;
            color: #000000;
            line-height: 1.45;
          }
          table {
            border-collapse: collapse;
            width: 100%;
          }
          .official-table th, .official-table td {
            border: 1px solid #1e293b;
            padding: 5px 7px;
            vertical-align: top;
            font-size: 10pt;
          }
          .official-table th {
            background-color: #f1f5f9;
            font-weight: bold;
          }
          .kop-double-rule {
            border-top: 3px solid #000000;
            border-bottom: 1px solid #000000;
            height: 4px;
            margin: 8px 0 14px 0;
          }
          .print-page-break {
            page-break-before: always;
          }
          h1, h2, h3, h4 {
            margin: 4px 0;
            color: #000000;
          }
        </style>
      </head>
      <body>
        <div class="Section1">
          ${element.innerHTML}
        </div>
      </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', html], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFilename}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function exportStudentsToCsv(
  rows: Array<Record<string, string | number>>,
  filename: string
): boolean {
  if (rows.length === 0) return false;
  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((key) => {
          const val = String(row[key] ?? '').replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(',')
    ),
  ];

  const blob = new Blob(['\ufeff', csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

export function downloadCsv(
  filename: string,
  rows: Array<Array<string | number>>
): boolean {
  if (rows.length === 0) return false;
  const safeFilename =
    filename.replace(/[^a-zA-Z0-9_\-\s]/g, '').trim().replace(/\s+/g, '_') || 'ekspor_data';
  const csvLines = rows.map((row) =>
    row
      .map((cell) => {
        const val = String(cell ?? '').replace(/"/g, '""');
        return `"${val}"`;
      })
      .join(',')
  );

  const blob = new Blob(['\ufeff', csvLines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFilename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}

