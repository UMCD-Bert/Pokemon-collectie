// Vult set_info (code, symbool, logo, regelmarkering per set) voor de apps. Pokémon: TCGdex, aangevuld met pokemontcg.io;
// Lorcana en Magic: alleen de code (die staat al bij de kaarten). Nieuwe sets komen vanzelf; onvolledige rijen worden
// wekelijks (maandag) of met FORCE=1 opnieuw opgezocht. Een handmatige code (code_handmatig = true) blijft altijd staan.
//
// Gebruik: SUPABASE_URL=… SUPABASE_KEY=… node scripts/set-info.mjs     (DRY_RUN=1: alleen tonen)
import { fetchHerhaal } from './lib/netwerk.mjs';
import { normNaam, PTCG_NAAM, bouwRij, isCompleet, isAnders } from './lib/setinfo.mjs';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;
const DRY_RUN = process.env.DRY_RUN === '1';
const FORCE = process.env.FORCE === '1';
const SB = { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, 'Content-Type': 'application/json' };
const TCGDEX = 'https://api.tcgdex.net/v2/en';

async function alles(tabel, query) {
  let uit = [];
  for (let offset = 0; ; offset += 1000) {
    const r = await fetchHerhaal(`${SUPABASE_URL}/rest/v1/${tabel}?${query}&limit=1000&offset=${offset}`, { headers: SB });
    if (!r.ok) throw new Error(`${tabel}: status ${r.status}`);
    const b = await r.json(); uit = uit.concat(b);
    if (b.length < 1000) return uit;
  }
}
async function json(url) {
  try { const r = await fetchHerhaal(url, { signal: AbortSignal.timeout(30000) }); return r.ok ? await r.json() : null; } catch { return null; }
}
async function isPlaatje(url) {
  try { const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(20000) }); return r.ok && /image/.test(r.headers.get('content-type') || ''); } catch { return false; }
}
async function plaatje(url) { return url && await isPlaatje(url) ? url : null; }

async function bewaar(rijen) {
  if (DRY_RUN || !rijen.length) return;
  for (let i = 0; i < rijen.length; i += 200) {
    const r = await fetchHerhaal(`${SUPABASE_URL}/rest/v1/set_info?on_conflict=spel,set_naam`, {
      method: 'POST', headers: { ...SB, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rijen.slice(i, i + 200)),
    });
    if (!r.ok) throw new Error(`set_info bewaren: status ${r.status} ${(await r.text()).slice(0, 200)}`);
  }
}

async function pokemon(bestaand) {
  const kaarten = await alles('tcg_set_kaarten', 'select=set_id,set_naam&order=id.asc');
  const sets = new Map();
  for (const k of kaarten) if (k.set_naam && !sets.has(k.set_naam)) sets.set(k.set_naam, k.set_id);
  const teDoen = [...sets].filter(([naam]) => FORCE || !bestaand.has(`pokemon|${naam}`) || (!isCompleet(bestaand.get(`pokemon|${naam}`)) && new Date().getUTCDay() === 1));
  console.log(`Pokémon: ${sets.size} sets, ${teDoen.length} op te zoeken.`);
  if (!teDoen.length) return [];
  let ptcg = null;
  const pl = await json('https://api.pokemontcg.io/v2/sets?select=id,name,ptcgoCode,images&pageSize=250');
  if (pl) ptcg = new Map(pl.data.map((p) => [normNaam(p.name), p]));
  else console.log('  pokemontcg.io niet bereikbaar: alleen TCGdex.');
  const uit = [];
  for (const [naam, setId] of teDoen) {
    const d = setId ? await json(`${TCGDEX}/sets/${encodeURIComponent(setId)}`) : null;
    const tcgdex = {};
    if (d) {
      tcgdex.code = (d.abbreviation && (d.abbreviation.official || d.abbreviation.normal)) || null;
      tcgdex.symbool = await plaatje(d.symbol && `${d.symbol}.png`);
      tcgdex.logo = await plaatje(d.logo && `${d.logo}.png`);
      if (d.cards && d.cards.length) { const c = await json(`${TCGDEX}/cards/${encodeURIComponent(d.cards[0].id)}`); tcgdex.markering = (c && c.regulationMark) || null; }
    }
    const pk = ptcg && ptcg.get(PTCG_NAAM[normNaam(naam)] || normNaam(naam));
    const p = pk ? { code: pk.ptcgoCode || null, symbool: await plaatje(pk.images && pk.images.symbol), logo: await plaatje(pk.images && pk.images.logo) } : {};
    const rij = bouwRij('pokemon', naam, { tcgdex, ptcg: p }, bestaand.get(`pokemon|${naam}`));
    if (isAnders(bestaand.get(`pokemon|${naam}`), rij)) uit.push(rij);
  }
  return uit;
}

async function alleenCode(spel, tabel, codeKolom, naamKolom, bestaand, hoofdletters) {
  const kaarten = await alles(tabel, `select=${codeKolom},${naamKolom}&order=${codeKolom}.asc`);
  const sets = new Map();
  for (const k of kaarten) if (k[naamKolom] && k[codeKolom] && !sets.has(k[naamKolom])) sets.set(k[naamKolom], k[codeKolom]);
  const uit = [];
  for (const [naam, code] of sets) {
    const oud = bestaand.get(`${spel}|${naam}`);
    const rij = bouwRij(spel, naam, { tcgdex: { code: hoofdletters ? String(code).toUpperCase() : String(code) } }, oud);
    if (isAnders(oud, rij)) uit.push(rij);
  }
  console.log(`${spel}: ${sets.size} sets, ${uit.length} nieuw of gewijzigd.`);
  return uit;
}

async function main() {
  const bestaand = new Map((await alles('set_info', 'select=*')).map((r) => [`${r.spel}|${r.set_naam}`, r]));
  const rijen = [
    ...await pokemon(bestaand),
    ...await alleenCode('lorcana', 'lorcana_set_kaarten', 'set_code', 'set_naam', bestaand, false),
    ...await alleenCode('magic', 'magic_kaarten', 'set_code', 'set_naam', bestaand, true),
  ];
  console.log(`${rijen.length} rijen ${DRY_RUN ? 'zouden worden bewaard' : 'bewaard'}.`);
  if (DRY_RUN) rijen.slice(0, 5).forEach((r) => console.log(' ', JSON.stringify(r)));
  await bewaar(rijen);
}
main().catch((e) => { console.error(e); process.exit(1); });
