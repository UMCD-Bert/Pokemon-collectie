import test from 'node:test';
import assert from 'node:assert/strict';
import { groteFoto, planFotoAanvulling } from '../lib/eigenfotos.mjs';

const normNum = n => String(n || '').trim().replace(/^([A-Za-z]*)0+(?=\d)/, '$1').toUpperCase();

test('grote foto per bron', () => {
  assert.equal(groteFoto('https://assets.tcgdex.net/en/base/base1/4'), 'https://assets.tcgdex.net/en/base/base1/4/high.png');
  assert.equal(groteFoto('https://images.scrydex.com/pokemon/me6-1/small'), 'https://images.scrydex.com/pokemon/me6-1/large');
  assert.equal(groteFoto('https://images.pokemontcg.io/sm75/1.png'), 'https://images.pokemontcg.io/sm75/1_hires.png');
  assert.equal(groteFoto('https://images.pokemontcg.io/sm75/1_hires.png'), 'https://images.pokemontcg.io/sm75/1_hires.png');
  assert.equal(groteFoto('https://x.supabase.co/a.jpg?t=1'), 'https://x.supabase.co/a.jpg?t=1');
});

test('alleen lege exemplaren, op setnaam en kaartnummer', () => {
  const sets = [
    { set_naam: 'Delta Reign', kaartnummer: '001', afbeelding: 'https://images.scrydex.com/pokemon/me6-1/small' },
    { set_naam: 'Delta Reign', kaartnummer: '002', afbeelding: null },
  ];
  const eigen = [
    { id: 1, set_naam: 'delta reign', kaartnummer: '1', afbeelding: null },
    { id: 2, set_naam: 'Delta Reign', kaartnummer: '001', afbeelding: '' },
    { id: 3, set_naam: 'Delta Reign', kaartnummer: '001', afbeelding: 'https://eigen.jpg' },
    { id: 4, set_naam: 'Delta Reign', kaartnummer: '002', afbeelding: null },
    { id: 5, set_naam: null, kaartnummer: '001', afbeelding: null },
  ];
  assert.deepEqual(planFotoAanvulling(eigen, sets, normNum), [{ url: 'https://images.scrydex.com/pokemon/me6-1/large', ids: [1, 2] }]);
});
