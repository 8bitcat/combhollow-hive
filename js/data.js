// Combhollow Hive – spelets data: celltyper, ängens zoner och blommor, årstiderna, vintermålen, drottningens förmågor,
// köpen, dagens gåvor och reservlistan för «Fler spel». All text är par [engelska, svenska].

// ---------- hexrutnätet ----------
// Platta hexagoner (flat-top) i kolumner. Kolumn q, rad r; udda kolumner sitter en halv cell lägre.
export const GRID_W = 9, GRID_H = 7;
export const CENTER = { q: 4, r: 3 };            // drottningens kammare
// hur långt ut man får bygga (avstånd i celler från drottningen) per kupnivå – kupan växer med åren
export const REACH = [2, 3, 4, 4, 5, 5];

// ---------- celltyperna ----------
// cap: { honey, pollen, wax, bees } = vad cellen ger i förråd/plats; nivå 2 ger ×1,75 och nivå 3 ×2,5 (state.lvlMul).
export const CELLS = {
  DR: { name: ['Queen\'s chamber', 'Drottningkammaren'], short: ['Queen', 'Drottning'], what: ['The heart of the hive. The queen lives here.', 'Kupans hjärta. Här bor drottningen.'], fixed: true, cap: { honey: 100, pollen: 40, wax: 50, bees: 6 } },
  HO: { name: ['Honey store', 'Honungsförråd'], short: ['Honey', 'Honung'], what: ['Stores honey. More stores = a bigger winter goal you can reach.', 'Lagrar honung. Fler förråd = mer honung inför vintern.'], cap: { honey: 200 } },
  PO: { name: ['Pollen larder', 'Pollenlager'], short: ['Pollen', 'Pollen'], what: ['Stores pollen. The nursery needs pollen to raise new bees.', 'Lagrar pollen. Barnkammaren behöver pollen för nya bin.'], cap: { pollen: 60 } },
  BA: { name: ['Nursery', 'Barnkammare'], short: ['Nursery', 'Barn'], what: ['Raises a new worker bee every 40 s from pollen and honey. +5 room for bees.', 'Föder fram ett nytt arbetsbi var 40:e s av pollen och honung. +5 platser för bin.'], cap: { bees: 5 }, brood: 40 },
  VA: { name: ['Wax workshop', 'Vaxverkstad'], short: ['Wax', 'Vax'], what: ['Turns 3 honey into 1 wax every 5 s. Wax builds new cells.', 'Gör 1 vax av 3 honung var 5:e s. Vax bygger nya celler.'], cap: { wax: 80 }, wax: 5 },
  PR: { name: ['Propolis wall', 'Propolisvägg'], short: ['Propolis', 'Propolis'], what: ['Seals the hive against the cold: the winter needs 6% less honey. +2 room for bees.', 'Tätar kupan mot kylan: vintern kräver 6 % mindre honung. +2 platser för bin.'], cap: { bees: 2 }, from: 2 },
  KG: { name: ['Royal jelly', 'Kungsgelé'], short: ['Jelly', 'Gelé'], what: ['Strong food for the workers: every flight is 8% faster.', 'Stark kost för arbetarna: varje flygtur går 8 % fortare.'], from: 3 },
  LJ: { name: ['Heather honey vault', 'Ljunghonungsvalv'], short: ['Heather', 'Ljung'], what: ['A deep vault for dark heather honey: stores 500 honey.', 'Ett djupt valv för mörk ljunghonung: lagrar 500 honung.'], cap: { honey: 500 }, zone: 3 },
};
export const BUILD_ORDER = ['HO', 'PO', 'BA', 'VA', 'PR', 'KG', 'LJ'];
// vax för cell nummer n (räknat utan drottningen); förstärkning kostar mer
export const buildCost = (n) => Math.round(18 * Math.pow(1.09, Math.max(0, n - 4)));
export const upgradeCost = (lvl, n) => Math.round(buildCost(n) * (lvl === 1 ? 1.6 : 3.2));
export const BROOD_COST = { pollen: 6, honey: 3 };   // ett nytt bi
export const WAX_COST = 3;                            // honung per vax
export const BUILD_TIME = 4;                          // s som cellen byggs ut (animationen)

// ---------- ängen ----------
// årstider: 0 vår, 1 sommar, 2 höst. bloom = årstiderna blomman ger nektar. n/p = nektar/pollen per bi och tur, t = s per tur.
export const SEASONS = [['Spring', 'Vår'], ['Summer', 'Sommar'], ['Autumn', 'Höst'], ['Winter', 'Vinter']];
export const ZONES = [
  { id: 'glade', name: ['Apple Glade', 'Äppelgläntan'], tab: ['Glade', 'Glänta'], year: 1, grass: 0, patches: [
    { id: 'dandelion', name: ['Dandelions', 'Maskrosor'], flower: 'dandelion', bloom: [0, 1], n: 5, p: 2, t: 25, slots: 10 },
    { id: 'blossom', name: ['Apple blossom', 'Äppelblom'], flower: 'blossom', bloom: [0], n: 8, p: 3, t: 40, slots: 12 },
    { id: 'whiteclover', name: ['White clover', 'Vitklöver'], flower: 'whiteclover', bloom: [1, 2], n: 6, p: 1, t: 30, slots: 12 },
  ] },
  { id: 'clover', name: ['Clover Field', 'Klöverfältet'], tab: ['Clover', 'Klöver'], year: 2, grass: 1, patches: [
    { id: 'redclover', name: ['Red clover', 'Rödklöver'], flower: 'redclover', bloom: [1], n: 11, p: 2, t: 45, slots: 14 },
    { id: 'cornflower', name: ['Cornflowers', 'Blåklint'], flower: 'cornflower', bloom: [1, 2], n: 5, p: 6, t: 35, slots: 10 },
    { id: 'crocus', name: ['Crocus slope', 'Krokusbacken'], flower: 'crocus', bloom: [0], n: 5, p: 6, t: 30, slots: 10 },
  ] },
  { id: 'linden', name: ['Linden Avenue', 'Lindallén'], tab: ['Linden', 'Lindar'], year: 3, grass: 2, patches: [
    { id: 'linden', name: ['Linden trees', 'Lindarna'], flower: 'linden', bloom: [1], n: 20, p: 2, t: 60, slots: 20 },
    { id: 'willow', name: ['Goat willow', 'Sälgen'], flower: 'willow', bloom: [0], n: 9, p: 8, t: 50, slots: 14 },
    { id: 'raspberry', name: ['Raspberry thicket', 'Hallonsnåret'], flower: 'raspberry', bloom: [1, 2], n: 12, p: 4, t: 50, slots: 14 },
  ] },
  { id: 'heath', name: ['Heather Heath', 'Ljungheden'], tab: ['Heath', 'Heden'], year: 4, key: 'heath', grass: 3, patches: [
    { id: 'heather', name: ['Heather', 'Ljung'], flower: 'heather', bloom: [2], n: 18, p: 4, t: 55, slots: 20 },
    { id: 'bilberry', name: ['Bilberry heath', 'Blåbärsriset'], flower: 'bilberry', bloom: [0, 1], n: 10, p: 6, t: 50, slots: 14 },
    { id: 'thyme', name: ['Wild thyme', 'Backtimjan'], flower: 'thyme', bloom: [1, 2], n: 14, p: 5, t: 55, slots: 16 },
  ] },
];
export const PATCHES = Object.fromEntries(ZONES.flatMap((z) => z.patches.map((p) => [p.id, { ...p, zone: z.id }])));

// ---------- året ----------
// Ett år = vår, sommar och höst med DAYS_PER dagar var, en dag = DAY_S sekunder (spelat eller borta).
// Kalendern stannar på höstens sista dag tills spelaren går in i vintern, så ingenting går förlorat när man är borta.
export const DAYS_PER = 4, DAY_S = 90;
export const YEAR_DAYS = DAYS_PER * 3;
// år 1 har 2 dagar per årstid, så att första vintern kommer efter 6–9 minuter i stället för 18 (rapporten 18 dec, m2)
export const daysFor = (year) => (year <= 1 ? 2 : DAYS_PER);
// vinterns honungsmål per år
export function winterGoal(year) {
  const base = [0, 300, 1100, 1900, 3200, 5200, 8000];   // år 1: 450 → 300 med det kortare året (m2)
  return year < base.length ? base[year] : Math.round(base[base.length - 1] * Math.pow(1.4, year - base.length + 1) / 100) * 100;
}
// kupans nivå (stadsnivån) efter antal byggda celler
export const LEVELS = [
  { cells: 0, name: ['Empty hollow', 'Tom håla'] }, { cells: 5, name: ['Young hive', 'Ung kupa'] },
  { cells: 9, name: ['Bee hamlet', 'Bibyn'] }, { cells: 14, name: ['Bee village', 'Bisamhället'] },
  { cells: 20, name: ['Comb town', 'Vaxstaden'] }, { cells: 28, name: ['Honey city', 'Honungsstaden'] },
  { cells: 38, name: ['Apple tree capital', 'Äppelträdets huvudstad'] },
];

// ---------- drottningens förmågor (en ny efter varje klarad vinter, välj en av två) ----------
export const ABILITIES = {
  wings: { name: ['Swift wings', 'Snabba vingar'], what: ['Flights are 12% faster.', 'Flygturerna går 12 % fortare.'], icon: 'wing' },
  baskets: { name: ['Big baskets', 'Stora korgar'], what: ['Bees bring 15% more nectar.', 'Bina tar hem 15 % mer nektar.'], icon: 'honey' },
  warm: { name: ['Warm cluster', 'Varm klunga'], what: ['Winter needs 10% less honey.', 'Vintern kräver 10 % mindre honung.'], icon: 'snow' },
  brood: { name: ['Busy nursery', 'Flitig barnkammare'], what: ['New bees hatch 25% faster.', 'Nya bin kläcks 25 % fortare.'], icon: 'bee' },
  wax: { name: ['Wax master', 'Vaxmästare'], what: ['Wax workshops work 25% faster.', 'Vaxverkstäderna arbetar 25 % fortare.'], icon: 'wax' },
  store: { name: ['Deep combs', 'Djupa kakor'], what: ['All stores hold 15% more.', 'Alla förråd rymmer 15 % mer.'], icon: 'jar' },
  pollen: { name: ['Pollen pockets', 'Pollenfickor'], what: ['Bees bring 30% more pollen.', 'Bina tar hem 30 % mer pollen.'], icon: 'pollen' },
  swarm: { name: ['Royal call', 'Drottningens rop'], what: ['+4 room for bees.', '+4 platser för bin.'], icon: 'crown' },
};
// drottningens repliker när en årstid börjar (textbubblor; rösterna kommer med AI-ljudet)
export const QUEEN_LINES = [
  [['Spring! Wake up, my dears. The dandelions are open.', 'Vår! Vakna, mina kära. Maskrosorna har slagit ut.'], ['A new year, a bigger hive. To work!', 'Ett nytt år, en större kupa. Till verket!']],
  [['Summer is here. Fill every cell with sunshine.', 'Sommaren är här. Fyll varje cell med solsken.'], ['The meadow is humming. Send out the swift ones!', 'Ängen surrar. Skicka ut de snabbaste!']],
  [['Autumn already. Is there enough for the winter?', 'Redan höst. Räcker det till vintern?'], ['Gather now, my dears. The cold is coming.', 'Samla nu, mina kära. Kylan kommer.']],
];

// ---------- köpen ----------
// usd = reservpriset tills StoreKit svarat. Kronorna i konceptet → närmaste Apple-nivå (BESLUT.md).
export const PRODUCTS = {
  nectar: { usd: '$0.99', icon: 'honey', name: ['A drop of nectar', 'En droppe nektar'], what: ['Fills your honey stores right now.', 'Fyller honungsförrådet direkt.'] },
  starter: { once: true, usd: '$1.99', icon: 'bee', name: ['Starter swarm', 'Startsvärm'], what: ['5 extra worker bees for good, a free wax workshop and 300 honey.', '5 extra arbetsbin för alltid, en vaxverkstad och 300 honung.'] },
  bigstore: { once: true, usd: '$4.99', icon: 'jar', popular: true, name: ['Great honey store', 'Stort honungsförråd'], what: ['Doubles the size of all your stores and what the bees collect while you are away. For good.', 'Fördubblar alla förråd och det bina samlar medan du är borta. För alltid.'] },
  heath: { once: true, usd: '$9.99', icon: 'key', name: ['Key to the Heather Heath', 'Ljunghedens nyckel'], what: ['Opens the Heather Heath and its heather honey vault right away.', 'Öppnar Ljungheden och dess ljunghonungsvalv direkt.'] },
  tree: { once: true, usd: '$19.99', icon: 'crown', best: true, name: ['The whole tree', 'Hela trädet'], what: ['Every meadow, double nectar for good, a hive of golden wax and 20 extra bees.', 'Alla ängar, dubbel nektar för alltid, en kupa i gyllene vax och 20 extra bin.'] },
  // rapporten 18 dec: p5 Blomsterregn (förbrukningsköp) och p6 vaxets färger (engångsköp, väljs i Kupans utseende)
  bloom: { usd: '$0.99', icon: 'flower', name: ['Flower rain', 'Blomsterregn'], what: ['Double nectar from every meadow for 2 hours, even while you are away.', 'Dubbel nektar från alla ängar i 2 timmar, även medan du är borta.'] },
  rosewax: { once: true, skin: 'rose', usd: '$0.99', icon: 'wax', name: ['Rose wax', 'Rosenvax'], what: ['A soft pink comb. Choose it under Hive decor.', 'En mjukt rosa vaxkaka. Välj den i Kupans utseende.'] },
  heatherwax: { once: true, skin: 'heather', usd: '$0.99', icon: 'wax', name: ['Dark heather wax', 'Mörk ljung'], what: ['A deep purple comb. Choose it under Hive decor.', 'En djupt lila vaxkaka. Välj den i Kupans utseende.'] },
  moonwax: { once: true, skin: 'moon', usd: '$1.99', icon: 'wax', name: ['Moon wax', 'Månvax'], what: ['A pale silver comb that shimmers. Choose it under Hive decor.', 'En blek silverkaka som skimrar. Välj den i Kupans utseende.'] },
};
export const ORDER = ['tree', 'bigstore', 'heath', 'starter', 'bloom', 'nectar'];
export const SKINS = ['', 'gold', 'rose', 'heather', 'moon'];   // '' = vanligt vax, gold = Hela trädet

// ---------- dagens gåva: sju kort, ett per dag man spelar ----------
export const GIFTS = [
  { honey: 60 }, { wax: 25 }, { honey: 120 }, { pollen: 60 },
  { bees: 2, rare: true }, { wax: 60 }, { honey: 300, wax: 80, big: true },
];

// ---------- smeknamn (inga egna namn: Apple 1.2) ----------
export const NICK_A = ['Busy', 'Golden', 'Sunny', 'Fuzzy', 'Clover', 'Honey', 'Buzzy', 'Little', 'Meadow', 'Amber'];
export const NICK_B = ['Bee', 'Drone', 'Comb', 'Queen', 'Keeper', 'Bloom', 'Hive', 'Petal', 'Nectar', 'Buzz'];

// ---------- «Fler spel»: reservlistan när appar.8bitcat.io inte nås (bara spel) ----------
export const MORE = [
  { id: '6818844405', sv: 'Pixelcity: Familj & husdjur', en: 'Pixelcity: Life Sim' },
  { id: '6843512242', sv: 'Last Fire: Survive the Night', en: 'Last Fire: Survive the Night' },
  { id: '6844266864', sv: 'Add & Conquer', en: 'Add & Conquer' },
  { id: '6845627013', sv: 'Kurvkungen', en: 'Kurvkungen' },
  { id: '6845551031', sv: 'Survive the Sea', en: 'Survive the Sea' },
  { id: '6843474604', sv: 'Moon Dust Inc', en: 'Moon Dust Inc' },
  { id: '6839119728', sv: 'Mobilfabriken: Tycoon', en: 'Smartphone Empire: Tycoon' },
  { id: '6840295031', sv: 'Imperium: Lagar & Nationer', en: 'Imperium: Laws & Nations' },
  { id: '6843678986', sv: '2011 Jupiter Incident Lite', en: '2011 Jupiter Incident Lite' },
];

// s6: evenemang (samma datum som In-App Event «Lindblomningen» i App Store Connect). Datumen är lokala kalenderdagar.
export const EVENTS = [
  { id: 'lindblom', zone: 'linden', patch: 'linden', from: '2027-01-15', to: '2027-01-22', name: ['Linden Bloom', 'Lindblomningen'],
    text: ['The lindens bloom in the middle of winter! Linden Avenue is open for everyone and gives double nectar this week.', 'Lindarna blommar mitt i vintern! Lindallén är öppen för alla och ger dubbel nektar den här veckan.'] },
];
