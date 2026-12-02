// Netwerkstoringen (ECONNRESET, time-outs, tijdelijke 5xx) mogen een lange nachtelijke run niet stoppen.
// Zuivere logica met inspuitbare fetch/sleep; tests in scripts/test/netwerk.test.mjs.

const pauze = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * fetch met herhaling: een uitzondering (netwerkfout) of status 500–599 wordt opnieuw geprobeerd
 * (pauze 2, 4, 8 … s, max. 30 s). Andere statussen (ook 4xx en 429) komen direct terug.
 * Na de laatste poging: een netwerkfout wordt opnieuw gegooid, een 5xx-antwoord komt terug.
 */
export async function fetchHerhaal(url, options = {}, { pogingen = 4, wacht = pauze, fetchFn = fetch, log = console.log } = {}) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetchFn(url, options);
      if (r.status < 500 || r.status > 599 || i >= pogingen) return r;
      log(`  (poging ${i}/${pogingen}: status ${r.status}, opnieuw)`);
    } catch (err) {
      if (i >= pogingen) throw err;
      log(`  (poging ${i}/${pogingen}: ${err && (err.cause && err.cause.code || err.message)}, opnieuw)`);
    }
    await wacht(Math.min(1000 * 2 ** i, 30000));
  }
}
