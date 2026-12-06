import test from 'node:test';
import assert from 'node:assert/strict';
import {priceDesign, normalizeDesign, snapshotURL, restoreSnapshot, clearLegacyContactData} from '../configuration.mjs';

test('one price book includes all chosen upgrades', () => {
  const quote = priceDesign({size:'large', finish:'gloss', hardware:'gold', tag:true});
  assert.deepEqual(quote.items.map(([,price])=>price), [14999, 500, 700, 499]);
  assert.equal(quote.total, 16698);
  assert.equal(quote.version, '2026-12-v1');
});

test('a design snapshot round-trips only known fields without customer details', () => {
  const design = {size:'medium', color:'sage', monogram:' JD ', tag:true, email:'private@example.test'};
  const url = new URL(snapshotURL('https://example.test/?email=private#other', design));
  assert.equal(url.search, '');
  assert.deepEqual(restoreSnapshot(url.hash), normalizeDesign(design));
  assert.equal(restoreSnapshot(url.hash).email, undefined);
});

test('malformed and invalid saved options cannot break pricing or enter markup', () => {
  assert.equal(restoreSnapshot('#design=%2A'), null);
  const quote=priceDesign({size:'constructor', hardware:'__proto__', monogram:'<b>'});
  assert.equal(quote.total,8999);
  assert.equal(quote.design.monogram,'B');
});

test('cleanup only removes historical contact-detail storage', () => {
  const keys=[];
  clearLegacyContactData({removeItem:key=>keys.push(key)});
  assert.deepEqual(keys,['casecraft-inquiries','casecraft-newsletter']);
});
