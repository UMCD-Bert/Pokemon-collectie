import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchHerhaal } from '../lib/netwerk.mjs';

const geen = () => {};
const antwoord = (status) => ({ status, ok: status >= 200 && status < 300 });
const opties = (fetchFn, extra = {}) => ({ fetchFn, wacht: async () => {}, log: geen, ...extra });

test('netwerkfout wordt opnieuw geprobeerd en daarna gelukt', async () => {
  let n = 0;
  const f = async () => { if (++n < 3) throw new TypeError('fetch failed'); return antwoord(200); };
  const r = await fetchHerhaal('u', {}, opties(f));
  assert.equal(r.status, 200);
  assert.equal(n, 3);
});

test('blijvende netwerkfout wordt na de laatste poging gegooid', async () => {
  let n = 0;
  const f = async () => { n++; throw new TypeError('fetch failed'); };
  await assert.rejects(fetchHerhaal('u', {}, opties(f, { pogingen: 3 })), /fetch failed/);
  assert.equal(n, 3);
});

test('5xx opnieuw, 4xx en 429 niet', async () => {
  let n = 0;
  const f503 = async () => antwoord(++n < 2 ? 503 : 204);
  assert.equal((await fetchHerhaal('u', {}, opties(f503))).status, 204);
  assert.equal(n, 2);
  for (const status of [400, 404, 429]) {
    let m = 0;
    const f = async () => { m++; return antwoord(status); };
    assert.equal((await fetchHerhaal('u', {}, opties(f))).status, status);
    assert.equal(m, 1);
  }
});

test('blijvende 5xx komt na de laatste poging terug als antwoord', async () => {
  let n = 0;
  const f = async () => { n++; return antwoord(502); };
  assert.equal((await fetchHerhaal('u', {}, opties(f, { pogingen: 2 }))).status, 502);
  assert.equal(n, 2);
});
