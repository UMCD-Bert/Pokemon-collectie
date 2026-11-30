// Lege foto's van eigen exemplaren aanvullen uit de setcache (de app kopieert de foto alleen bij het toevoegen).
// Zuivere logica; tests in scripts/test/eigenfotos.test.mjs. Zelfde adresregels als cardImgHigh() in index.html.

/** Volledig adres van de grote foto, zoals een eigen exemplaar het bewaart. */
export function groteFoto(u) {
  const scrydex = /^(https:\/\/images\.scrydex\.com\/.+\/)(small|medium|large)$/.exec(u);
  if (scrydex) return scrydex[1] + 'large';
  if (!/\.(png|jpe?g|webp)(\?.*)?$/i.test(u)) return `${u}/high.png`;
  return /images\.pokemontcg\.io/.test(u) ? u.replace(/(?<!_hires)(\.[a-z]+)(\?.*)?$/i, '_hires$1$2') : u;
}

/**
 * Koppelt exemplaren zonder foto aan de setcache op setnaam (hoofdletterongevoelig) + kaartnummer.
 * Geeft per foto-adres de exemplaar-id's: [{ url, ids }].
 */
export function planFotoAanvulling(exemplaren, setKaarten, normNum) {
  const sleutel = r => `${(r.set_naam || '').trim().toLowerCase()}|||${normNum(r.kaartnummer)}`;
  const fotos = new Map();
  setKaarten.forEach(r => { if (r.afbeelding && !fotos.has(sleutel(r))) fotos.set(sleutel(r), r.afbeelding); });
  const perUrl = new Map();
  exemplaren.forEach(e => {
    if (e.afbeelding || !e.set_naam || !e.kaartnummer) return;
    const bron = fotos.get(sleutel(e));
    if (!bron) return;
    const url = groteFoto(bron);
    if (!perUrl.has(url)) perUrl.set(url, []);
    perUrl.get(url).push(e.id);
  });
  return [...perUrl].map(([url, ids]) => ({ url, ids }));
}
