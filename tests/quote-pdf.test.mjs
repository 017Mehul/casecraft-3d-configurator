import test from 'node:test';
import assert from 'node:assert/strict';
import {renderQuotePdf,pdfSupportsText} from '../quote-pdf.mjs';

test('PDF byte offsets and stream lengths are internally consistent', () => {
  const bytes=renderQuotePdf(Array.from({length:80}, (_,i)=>'Line '+i+' (sample) \u00e9').join('\n'));
  const pdf=new TextDecoder().decode(bytes);
  assert.match(pdf, /^%PDF-1\.4/);
  assert.match(pdf, /\/Count 2/);
  const [,start]=pdf.match(/startxref\n(\d+)\n/);
  assert.equal(pdf.slice(+start,+start+4),'xref');
  const entries=[...pdf.matchAll(/^(\d{10}) 00000 n $/gm)];
  assert.ok(entries.length>=7);
  entries.forEach(([,offset],i)=>assert.ok(pdf.slice(+offset).startsWith((i+1)+' 0 obj')));
  for(const [,expected,stream] of pdf.matchAll(/\/Length (\d+) >>\nstream\n([\s\S]*?)endstream/g)) {
    assert.equal(stream.length,Number(expected));
  }
  assert.match(pdf,/\\050sample\\051/);
});

test('unsupported character sets should use the original UTF-8 text fallback', () => {
  assert.equal(pdfSupportsText('INR \u20b9445 × 2'),true);
  assert.equal(pdfSupportsText('नमस्ते'),false);
  assert.throws(()=>renderQuotePdf('नमस्ते'),/Unsupported/);
});

test('valid snapshot references create link annotations', () => {
  const raw=new TextDecoder().decode(renderQuotePdf('Reopen this design: https://example.test/#design=abc','https://example.test/#design=abc'));
  assert.match(raw,/\/Subtype \/Link/);
  assert.match(raw,/\/URI \(https:\/\/example.test\/#design=abc\)/);
  const rejected=new TextDecoder().decode(renderQuotePdf('Reopen this design: javascript:alert(1)','javascript:alert(1)'));
  assert.doesNotMatch(rejected,/\/Subtype \/Link/);
});
