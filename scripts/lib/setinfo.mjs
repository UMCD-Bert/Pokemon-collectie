// Code, symbool en logo van een set (tabel set_info), voor de weergave in de apps. Zuivere logica; tests in scripts/test/setinfo.test.mjs.

/** Setnaam zonder hoofdletters/accenten/leestekens, om TCGdex- en pokemontcg.io-namen te vergelijken. */
export const normNaam = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Namen die bij pokemontcg.io anders heten (genormaliseerd -> genormaliseerd). */
export const PTCG_NAAM = {
  '25th anniversary celebrations classic collection': 'celebrations classic collection',
  'scarlet violet promos': 'scarlet violet black star promos',
  'mega evolution promos': 'mega evolution black star promos',
};

/**
 * Bouwt de rij voor set_info. `bron` bevat alleen gecontroleerde waarden (adressen die een plaatje geven):
 * { tcgdex: { code, symbool, logo, markering }, ptcg: { code, symbool, logo } }. TCGdex gaat voor, pokemontcg.io vult aan,
 * en wat er al stond blijft staan. Een handmatige code (code_handmatig) wordt nooit overschreven.
 */
export function bouwRij(spel, setNaam, bron = {}, bestaand = null) {
  const t = bron.tcgdex || {}, p = bron.ptcg || {}, b = bestaand || {};
  const handmatig = !!b.code_handmatig;
  return {
    spel,
    set_naam: setNaam,
    code: handmatig ? b.code : (t.code || p.code || b.code || null),
    symbool: t.symbool || p.symbool || b.symbool || null,
    logo: t.logo || p.logo || b.logo || null,
    regelmarkering: t.markering || b.regelmarkering || null,
    code_handmatig: handmatig,
  };
}

/** Is de rij volledig genoeg om niet elke run opnieuw op te zoeken? */
export const isCompleet = (r) => !!(r && r.code && r.symbool && r.logo);

/** Rij bewaren? Alleen als er iets verandert (voorkomt overbodige schrijfacties). */
export function isAnders(oud, nieuw) {
  if (!oud) return true;
  return ['code', 'symbool', 'logo', 'regelmarkering', 'code_handmatig'].some((k) => (oud[k] ?? null) !== (nieuw[k] ?? null));
}
