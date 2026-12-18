# Pokémon/TCG-verzamelapp (Bert & Ellen)

Eén zelfstandig HTML-bestand (`index.html`, lokaal soms ook aangeleverd als
`supabase_pokemon_collectie.html`), gehost op GitHub Pages, met Supabase als
backend (gratis tier, publishable key hardcoded in het bestand). Gedeeld door
twee gebruikers (Bert & Ellen). Huidige versie: **v3.43**. Sinds v3.17 een echte PWA (`manifest.json`,
`service-worker.js`, `icons/`, Pokéball-icoon uit `icon-source.svg`); updates
comen vanzelf door (service worker haalt netwerk-eerst met `cache: 'no-store'`),
dus de snelkoppeling hoeft na een deploy niet opnieuw toegevoegd te worden.

GitHub-repo: <https://github.com/UMCD-Bert/Pokemon-collectie> (net als bij Budget en
Gezinsapp: GitHub Pages vereist dat het live bestand letterlijk `index.html`
heet).

## Werkafspraken (altijd volgen, ook zonder dat de gebruiker ze herhaalt)

- **Wijzigingen pas na een expliciete "GO"** — ook bij een lijst met meerdere
  wensen tegelijk: eerst alles verzamelen en het plan voorleggen, dan pas
  bouwen.
- Bij elke fix expliciet checken op parallelle/vergelijkbare code-plekken die
  dezelfde aanpassing nodig hebben (dit is al meermaals de daadwerkelijke
  oorzaak van "half gefixte" bugs gebleken — zie versiegeschiedenis).
- `node --check` op de JS vóór opleveren, plus een div-tag-balanscheck na
  grotere HTML-wijzigingen. (Deze app gebruikt geen jsdom-testsuite zoals de
  Budget-app — alleen deze twee checks.)
- Type-en-kies-velden: geen `<datalist>`, wel tekstveld + knop-dropdown
  (iOS-bug).
- Nieuwe Supabase-kolommen/tabellen: geef expliciete SQL als los blok, en
  stel altijd de RLS-vraag — het standaardantwoord is "nee" (geen RLS op wat
  dan ook in dit project).
- Zuinig met tokens: kort en zakelijk antwoorden.
- Consistentie tussen de Pokémon- en Trainers/Energy-detailschermen is een
  vaste eis.
- App-versienummer ophogen bij elke inhoudelijke wijziging (is al eens een
  paar versies lang vergeten — expliciet checken bij opleveren).

## Wat de app is

Pokémon, Lorcana (nog niet gebouwd) en Magic (nog niet gebouwd) horen bij
elkaar te leven in hetzelfde Supabase-project **"Verzamelingen"**, samen met
de handbagcollectie-app ([[tassenverzameling]] / "Ellens Treasures",
inmiddels gemigreerd). Dat project bevat nu 4 collecties; er is nog een vrij
tweede gratis-tier-projectslot voor huishoudapps zoals de budgetapp (aparte
"Huishouden"-project).

Foto's, prijzen (Cardmarket **EU/EUR**, nooit TCGplayer US/USD automatisch)
en set-opzoeking lopen allemaal via **TCGdex** (gratis, geen API-key).

## Architectuur — 6 tabbladen

- **Pokémon** — Pokédex-hoofdpagina (`records`-tabel) + detailvenster per
  kaart. Geen bezit-vinkje op de kaart-tegel zelf (verwijderd wegens
  misklik-risico) — "in bezit" wordt automatisch afgeleid uit aanwezigheid
  van kaartexemplaren, handmatig te zetten via het vinkje ín het
  detailvenster.
- **Trainers & Energy** — samengevoegd tabblad — `tcg_extra` (items) +
  `kaart_exemplaren`, met een type-filterdropdown.
- **Serie/Set** — `tcg_set_kaarten`, cache van TCGdex-setinhoud. Live
  "X van Y zichtbaar"-teller. Voortgangscirkel update live bij elke
  aan/uitvink-actie. Elke kaart toont een 📖-badge naast een versie-vinkje
  als dat exemplaar in de Pokédex-binder zit, en (sinds v3.15/v3.16) een
  rechts uitgelijnd "Dex #<nummer>"-badge naast het setinterne kaartnummer.
  Klikken op een kaart opent een klein kaartvenster met "🔄 Ververs deze
  kaart" én "📋 Open volledige kaart".
- **Sealed** — sealed producten (ETB's e.d.) voor doorverkoop, tabel
  `sealed_producten` (aankoopprijs vs handmatig bijgehouden huidige_waarde,
  geen prijs-API voor sealed).
- **📦 Verkoop** (v3.19) — verkoopkavels voor dubbele kaarten (Vinted). Tabel
  `verkoop_bundels` (naam, status open/verkocht, vraagprijs, verkocht_bedrag,
  verkocht_op) + kolom `kaart_exemplaren.verkoop_bundel_id`. Kaarten uit
  meerdere sets in één kavel; alleen eigen, nog niet gereserveerde exemplaren
  komen in beeld; een rij met `aantal` > 1 wordt gesplitst als je er minder van
  toevoegt. Marktwaarde = som van `kaart_exemplaren.waarde` (via
  `instanceLineValue`). "Markeer als verkocht" verwijdert de gekoppelde
  exemplaren definitief (voorraad bijgewerkt), de kavel blijft als historie.
  Exemplaren in een kavel tonen een 📦-badge in Serie/Set en het detailvenster.
- **Printlijsten** (Pokémon-tab): "Plaatsvervangende kaartjes", "Mancolijst" en
  (v3.27) "🔁 Vervanglijst" — Pokémon in bezit waarvan het duurste exemplaar
  (per stuk) strikt onder een in te vullen bedrag zit (standaard € 1,00, onthouden
  in localStorage). Exemplaren in een open verkoopkavel tellen niet mee; een
  Pokémon met een exemplaar zonder prijs wordt overgeslagen. Hergebruikt de
  manco-print (`manco-mode` + `vervang-mode`, `printIdFilter` in `applyFilter`).
- **Dashboard** — hub-scherm: tegel-grid, een tegel verbergt het overzicht en
  toont alleen die sectie + "Terug"-knop. Instellingen (⚙️) bevat de
  prijsupdate-statusregel en de checklist-weergave-toggle.

### Dashboard-onderdelen (tegels)

Totaalwaarde + taartdiagram · 🔢 Aantallen (incl. Binderwaarde) · 🔄
Pokedex-wissels · 📦 Meeste exemplaren van 1 kaart (top 20, gepagineerd) · ♻️
Meer dan 2x dezelfde druk (gepagineerd, rijen klikbaar) · 📊 Meest complete
sets · 💰 Sets op waarde · 💎 Duurste kaarten (🔍-link per rij naar
Cardmarket-zoekresultaat) · ⚠️ Verdachte prijzen.

## Tabellen

- `records` — Pokédex, incl. `inbezit` (auto-afgeleid).
- `tcg_extra` — Trainers/Energy-items.
- `kaart_exemplaren` — losse kaartexemplaren (ruim over 2000 rijen). Incl.
  `in_pokedex` (boolean, max 1 per record afgedwongen), `waarde`,
  `prijs_bron_datum`, `prijs_handmatig_datum` (blokkeert automatische
  prijsoverschrijving tenzij de online-datum aantoonbaar nieuwer is).
- `tcg_set_kaarten` — cache van opgehaalde sets, incl. `release_datum`
  (tiebreaks), `dexid`, `prijs_normaal/prijs_holo/prijs_reverse` (**alleen**
  een schatting voor niet-bezeten drukken — zie prijzensync hieronder),
  `prijs_updated`.
- `sealed_producten` — zie Sealed hierboven.
- `prijs_update_log` — logboek van de dagelijkse GitHub Actions prijsupdate
  (incl. `nieuwe_sets_geimporteerd`).
- `aangekondigde_sets` (v3.18) — sets die (nog) niet in `CARD_SERIES` staan:
  serie, set_naam, optioneel `tcgdex_naam` (als TCGdex de set anders noemt),
  verwachte_datum, `opgehaald`. Data-driven in plaats van hardcoden: rijen
  verschijnen altijd in de set-kiezers, en de dagelijkse job importeert een set
  automatisch zodra TCGdex hem met kaarten kent. Nieuwe set = gewoon een rij
  toevoegen. Let op: TCGdex' setlijst bevat geen serie-info, dus de dynamische
  ontdekking in de app vult niets aan.
- `set_info` (v3.41) — per set (spel, set_naam): `code` (PAL, MEW …), `symbool` (uitbreidingssymbool), `logo`, `regelmarkering` (letter in kader, vanaf Sword & Shield) en `code_handmatig`
  (true = de job overschrijft de code nooit, bijv. MEP). Gevuld door `scripts/set-info.mjs` (stap in de dagelijkse job): Pokémon uit TCGdex, aangevuld met pokemontcg.io; Lorcana/Magic alleen de code.
  Ontbrekende symbolen met de hand ingevuld (Scrydex `<id>-symbol/symbol`, pokemontcg.io `<id>/symbol.png`); onvolledige rijen zoekt de job maandags opnieuw op (of `FORCE=1`), en laat bestaande waarden staan.
  Webapp: `loadSetInfo`, `setKopHtml(naam)` (symbool + markering + naam + code) in Serie/Set-kop, kaartvensters, kaartdetail, Alle bekende drukken en de set-lijsten van het dashboard. Native: `SetLabel`.
- **Lorcana-logo's (18-12-2026):** `set_info.logo` voor de 14 hoofdsets (code 1–14) = officiële set-banner (512×288) van de kaartensite van Ravensburger (`api.lorcana.ravensburger.com/images/en/set<N>/thumbnails/…png`, hash in de url wisselt; uit de HTML van `cards.disneylorcana.com/en-US/` te halen), met de hand gespiegeld naar `afbeeldingen/setlogos/lorcana-<N>.png`. Promo's en Q-sets hebben geen banner. Alleen native (Lorcana-setpagina); nieuwe sets moeten met de hand worden toegevoegd (niet in de job).
- `verkoop_bundels` — zie het tabblad Verkoop.
- **Pokédex-binder (v3.38):** een gewone binder in `binders` (id 16, `spel = 'pokedex'`) met de kaart per Pokémon in `binder_kaarten`
  (`spel = 'pokedex'`, `slot` = Pokédexnummer = `pokemon.id`, `exemplaar_id` = tekst). De webapp leest en schrijft die plekken
  (`loadPokedexBinder`, `writePokedexPlek`; schrijven is een upsert op `binder_id,slot`); `inst.in_pokedex` is in de webapp afgeleid van de plekken.
  `kaart_exemplaren.in_pokedex` blijft als spiegel bestaan: twee database-triggers (`sync_pokedex_naar_binder`, `sync_binder_naar_pokedex`)
  houden vlag en plek in beide richtingen gelijk, voor oudere native builds. Ontbreekt de binder of mislukt het laden, dan valt de webapp
  terug op de vlag. De webapp kent de set-binders (o.a. "30th Celebration") niet: de lijst "Pokédex-wissels" houdt daar dus geen rekening mee
  (de native app wel, zie de voorrangsregel in diens `CLAUDE.md`).
- `kaart_exemplaren.prijs_vast` (v3.35, boolean): 📌 vastgezet = nooit automatisch overschrijven. Let op: ook zonder vast-vinkje slaat de dagelijkse job exemplaren met `prijs_handmatig_datum` over; alleen de knoppen in de app (detail/Serie-Set/bulk) overschrijven een handmatige prijs als TCGdex een nieuwere datum heeft.
- `prijs_historie` (v3.28) — prijsverloop per bezeten druk (set_naam, genormaliseerd
  kaartnummer, versie, prijs, bron, gemeten_op). Door de dagelijkse job gevuld:
  hooguit wekelijks per druk, of eerder bij een sprong (>= 25% en >= € 0,10), om de
  gratis Supabase-opslag te sparen. Grafiek in de UI volgt in fase 2.
- `tcg_set_kaarten.prijs_bron` (`tcgdex` / `pokewallet` / `pw-geen` = PokéWallet had
  niets, 14 dagen niet opnieuw proberen) en `afbeelding_bron` (`tcgdex` /
  `pokemontcg.io`).

## Belangrijke architectuurbeslissing: prijzen (sinds v3.15)

Er zijn twee soorten prijs-opslag die vroeger onafhankelijk van elkaar
konden ver­verst worden en daardoor uit elkaar liepen: de setcache
(`tcg_set_kaarten.prijs_*`) en het eigen exemplaar
(`kaart_exemplaren.waarde`). **Sinds v3.15 is `kaart_exemplaren.waarde` de
enige bron van waarheid voor elke druk die je bezit**, overal waar een prijs
getoond wordt (Serie/Set, "Alle bekende drukken", sorteren op waarde) — via
de helper `effectivePriceForRow(row, versie)`. De setcache blijft alleen de
schatting voor drukken die je *niet* bezit. Elke ververs-actie die een
bezeten druk raakt schrijft daarom ook door naar het eigen exemplaar, met
dezelfde `prijs_handmatig_datum`-bescherming als de detailpagina altijd al
had (`manualPriceBlocksUpdate` / `applyPriceToInstanceIfEligible`).

**Als je hier ooit weer iets aan verandert: check alle drie de
ververs-ingangen tegelijk** — los kaartje in Serie/Set, hele set in één
keer, én de collectiebrede bulk-sync (`fetchPriceForBulk`/`applyBulkPrice`)
— dat is precies de plek waar deze klasse van bugs eerder ontstond.

## Dagelijkse automatische prijsupdate (GitHub Actions)

`scripts/update-prices.mjs` + `.github/workflows/daily-price-update.yml` (met vóór
de prijsupdate een fase die `aangekondigde_sets` afloopt en gevonden sets importeert;
maakt de set eerst leeg om dubbelen te voorkomen),
cron 05:00 UTC (~07:00 lokaal), ook handmatig te starten via de Actions-tab.
Gebruikt dezelfde publishable key als de app (RLS staat uit). Ververst
`tcg_set_kaarten`-cache én `kaart_exemplaren.waarde` voor
niet-handmatig-overschreven exemplaren; respecteert `prijs_handmatig_datum`
volledig. Schrijft naar `prijs_update_log`; status zichtbaar in het
instellingenpaneel. Draait succesvol — deze twee bestanden staan al in de
repo, dit CLAUDE.md hoeft ze niet te reproduceren.

### Fotobronnen en prijsbronnen (v3.28)

- **Foto's:** TCGdex-URL's zijn een basis-URL (app plakt `/low.png` of `/high.png`
  erachter); foto's die de job uit **pokemontcg.io** aanvult zijn volledige
  bestands-URL's (groot = `_hires`). **Toon foto's altijd via `cardImgLow()` /
  `cardImgHigh()`**, nooit zelf een suffix plakken. **Scrydex** (`images.scrydex.com/pokemon/<id>/small|medium|large`, zonder extensie; pokemontcg.io
  geeft dit voor nieuwe sets) heeft een eigen regel: klein = `/small`, groot = `/large` (web: `scrydexImg`, native: `kaartFotoKlein/Groot`,
  job: `groteFoto` in `scripts/lib/eigenfotos.mjs`). Let op: Scrydex geeft voor een onbekende kaart géén 404 maar een standaardplaatje
  (herkennen aan dezelfde ETag als een niet-bestaand id). Op 30-11-2026 zijn zo 209 ontbrekende/kapotte setfoto's gevuld
  (`afbeelding_bron='pokemontcg.io'`, steekproef van 31 met het oog gecontroleerd). Eigen exemplaren zonder foto vult de job elke dag aan
  uit de setcache (fase `ownphotos`; de apps kopiëren de foto alleen bij het toevoegen). "Deze set opnieuw ophalen"
  bewaart pokemontcg.io-foto's voor kaarten die TCGdex niet heeft.
  pokemontcg.io is flaky (tijdelijke 500/502) — de job probeert opnieuw en slaat
  een set anders over tot de volgende run. **Prijzen uit pokemontcg.io niet gebruiken**
  (lopen maanden achter, gebruiker wil dat expliciet niet).
- **Prijzen:** TCGdex blijft primair. **PokéWallet** (gratis key, Cardmarket-EUR,
  zelfde onderliggende data) vult alleen kaarten aan waar TCGdex niets heeft, via
  `POKEWALLET_KEY` (GitHub-secret + `~/.config/pokewallet.key` lokaal). Gratis plan:
  100 verzoeken/uur, 1000/dag → de job gebruikt max 85 per run. Setnamen wijken af
  (`PW_SET_OVERRIDES`). De app-knoppen "Ververs deze kaart"/"Prijzen verversen"
  gebruiken alleen TCGdex en wissen een PokéWallet-prijs nooit (`guardPokewalletPrices`);
  PokéWallet loopt alleen via de nachtelijke job (de key mag niet in de publieke app).
- **Job lokaal testen:** `DRY_RUN=1 JOB_PHASES=photos,pwprices,history node
  scripts/update-prices.mjs` met `SUPABASE_URL`/`SUPABASE_KEY` (+ `POKEWALLET_KEY`);
  fasen: `sets,tcgdex,photos,ownphotos,pwprices,instances,history`. De `tcgdex`-fase duurt ~2,5 uur.

### Ontbrekende foto's aanvullen (dialoog met Bert)

Foto's die TCGdex en pokemontcg.io niet hebben, levert Bert zelf aan: ik noem een batch van **max. 5** kaarten
(op kaartnaam, want Dex nummert sommige sets anders dan TCGdex, bijv. de 30th Classic Collection), Bert zet de
bestanden in `~/Downloads/kaartfotos` en zegt "klaar". Ik herken de kaart, maak er een jpg van (max. ~800 px breed),
upload naar de bucket `afbeeldingen` onder `setkaarten/<set>-<nummer>.jpg` (POST met `x-upsert`), en zet
`tcg_set_kaarten.afbeelding` + `afbeelding_bron='handmatig'` én de `afbeelding` van bijbehorende eigen exemplaren
(`kaart_exemplaren`, alleen waar die leeg is). "MEP Black Star Promos" en "Mega Evolution Promos" zijn dezelfde
kaarten (6-11-2026: dubbele set "MEP Black Star Promos" uit `tcg_set_kaarten` verwijderd, alleen "Mega Evolution Promos" blijft; TCGdex noemt de set `mep`, 112 kaarten, nog zonder foto's; bestaande sets worden niet door de job aangevuld met nieuwe kaarten, dat gaat met een INSERT van alleen de ontbrekende nummers; 8-11-2026: #117 Kyogre (promo uit de Delta Reign ETB, bevestigd door Bulbapedia) handmatig toegevoegd omdat TCGdex en Scrydex de nummers 111–119 nog niet hebben; Serebii's "M-P"-nummers zijn de Japanse reeks en bruikbaar noch vergelijkbaar). Plaatjes die alleen als afbeelding in de chat staan, komen niet als bestand op de
Mac — vraag dan om de map. Minimaal ~500 px breed per kaart; kleine thumbnails uit lijstjes zijn te klein.

### Lorcana-prijzen (23-10-2026)

`scripts/update-lorcana.mjs` (stap in de dagelijkse job, `continue-on-error`) ververst alle Lorcast-sets/-kaarten naar
`lorcana_set_kaarten` (USD, nieuwe sets vanzelf; bezit blijft ongemoeid). De native app toont dit onder het spel Lorcana.
Lokaal: `SUPABASE_URL=… SUPABASE_KEY=… node scripts/update-lorcana.mjs` (`DRY_RUN=1`, `ONLY_SET=14`).

### Magic (23-10-2026)

Magic zit alleen in de native app. Tabellen `magic_kaarten` (druk uit Scryfall: id = Scryfall-uuid, EUR-prijzen `prijs_normaal/foil/etched`,
`finishes`) en `magic_exemplaren` (uniek per kaart + versie Normaal/Foil/Etched; `on delete cascade`); geen RLS. Alleen sets die je opent
(en kaarten die je zoekt en aanvinkt) komen in `magic_kaarten`, vanwege de gratis opslag. `scripts/update-magic.mjs` (stap in de dagelijkse job,
`continue-on-error`) ververst de prijzen van **eigen** kaarten via Scryfall `/cards/collection`. Lokaal: `SUPABASE_URL=… SUPABASE_KEY=… node scripts/update-magic.mjs`.

### Robuuste prijzen (24-10-2026)

Aanleiding: TCGdex koppelt soms twee kaarten aan één Cardmarket-product (Raikou Neo Revelation #22 kreeg de prijs van de holo #13: € 136 i.p.v. ≈ € 15);
bij 11 van de 28 duurste kaarten was de app-prijs > 2× te hoog. Daarom krijgt elke prijs van een eigen exemplaar een **betrouwbaarheid**:
`kaart_exemplaren.prijs_betrouwbaarheid` = `solide` (≥ 2 onafhankelijke bronnen binnen 1,6× of € 1,50 van elkaar) · `enkel` (één bron, niet gecontroleerd) ·
`twijfel` (bronnen spreken elkaar tegen, gedeeld product, editie onbekend of springerige markt); `prijs_toelichting` (tekst), `prijs_bewijs` (jsonb: `bronnen` + `ruw`),
`prijs_gecontroleerd_op`. 📌 vastgezet / handmatig blijft ongemoeid. De `waarde` is bij solide de mediaan van de overeenkomende bronnen, bij twijfel de **laagste** geloofwaardige
(nooit te hoog staan bij verkoop). Zuivere logica + tests: `scripts/lib/prijsoordeel.mjs` (`node --test scripts/test`).
- **Pokémon** — `scripts/prijs-controle.mjs`, eigen workflow `prijs-controle.yml` (09:30 UTC, ~4 uur, wacht tussen PokéWallet-verzoeken: max 100 per uur / 1000 per dag).
  Bronnen: TCGdex-setcache (onbetrouwbaar als ≥ 2 kaarten in een set exact dezelfde prijsset ≥ € 3 hebben), PokéWallet Cardmarket per kaart (`/search?q=<naam> <nr>`; alleen bij
  smalle zoekopdrachten staat het `cardmarket`-blok erbij, niet bij zoeken op setnaam), PokéWallet TCGplayer (`/search?q=<setnaam>`, dollars × ECB-koers van frankfurter.dev).
  `/sets/<id>` geeft géén prijzen. Eerst TCGplayer per set (duurste sets eerst), dan Cardmarket per kaart (duurste eerst); eerder opgehaalde bronprijzen (`prijs_bewijs.ruw`) blijven 7 dagen geldig.
  **Editie**: `kaart_exemplaren.editie` (1st Edition / Shadowless / Unlimited) voor Base Set, Jungle, Fossil, Team Rocket, Gym Heroes/Challenge en Neo Genesis/Discovery/Revelation/Destiny;
  onbekend = Unlimited-prijs aangehouden en `twijfel` als 1st Edition > 1,6× duurder. `update-prices.mjs` laat solide/twijfel-exemplaren met rust (tot de controle 10 dagen oud is).
- **Magic** — in `update-magic.mjs`: Scryfall geeft Cardmarket-euro's én TCGplayer-dollars (omgerekend): twee onafhankelijke bronnen per versie.
- **Lorcana** — in `update-lorcana.mjs`: maar één bron (TCGplayer via Lorcast, in dollars), dus nooit solide; `twijfel` bij een Common/Uncommon > $ 15, foil goedkoper dan normaal, of een sprong ≥ 3× (> $ 5).
- Apps tonen het teken per prijs (✅ solide, ❓ enkel, ⚠️ twijfel, 📌 vast) en bij tikken het bewijs. Web volgt later.

### Prijsniveaus: verversritme naar waarde (10-11-2026)

Aanleiding: het gratis PokéWallet-plan (100 verzoeken/uur, 1000/dag) ging deels op aan ruim 3000 drukken van < € 0,50 (87% van de drukken, ≈ 12% van de waarde), terwijl 113 drukken vanaf € 4 goed zijn voor ≈ 62%.
Zuivere logica + tests: `scripts/lib/verversniveau.mjs` (`node --test scripts/test`). Het niveau volgt de **hoogste van de eigen waarde en de prijs in de setcache** (TCGdex, elke dag vers), zodat een stijger meteen een hoger niveau krijgt.
- **vanaf € 4 dagelijks · € 0,50 tot € 4 wekelijks · onder € 0,50 maandelijks.**
- `prijs-controle.mjs`: Cardmarket per kaart (PokéWallet) alleen als `prijs_bewijs.ruw.cm.datum` ouder is dan het ritme van die druk (0,25 dag speling); duurste eerst. TCGplayer per set (kost meerdere verzoeken) nooit vaker dan wekelijks (`ruw.tpDatum`), en alleen voor sets met een druk vanaf € 0,50. Het oordeel zelf wordt elke dag opnieuw berekend (de TCGdex-bron is gratis en dagvers). Verwacht ≈ 270 verzoeken/dag in plaats van 400; de eerste dagen is er een achterstand (1586 goedkope drukken hadden nog geen Cardmarket-meting).
- `update-prices.mjs`: de exemplaren-fase slaat exemplaren onder € 0,50 over zolang `prijs_gecontroleerd_op` jonger is dan 30 dagen (en de setcache ook onder € 0,50 zit). De TCGdex-fase (setcache, alle kaarten) blijft dagelijks: geen bekende limiet.
- `prijs_historie`: onder € 0,50 maandelijks een meting in plaats van wekelijks (sprong >= 25% en >= € 0,10 blijft direct).
- `ruw.datum` (oud, gold voor beide bronnen) is vervangen door `ruw.cm.datum` en `ruw.tpDatum`; oude rijen vallen terug op `ruw.datum`.

### Netwerkstoringen in de jobs (2-12-2026)

Op 2-12-2026 stopte de prijscontrole na 2 uur door één `ECONNRESET` bij een Supabase-schrijfactie (geen herhaling ingebouwd). Nu doen `prijs-controle.mjs` en `update-prices.mjs` al hun Supabase- en PokéWallet-verzoeken via
`fetchHerhaal` (`scripts/lib/netwerk.mjs`, tests in `scripts/test/netwerk.test.mjs`): netwerkfout of 5xx = tot 4 pogingen met 2/4/8 s pauze; 4xx en 429 niet. In de prijscontrole slaat `sbPatch` een exemplaar dat na alle pogingen
mislukt over (de volgende run pakt het op) en stopt pas na 10 mislukkingen achter elkaar. Nieuwe scripts: gebruik dezelfde helper.

### Waarde door de tijd (25-10-2026)

`scripts/waarde-snapshot.mjs` (laatste stap van de dagelijkse job) bewaart per dag per spel een rij in `waarde_historie` (datum, spel, kaarten_waarde, sealed_waarde, aantal, unieke,
solide/enkel/twijfel; alles in euro, Lorcana omgerekend met de ECB-koers). Begonnen op 25-10-2026; er is geen terugwerkende geschiedenis. De native app tekent er de grafiek van in "Alle spellen".

### Prijsverloop per Lorcana-/Magic-kaart (31-10-2026)

Tabel `prijs_historie_spel` (spel, kaart_id, versie, prijs, bron, gemeten_op; geen RLS): `kaart_id` = `lorcana_set_kaarten.id` resp. `magic_kaarten.id`. `scripts/prijs-historie-spel.mjs` (stap in de dagelijkse job,
`continue-on-error`, na de prijsupdates) bewaart per **eigen** druk wekelijks een meting, of eerder bij een sprong (>= 25% en >= 0,10), zelfde regel als `prijs_historie`. Prijs = wat de app toont
(exemplaar-`waarde` anders kaartprijs); Lorcana in dollars (de app rekent om met de koers van vandaag), Magic in euro. Idempotent; test in `scripts/test`. Eerste meting 31-10-2026; er is geen terugwerkende geschiedenis.
Native app: knop "Prijsverloop <versie>" in het kaartvenster (Lorcana/Magic), via `PrijsVerloopView`. De webapp heeft dit niet.

### Verkoop per spel (25-10-2026)

`verkoop_bundels.spel` en `sealed_producten.spel` (standaard `pokemon`); Lorcana/Magic-kavels bewaren hun inhoud in `verkoop_regels` (bundel_id, spel, exemplaar_id, aantal;
on delete cascade). De webapp (v3.36) filtert op `spel=eq.pokemon`.

### Eigen kopie van kaartfoto's (18–21-10-2026)

TCGdex (`assets.tcgdex.net`) had op 21-10-2026 een storing (503), waardoor alle foto's verdwenen. Daarom spiegelt
`scripts/mirror-photos.mjs` (laatste stap van de dagelijkse job, `continue-on-error`) de TCGdex-foto's van **eigen
exemplaren** naar de eigen opslag: `afbeeldingen/spiegel/<sleutel>.jpg` (TCGdex `high.jpg`, ~90 KB; ~230 MB voor ~2800
foto's), en zet `kaart_exemplaren.afbeelding` en de bijbehorende `tcg_set_kaarten.afbeelding` (met
`afbeelding_bron='spiegel'`) op de eigen URL. Idempotent; mislukte downloads (TCGdex 503) komen de volgende dag opnieuw
aan de beurt. Een opnieuw opgehaalde set zet de basis-URL van TCGdex terug; de job spiegelt die weer. Kaarten die je nog
niet bezit blijven van TCGdex afhangen. Handmatig draaien: `SUPABASE_URL=… SUPABASE_KEY=… node scripts/mirror-photos.mjs`
(`MIRROR_LIMIT=5` om te testen).

### UX-opzet (v3.29–v3.33)

- **Navigatie:** op telefoon (<= 700px) een vaste onderbalk met 5 tabs; Sealed en
  Instellingen zitten onder "Meer" (`#moreMenu`). Op laptop één rij pil-tabs met iconen.
  Print/afdrukken zit in één "Afdrukken ▾"-menu naast Filter/Sorteer (de knop-ID's
  `printNowBtn`/`printMancoBtn`/`printVervangBtn` zijn behouden).
- **Instellingen & beheer** is een overlay-venster (`#settingsPanel` + `#settingsBackdrop`),
  sluit via ✕, buiten tikken, Escape en tabwissel (`closeSettings()`). Beheerknoppen
  eerst, de Supabase-verbinding staat ingeklapt (`#connDetails`).
- **Snelheid:** kaartafbeeldingen hebben `loading="lazy"`; nieuwe `<img>`-templates moeten dat
  ook krijgen. Kaarten gebruiken `content-visibility: auto` (in print uitgezet).
- **Toegankelijkheid:** `labelIconButtons()` zet runtime `aria-label` op knoppen/velden
  zonder tekst (MutationObserver). Tekst is op telefoon/touch minimaal 12px en
  aanraakdoelen minimaal 40–44px (blok "Aanraakdoelen" onderaan de CSS). Inzoomen mag.
- **Donkere modus** volgt het systeem. Het blok "Donkere modus" onderaan de CSS is
  **automatisch afgeleid** (neutrale kleuren omgekeerd) uit de basisregels van v3.33.
  Nieuwe lichte achtergronden/tekstkleuren daarna zelf een dark-override geven.
- **Voortgang** is op telefoon een smalle balk (`.pbar`) in plaats van de boog.

## Vaste technische lessen (opgelost, niet opnieuw laten gebeuren)

- Kaartnummers: voorloopnullen-tolerant matchen, ook na een
  lettervoorvoegsel; setnamen case-insensitief en genormaliseerd naar
  canonieke schrijfwijze bij het verlaten van een veld.
- ID-vergelijkingen altijd met `String(...)`, nooit strikte `===`.
- `TCGDEX_NAME_OVERRIDES` voor bekende naamsverschillen (EX-prefix,
  Celebrations: Classic Collection, SVP/MEP Black Star Promos, enz.).
- "Trainer's Pokémon"-kaarten (bijv. "Iono's Kilowattrel", "Larry's
  Braviary") herkend via het "Naam's Soort"-patroon
  (`extractCoreSpeciesName`), vallen terug op naam-matching i.p.v. dexid —
  geldt zowel voor de parent-koppeling als (sinds v3.16) voor de Dex-badge
  in Serie/Set (`effectiveDexId`).
- Kaartnaam → Pokédex-soort (`extractCoreSpeciesName`): negeert regionale
  voorvoegsels (Alolan/Galarian/Hisuian/Paldean) en zet ♀/♂ om naar " f"/" m"
  (Pokédex heet "Nidoran F/M"). Nodig omdat TCGdex bij sommige sets (30th
  Celebration, Delta Reign) helemaal geen dexid meegeeft. Sinds v3.40 ook Mega/M (+ X/Y), Dark/Light/Shining/Radiant,
  BREAK, G en de Rotom-vormen. Zelfde regel in `KaartLogica.soortnaam`.
- Bekend TCGdex-gat bij nieuwe sets: geen foto's/prijzen in de eerste dagen,
  en `heeft_normaal/holo/reverse` kan onjuist zijn (30th Celebration is
  alleen Holo; handmatig gezet, "Deze set opnieuw ophalen" zet het terug).
  Foto's worden bij bestaande sets niet door de job aangevuld.
- `pickTcgdexPrice()` prijst bijzondere drukken (Master Ball Holo e.d.) nooit
  automatisch.
- Een druk-vinkje (Normaal/Holo/Reverse Holo) verschijnt ook als er een
  eigen exemplaar bestaat, ongeacht wat TCGdex's eigen
  `heeft_normaal/heeft_holo/heeft_reverse`-vlaggen zeggen (kunnen onvolledig
  zijn per kaart).
- Setnaam-groepsleutel voor foto-aanvulling/prijsvergelijking:
  `parent_type + parent_id + serie + set_naam + kaartnummer`.
- Alle Supabase-fetches gebruiken `cache: 'no-store'` (iOS-PWA cachte anders
  te agressief tussen apparaten).
- Nieuwe "haal alles op"-functies altijd standaard pagineren (PostgREST
  default-limiet is 1000 rijen) — heeft al eens tot valse
  "kaart verdwenen"-meldingen geleid.

## Nog niet (volledig) opgelost

- Pokémon TCG Classic (Charizard/Blastoise/Venusaur) — exacte TCGdex-naam
  nog niet bevestigd.
- Letternummer-kaarten (Aquapolis "H03" e.d.) krijgen soms een prijs maar
  nooit een foto — bevestigd TCGdex-datagat, geen appfout.
- "Verdachte prijzen" blijft fundamenteel een handmatig-controle-hulpmiddel,
  geen waterdicht automatisch systeem.

## Backlog (nog geen besluit of nog niet ingepland)

Geldt voor de webapp én de native app (`~/Documenten/Xcode/Berts Code Base/Pokemon`).

- **Duo-/tag-teamkaarten** (afgehandeld 6-11-2026, besluit A): een kaart met " & " in de naam hangt onder de eerst genoemde Pokémon (`findRecordBySpeciesName`/`extractCoreSpeciesName` in `index.html`, `KaartLogica.eerstGenoemd` in PokemonKern). Beide Pokémon tegelijk blijft uitgesloten.
- **Camera in de native app (iPhone/iPad):** binder-check met een foto van een binderpagina (4×4): kaarten herkennen
  (Vision), vergelijken met de binderkaart (`in_pokedex`) per Pokédexnummer, en aangeven wat gewisseld moet worden;
  daarna eventueel kaarten scannen om toe te voegen. Proef op pagina 1 (Pokédex #1–#16) was bemoedigend: Pokémon, set en
  taal goed herkend; Normaal/Reverse Holo alleen aan het setlogo in het plaatje of de glans te onderscheiden.
- **Pokédex-wissels (dashboard, web én native):** de lijst ("132 te wisselen" in de native app) is nog niet vergeleken met wat
  er echt in de fysieke binder zit. Bert pakt dit op samen met de binder-check; tot die tijd niets mee doen.
- **Datacontroles uit de binder-proef (afgehandeld 18-10-2026):** Beedrill (Skyridge #5, exemplaar 3969) stond als Normaal
  met € 104,09: TCGdex heeft de prijzen van Skyridge #5 en Crystal Beedrill H04 omgewisseld (PokéWallet bevestigt:
  #5 = € 29,19 holo, H04 = € 104,09). Gezet op Holo, € 29,19 en 📌 vastgezet. De setcache voor die twee kaarten blijft
  door TCGdex elke dag verkeerd gevuld worden. Wartortle (EX Crystal Guardians #42, exemplaar 3964) stond als Holo maar
  is een Reverse Holo (Cardmarket noemt dat 'holo', € 24); versie aangepast, prijs bleef € 23,57.
  Lering: TCGdex wisselt soms prijzen tussen kaarten met bijna hetzelfde nummer (H04 ↔ 5); controleer verdachte
  hoge prijzen bij PokéWallet voordat je ze vertrouwt.

## Ook besproken (niet gebouwd)

- Commerciële/App Store-versie afgeraden (Pokémon-IP/TCGdex-voorwaarden/
  Nintendo-handhaving).
- Lorcana (sinds 23-10-2026) en later Magic komen in de **native app** als extra spellen (spelkiezer); zie `CLAUDE.md` van de native app. De webapp blijft Pokémon; de losse Lorcana-webapp gaat uit zodra de native versie bevalt.
- pokemontcg.io als fallback-beeldbron voor TCGdex-datagaten (bijv. Dragon
  Majesty, set-id "sm75") — nog niet geïmplementeerd, alleen genoteerd.
- Nieuwe Dashboard-ideeën geopperd (nog geen besluit): overzicht ontbrekende
  foto's, Sealed-rendement, "net begonnen sets", recent-toegevoegd-logboek,
  binder-compleetheid % per serie.

## Versiegeschiedenis (kort, chronologisch vanaf v3.10)

- v3.10: druk-vinkje verdween onterecht bij onvolledige TCGdex-variantdata —
  nu ook zichtbaar bij een bestaand eigen exemplaar, in alle drie de
  betrokken plekken.
- v3.11: "📋 Open volledige kaart"-knop in het Serie/Set-kaartvenster.
- v3.12: sluiten van het detailvenster keert terug naar Serie/Set als het
  van daaruit geopend was.
- v3.13: pokedex-wissel kopieert meteen een zusje-foto als het net gekozen
  exemplaar er zelf geen heeft (was pas bij volgende page-load).
- v3.14: 📖-badge in Serie/Set + "Alle bekende drukken"; setgauge update nu
  live bij elke toggle (was alleen bij volledige re-render).
- v3.15: **prijzensync-bug gefixt** — zie architectuurbeslissing hierboven;
  Dex #-badge toegevoegd in Serie/Set.
- v3.16: Dex #-badge valt nu ook terug op naam-matching
  (`effectiveDexId`/`findRecordBySpeciesName`) voor "Naam's Soort"-kaarten
  zonder eigen TCGdex-dexid.
- v3.17: PWA (manifest, service worker, iconen).
- v3.18: `aangekondigde_sets` + automatische set-import in de dagelijkse job.
- v3.19–v3.24: tabblad Verkoop (kavels), kandidatenlijst met kaartnummer/sortering,
  breedte 700px, kavel hernoemen.
- v3.25: set-kiezers tonen altijd alle `aangekondigde_sets`.
- v3.26: regionale vormen en Nidoran koppelen op naam aan de juiste Pokémon.
- v3.27: Vervanglijst (printlijst kaarten met prioriteit om te vervangen).
- v3.34: handmatig geplaatste foto's worden goed getoond en bewaard.
- v3.39: Scrydex-foto's (o.a. heel Delta Reign) worden weer getoond; de job vult lege foto's van eigen exemplaren aan.
- v3.43: set-logo bovenaan de setpagina (Serie/Set; `set_info.logo`).
- v3.42: set-symbool vóór de regelmarkering (volgorde zoals op de kaart).
- v3.41: set-symbool, -code en regelmarkering (tabel `set_info`) bij setnamen; zelfde stap als native build 60.
- v3.40: Mega-, Dark-, Shining-, BREAK-, G- en Rotom-vormkaarten zonder Pokédexnummer koppelen aan de gewone soort (Delta Reign, 30th Classic).
- v3.38: Pokédex-binder als gewone binder: de webapp leest/schrijft `binder_kaarten` (spel `pokedex`) in plaats van alleen de vlag `in_pokedex` (die de database spiegelt); zelfde stap als native build 51.
- v3.37: kaarten van twee Pokémon ("Darkrai & Cresselia LEGEND", "Pikachu & Zekrom GX") hangen onder de eerst genoemde Pokémon (backlog-besluit A, 6-11-2026; ook `KaartLogica.eerstGenoemd` in de native app).
- v3.36: Verkoop en Sealed tonen alleen Pokémon (kavels en sealed van Lorcana/Magic horen bij de native app; `spel`-kolom).
- v3.35: 📌 prijs vastzetten (`kaart_exemplaren.prijs_vast`, nooit automatisch overschreven: detailscherm, Serie/Set, bulk-sync en de dagelijkse job); "Verdachte prijzen" toont ook vastgezette prijzen en prijssprongen (>= 25% en >= € 0,10 in 14 dagen, uit `prijs_historie`).
- v3.29–v3.33: UX-schoonmaak (kop zonder overlap, instellingen als venster, onderbalk, Afdrukken-menu, compacte
  voortgang, beheerscherm, Verkoop-kavel per set met plaatjes, lazy loading, aanraakdoelen, donkere modus).
- v3.28: fase 1 data — foto's uit pokemontcg.io, PokéWallet-prijsterugval, prijsbron in de
  tooltip, prijsverloop (`prijs_historie`).

- **Native app:** `~/Documenten/Xcode/Berts Code Base/Pokemon` (SwiftUI, iPhone/iPad/Mac, zelfde database). Logica-regels die hier in `index.html` veranderen (prijs, naam-koppeling, binderkaart) moeten ook in `PokemonKern/Logica.swift`.
