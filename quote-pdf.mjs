// Small, dependency-free PDF writer for the quote's printable Latin text.
const font = '<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>';

function printable(value) {
  return String(value).normalize('NFC')
    .replace(/[–—]/g, '-').replace(/×/g, 'x').replace(/₹/g, 'INR ')
    .replace(/‘|’/g, "'").replace(/“|”/g, '"').replace(/\r/g, '');
}

export function pdfSupportsText(text) {
  return /^[\n\t\x20-\x7E\xA0-\xFF]*$/.test(printable(text));
}

function literal(text) {
  return String(text).replace(/[\x00-\x1f\x7f-\xff\\()]/g, ch => (
    '\\' + ch.charCodeAt(0).toString(8).padStart(3, '0')
  ));
}

function wrap(line, width = 84) {
  const lines = [];
  let rest = line;
  while (rest.length > width) {
    const space = rest.lastIndexOf(' ', width);
    const at = space > width / 2 ? space : width;
    lines.push(rest.slice(0, at));
    rest = rest.slice(at).trimStart();
  }
  lines.push(rest);
  return lines;
}

export function renderQuotePdf(text, snapshotUrl = '') {
  if (!pdfSupportsText(text)) throw new Error('Unsupported quotation characters');
  const lines = printable(text).replace(/\t/g, '    ').split('\n').flatMap(line => {
    if (snapshotUrl && line === 'Reopen this design: ' + snapshotUrl) {
      try {
        const url = new URL(snapshotUrl);
        if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) {
          return [{text: 'Reopen this design online', url: url.href}];
        }
      } catch { /* Render invalid URLs as plain text. */ }
    }
    return wrap(line).map(text => ({text}));
  });
  const objects = [null, '<< /Type /Catalog /Pages 2 0 R >>', null, font];
  const pageIds = [];
  for (let offset = 0; offset < lines.length; offset += 50) {
    const page = objects.length;
    const contents = page + 1;
    const slice = lines.slice(offset, offset + 50);
    const annotations = slice.flatMap((line, i) => line.url ? [{url: line.url, y: 790 - 13 * i}] : []);
    const annotationIds = annotations.map((_, i) => (page + 2 + i) + ' 0 R');
    const links = annotationIds.length ? ' /Annots [' + annotationIds.join(' ') + ']' : '';
    const stream = 'BT /F1 10 Tf 13 TL 42 790 Td\n' + slice
      .map(line => '(' + literal(line.text) + ') Tj T*').join('\n') + '\nET\n';
    pageIds.push(page + ' 0 R');
    objects.push(
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + contents + ' 0 R' + links + ' >>',
      '<< /Length ' + stream.length + ' >>\nstream\n' + stream + 'endstream',
      ...annotations.map(({url, y}) => '<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [42 ' + (y-3) + ' 200 ' + (y+10) + '] /A << /S /URI /URI (' + literal(url) + ') >> >>')
    );
  }
  objects[2] = '<< /Type /Pages /Count ' + pageIds.length + ' /Kids [' + pageIds.join(' ') + '] >>';
  let data = '%PDF-1.4\n';
  const positions = [0];
  for (let i = 1; i < objects.length; i++) {
    positions.push(data.length);
    data += i + ' 0 obj\n' + objects[i] + '\nendobj\n';
  }
  const xref = data.length;
  data += 'xref\n0 ' + objects.length + '\n0000000000 65535 f \n';
  for (const position of positions.slice(1)) data += String(position).padStart(10, '0') + ' 00000 n \n';
  data += 'trailer\n<< /Size ' + objects.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return new TextEncoder().encode(data);
}
