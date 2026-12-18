import test from 'node:test';
import assert from 'node:assert/strict';
import { normNaam, bouwRij, isCompleet, isAnders } from '../lib/setinfo.mjs';

test('TCGdex gaat voor, pokemontcg.io vult aan, bestaand blijft', () => {
  const r = bouwRij('pokemon', 'Temporal Forces', { tcgdex: { code: 'TEF', markering: 'G' }, ptcg: { code: 'XXX', symbool: 's.png', logo: 'l.png' } }, { regelmarkering: 'F' });
  assert.deepEqual(r, { spel: 'pokemon', set_naam: 'Temporal Forces', code: 'TEF', symbool: 's.png', logo: 'l.png', regelmarkering: 'G', code_handmatig: false });
  const oud = bouwRij('pokemon', 'X', {}, { code: 'AAA', symbool: 'a.png', logo: 'b.png', regelmarkering: 'E' });
  assert.equal(oud.code, 'AAA'); assert.equal(oud.symbool, 'a.png'); assert.equal(oud.regelmarkering, 'E');
});

test('handmatige code wordt nooit overschreven', () => {
  const r = bouwRij('pokemon', 'Mega Evolution Promos', { tcgdex: { code: 'MEP2' } }, { code: 'MEP', code_handmatig: true });
  assert.equal(r.code, 'MEP'); assert.equal(r.code_handmatig, true);
});

test('compleet en anders', () => {
  assert.equal(isCompleet({ code: 'A', symbool: 's', logo: 'l' }), true);
  assert.equal(isCompleet({ code: 'A', symbool: null, logo: 'l' }), false);
  const a = bouwRij('pokemon', 'X', { tcgdex: { code: 'A' } });
  assert.equal(isAnders(a, a), false);
  assert.equal(isAnders(null, a), true);
  assert.equal(isAnders({ ...a, code: 'B' }, a), true);
});

test('normNaam', () => { assert.equal(normNaam("McDonald's Collection 2011"), 'mcdonald s collection 2011'); assert.equal(normNaam('Pokémon'), 'pokemon'); });
