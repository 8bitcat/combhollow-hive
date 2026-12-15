// Hollowmere – allt innehåll: reglerna, nätterna, berättelsen, sluten, namnen, utrustningen och «Fler spel».
// All text är par [engelska, svenska].

// ---------- nattens regler ----------
// Varje regel har en «gåta» som syns på gästen eller i papperen. En gäst som bryter mot en regel är inte människa
// och ska få «Fullt». short = raden på regelbladet, how = förklaringen när regeln är ny.
export const RULES = {
  booking: { short: ['Only guests with a booking.', 'Bara gäster med bokning.'], how: ['The name on the ID must be in tonight\'s booking ledger – spelled exactly the same.', 'Namnet på legitimationen ska stå i kvällens bokningsliggare – stavat exakt likadant.'] },
  fingers: { short: ['Five fingers on each hand.', 'Fem fingrar på varje hand.'], how: ['Count the fingers on the hand resting on the desk.', 'Räkna fingrarna på handen som vilar på disken.'] },
  photo: { short: ['The face must match the ID photo.', 'Ansiktet ska stämma med fotot.'], how: ['Hair and eyes in the photo must be the same as on the guest.', 'Hår och ögon på fotot ska vara som på gästen.'] },
  drip: { short: ['Nothing that drips lake water.', 'Inget som droppar sjövatten.'], how: ['Rain stops at the door. Lake water keeps dripping from the sleeves.', 'Regnet stannar vid dörren. Sjövatten fortsätter droppa från ärmarna.'] },
  shadow: { short: ['Everyone casts a shadow.', 'Alla har en skugga.'], how: ['Turn on your lamp and look at the wall behind the guest.', 'Tänd lampan och titta på väggen bakom gästen.'] },
  room6: { short: ['No one gets room 6.', 'Ingen får rum 6.'], how: ['Room 6 is not for rent. Whoever asks for it is not a guest.', 'Rum 6 hyrs inte ut. Den som frågar efter det är ingen gäst.'] },
  expiry: { short: ['The ID must still be valid.', 'Legitimationen ska vara giltig.'], how: ['Compare the expiry year with tonight\'s date in the ledger.', 'Jämför året den gäller till med kvällens datum i liggaren.'] },
  blink: { short: ['Real eyes blink.', 'Riktiga ögon blinkar.'], how: ['Watch the guest for a moment. People blink every few seconds.', 'Titta på gästen en stund. Människor blinkar med några sekunders mellanrum.'] },
  reflection: { short: ['Everyone shows in the window.', 'Alla syns i fönstret.'], how: ['The dark window behind the desk shows a reflection of every living guest.', 'Det mörka fönstret bakom disken speglar varje levande gäst.'] },
  signature: { short: ['Signatures must match.', 'Namnteckningen ska stämma.'], how: ['The signature on the ID must look like the one in the booking ledger.', 'Namnteckningen på legitimationen ska se ut som den i liggaren.'] },
  weed: { short: ['No lake weed.', 'Inget sjögräs.'], how: ['Look for green strands of weed in the hair and on the collar.', 'Leta efter gröna trådar av sjögräs i håret och på kragen.'] },
  teeth: { short: ['Human teeth only.', 'Bara människotänder.'], how: ['Watch the mouth when the guest speaks. Too many sharp teeth means no.', 'Titta på munnen när gästen pratar. För många vassa tänder betyder nej.'] },
  height: { short: ['No one taller than the mark.', 'Ingen längre än märket.'], how: ['The brass mark on the door frame is as tall as any person gets.', 'Mässingsmärket på dörrkarmen är så långt som en människa kan bli.'] },
  breath: { short: ['Breath fogs in the cold.', 'Andedräkten syns i kylan.'], how: ['The heating is broken. Living guests breathe out small clouds.', 'Värmen är trasig. Levande gäster andas ut små moln.'] },
  glow: { short: ['Eyes do not glow in the dark.', 'Ögon lyser inte i mörkret.'], how: ['Turn your lamp off and look at the eyes.', 'Släck lampan och titta på ögonen.'] },
  bell: { short: ['Every guest rings the bell.', 'Alla gäster ringer på klockan.'], how: ['Listen. The ones from the lake just appear at the desk.', 'Lyssna. De från sjön står bara plötsligt vid disken.'] },
  born: { short: ['No one born before 1900.', 'Ingen född före 1900.'], how: ['Check the year of birth on the ID.', 'Kolla födelseåret på legitimationen.'] },
  camera: { short: ['No guest is already in the hallway.', 'Ingen gäst står redan i korridoren.'], how: ['Check the hallway camera. If the guest is already up there, the one at the desk is not.', 'Kolla korridorkameran. Står gästen redan där uppe är den vid disken något annat.'] },
  twoshadows: { short: ['Exactly one shadow.', 'Exakt en skugga.'], how: ['With the lamp on: two shadows means two of something.', 'Med lampan tänd: två skuggor betyder två av något.'] },
  // Sjöflygeln (1.1)
  ring: { short: ['No green rings.', 'Inga gröna ringar.'], how: ['Gold rings are fine. A ring gone green from lake water is not.', 'Guldringar går bra. En ring som blivit grön av sjövatten gör det inte.'] },
  stamp: { short: ['The ID has the county stamp.', 'Legitimationen har länets stämpel.'], how: ['Every real ID has a red round stamp in the corner of the photo.', 'Varje riktig legitimation har en röd rund stämpel i hörnet av fotot.'] },
  pupils: { short: ['Every eye has a pupil.', 'Varje öga har en pupill.'], how: ['Look into the eyes. Milk-white eyes with no dark dot are from the lake.', 'Titta i ögonen. Mjölkvita ögon utan mörk prick kommer från sjön.'] },
  echo: { short: ['No one repeats the last guest.', 'Ingen upprepar förra gästen.'], how: ['Remember what each guest says. An echo uses the words of the guest before.', 'Kom ihåg vad varje gäst säger. Ett eko använder förra gästens ord.'] },
  mirror: { short: ['No mirror writing.', 'Ingen spegelskrift.'], how: ['The name on the ID must read left to right, not back to front.', 'Namnet på legitimationen ska läsas från vänster, inte spegelvänt.'] },
  frost: { short: ['No frost on the fingers.', 'Ingen frost på fingrarna.'], how: ['Warm hands are pink. Fingertips white with frost have been under the ice.', 'Varma händer är rosa. Fingertoppar vita av frost har varit under isen.'] },
};
// i vilken ordning reglerna kommer (natt 1 har två). Sjöflygelns regler kommer natt 22–27.
export const RULE_NIGHT = { booking: 1, fingers: 1, photo: 2, drip: 3, shadow: 4, room6: 5, expiry: 6, blink: 7, reflection: 8, signature: 9, weed: 10, teeth: 11, height: 12, breath: 13, glow: 14, bell: 15, born: 16, camera: 17, twoshadows: 18, ring: 22, stamp: 23, pupils: 24, echo: 25, mirror: 26, frost: 27 };
export const FREE_NIGHTS = 7, LAST_NIGHT = 20, SECRET_NIGHT = 21;
// ---------- Sjöflygeln (utbyggnaden 1.1): nätterna 22–29 ----------
// Öppnar när natt 7 är klarad. Natt 22 är gratis att prova, 23–29 ingår i köpet «Sjöflygeln».
// Reglerna: de åtta första från huvudhuset + en ny sjöregel per natt; natt 28–29 tar tillbaka fyra svåra gamla.
export const LAKE_FIRST = 22, LAKE_LAST = 29, LAKE_FREE = 22;
export const isLake = (n) => n >= LAKE_FIRST && n <= LAKE_LAST;
const LAKE_EXTRA = { 28: ['reflection', 'teeth'], 29: ['glow', 'twoshadows'] };
const LAKE_BASE = ['booking', 'fingers', 'photo', 'drip', 'shadow', 'room6', 'expiry', 'blink'];
export const rulesFor = (n) => {
  if (isLake(n)) { const out = [...LAKE_BASE, ...Object.keys(RULE_NIGHT).filter((r) => RULE_NIGHT[r] >= LAKE_FIRST && RULE_NIGHT[r] <= n)]; for (let k = 28; k <= n; k++) out.push(...(LAKE_EXTRA[k] || [])); return out; }
  return Object.keys(RULE_NIGHT).filter((r) => RULE_NIGHT[r] <= Math.min(n, 18));
};
export const newRules = (n) => (isLake(n) && LAKE_EXTRA[n] ? [...LAKE_EXTRA[n]] : Object.keys(RULE_NIGHT).filter((r) => RULE_NIGHT[r] === n));
export const lakeNo = (n) => n - LAKE_FIRST + 1;   // Sjöflygelns natt 1–8
// gäster per natt och hur ofta en av dem inte är människa
export function nightPlan(n) {
  if (n === SECRET_NIGHT) return { guests: 9, odd: 0.5, drain: 1.2 };
  if (isLake(n)) { const k = n - LAKE_FIRST; return { guests: Math.min(11, 7 + Math.ceil(k / 2)), odd: Math.min(0.6, 0.42 + k * 0.025), drain: 1.15 + k * 0.05 }; }
  return { guests: Math.min(10, 4 + Math.ceil(n / 2)), odd: Math.min(0.55, 0.3 + n * 0.015), drain: 1 + Math.max(0, n - 12) * 0.05 };
}
export const NIGHT_DATE = (n) => n === SECRET_NIGHT ? ['31 OCT 1961', '31 OKT 1961'] : isLake(n) ? ['{0} DEC 1986', '{0} DEC 1986'] : ['{0} NOV 1986', '{0} NOV 1986'];
export const NIGHT_DAY = (n) => (isLake(n) ? n - 21 : n + 2); // dagen i datumet ovan ({0})
export const YEAR = 1986;

// ---------- berättelsen: en sida per natt, med en ny fråga på slutet ----------
export const STORY = {
  1: [['The night porter before you was called Edwin Marsh. He left his lamp, his coat and a note: «Follow the rules. All of them.»', 'Nattportiern före dig hette Edwin Marsh. Han lämnade kvar sin lampa, sin rock och en lapp: «Följ reglerna. Alla.»'], ['Why did he leave his coat?', 'Varför lämnade han kvar rocken?']],
  2: [['A guest you sent away stood at the edge of the lake until dawn. He never looked back at the motel.', 'En gäst du skickade bort stod vid sjökanten till gryningen. Han tittade aldrig tillbaka mot motellet.'], ['What was he waiting for?', 'Vad väntade han på?']],
  3: [['There are wet footprints on the stairs. They go down to the lake, but none come back.', 'Det finns våta fotspår i trappan. De går ner till sjön, men inga kommer tillbaka.'], ['Who walked down there?', 'Vem gick ner dit?']],
  4: [['In the drawer: Edwin\'s logbook. The last page says «Room 6 keeps calling. I will not answer.»', 'I lådan: Edwins loggbok. Sista sidan säger «Rum 6 ringer hela tiden. Jag svarar inte.»'], ['Who is in room 6?', 'Vem är i rum 6?']],
  5: [['The owner, Mrs Vale, phoned at noon: «Room 6 has been empty since 1961. Do not give anyone that key.»', 'Ägaren, fru Vale, ringde vid lunch: «Rum 6 har stått tomt sedan 1961. Ge ingen den nyckeln.»'], ['Then who keeps calling from it?', 'Vem ringer då därifrån?']],
  6: [['An old postcard behind the key board: the motel in summer, no fog at all. Written on the back: «Before the water came.»', 'Ett gammalt vykort bakom nyckeltavlan: motellet på sommaren, ingen dimma alls. På baksidan: «Innan vattnet kom.»'], ['What came out of the water?', 'Vad kom upp ur vattnet?']],
  7: [['At dawn the phone in room 6 rang one last time. It was Edwin\'s voice. «Don\'t let them take your coat too.»', 'Vid gryningen ringde telefonen i rum 6 en sista gång. Det var Edwins röst. «Låt dem inte ta din rock också.»'], ['Edwin is still in the motel. Where?', 'Edwin är kvar i motellet. Var?']],
  8: [['Edwin\'s coat is gone from the hook. Someone in the hallway was wearing it.', 'Edwins rock är borta från kroken. Någon i korridoren hade den på sig.'], ['Who wears a dead man\'s coat?', 'Vem bär en död mans rock?']],
  9: [['The ledger from 1961 is in the basement. Every page is signed in the same hand, even the guests\' names.', 'Liggaren från 1961 ligger i källaren. Varje sida är signerad med samma handstil, även gästernas namn.'], ['Who signed them all?', 'Vem skrev under allihop?']],
  10: [['The lake was a valley once. A village lay at the bottom, and the motel was its inn.', 'Sjön var en dal en gång. En by låg på botten, och motellet var dess värdshus.'], ['Did the villagers ever leave?', 'Flyttade byborna någonsin?']],
  11: [['A child guest drew you a picture: the motel under water, every window lit.', 'Ett gästbarn ritade en bild åt dig: motellet under vatten, alla fönster tända.'], ['Is the motel above the water, or under it?', 'Ligger motellet ovanför vattnet, eller under det?']],
  12: [['Mrs Vale finally came by in daylight. She would not step past the door frame.', 'Fru Vale kom äntligen förbi i dagsljus. Hon ville inte gå förbi dörrkarmen.'], ['What is she afraid of inside?', 'Vad är hon rädd för där inne?']],
  13: [['The radio found a station that does not exist. A weather report for 1961: «Heavy rain. The dam is holding.»', 'Radion hittade en station som inte finns. En väderrapport från 1961: «Kraftigt regn. Dammen håller.»'], ['Did it hold?', 'Höll den?']],
  14: [['In the dark, you saw your own eyes in the window. For a moment they were glowing too.', 'I mörkret såg du dina egna ögon i fönstret. Ett ögonblick lyste de också.'], ['How long can a porter stay human here?', 'Hur länge kan en portier vara människa här?']],
  15: [['Nobody rang the bell at 03:33, yet the bell moved by itself.', 'Ingen ringde på klockan 03.33, ändå rörde den sig av sig själv.'], ['Who is standing at your desk when you cannot see them?', 'Vem står vid din disk när du inte ser dem?']],
  16: [['A guest born in 1889 asked for «his old room». He knew the way without a key.', 'En gäst född 1889 frågade efter «sitt gamla rum». Han hittade dit utan nyckel.'], ['How many of the old guests never left?', 'Hur många av de gamla gästerna gick aldrig härifrån?']],
  17: [['On the camera, Edwin stood outside room 6 and waved at you. Then the picture went black.', 'På kameran stod Edwin utanför rum 6 och vinkade åt dig. Sedan blev bilden svart.'], ['Is he asking for help, or bait?', 'Ber han om hjälp, eller är det ett bete?']],
  18: [['Mrs Vale\'s confession, in a letter: «The dam broke because I opened it. I wanted the valley for my lake.»', 'Fru Vales bekännelse, i ett brev: «Dammen brast för att jag öppnade den. Jag ville ha dalen till min sjö.»'], ['What does the lake want back?', 'Vad vill sjön ha tillbaka?']],
  19: [['All keys hang on the board tonight, except one. The key to room 6 is gone.', 'Alla nycklar hänger på tavlan i natt, utom en. Nyckeln till rum 6 är borta.'], ['Who took it, and what will they open?', 'Vem tog den, och vad ska de öppna?']],
  20: [['The last night of your contract. The fog is thinner than ever.', 'Sista natten på ditt kontrakt. Dimman är tunnare än någonsin.'], ['How does it end?', 'Hur slutar det?']],
  21: [['31 October 1961. You are Margaret Vale, and the rain will not stop. The dam keeper wants an answer before dawn.', '31 oktober 1961. Du är Margaret Vale, och regnet slutar inte. Dammvakten vill ha ett svar före gryningen.'], ['What did she choose?', 'Vad valde hon?']],
  // Sjöflygeln
  22: [['Mrs Vale unlocked the Lake Wing, closed since 1961. Its doors open straight onto the ice, and its guests come from the water side.', 'Fru Vale låste upp Sjöflygeln, stängd sedan 1961. Dörrarna går rakt ut på isen, och gästerna kommer från sjösidan.'], ['Why open it now?', 'Varför öppna den nu?']],
  23: [['The Lake Wing ledger has a stamp on every page. Someone has been checking these guests long before you.', 'Sjöflygelns liggare har en stämpel på varje sida. Någon har granskat de här gästerna långt före dig.'], ['Who held the stamp?', 'Vem höll i stämpeln?']],
  24: [['A fisherman told you the lake has eyes in winter. «Pale ones. They look up through the ice.»', 'En fiskare berättade att sjön har ögon på vintern. «Bleka. De tittar upp genom isen.»'], ['What are they looking for?', 'Vad letar de efter?']],
  25: [['Every word spoken in the Lake Wing comes back an hour later from under the floor.', 'Varje ord som sägs i Sjöflygeln kommer tillbaka en timme senare under golvet.'], ['Who is listening down there?', 'Vem lyssnar där nere?']],
  26: [['The window in the Lake Wing shows the motel the wrong way round. In it, the porter at the desk is not you.', 'Fönstret i Sjöflygeln visar motellet spegelvänt. Där inne är portiern vid disken inte du.'], ['Who is sitting at the other desk?', 'Vem sitter vid den andra disken?']],
  27: [['The ice is thickest around room 6 of the Lake Wing. Under it, a light is on.', 'Isen är tjockast runt Sjöflygelns rum 6. Under den lyser en lampa.'], ['Who lives in the drowned room?', 'Vem bor i det drunknade rummet?']],
  28: [['Edwin\'s handwriting appears in the Lake Wing ledger: «They are learning. They know every rule now.»', 'Edwins handstil dyker upp i Sjöflygelns liggare: «De lär sig. Nu kan de alla regler.»'], ['How do you stop something that learns?', 'Hur stoppar man något som lär sig?']],
  29: [['At dawn the ice cracked from shore to shore. The Lake Wing is quiet, and on the desk lies a key that was never made.', 'I gryningen sprack isen från strand till strand. Sjöflygeln är tyst, och på disken ligger en nyckel som aldrig tillverkats.'], ['What does the key open?', 'Vad öppnar nyckeln?']],
};

// ---------- Sjöregistret: en varelse per regel, låses upp första gången man avslöjar den ----------
export const REGISTER = {
  booking: ['The Unbooked', 'Den obokade'], fingers: ['The Sixth Finger', 'Sjätte fingret'], photo: ['The Borrowed Face', 'Det lånade ansiktet'],
  drip: ['The Drowned Guest', 'Den drunknade gästen'], shadow: ['The Shadowless', 'Den skugglösa'], room6: ['The Tenant of Six', 'Hyresgästen i sexan'],
  expiry: ['The Expired', 'Den utgångna'], blink: ['The Starer', 'Stirraren'], reflection: ['The Unreflected', 'Den ospeglade'],
  signature: ['The Forger', 'Förfalskaren'], weed: ['The Reed Walker', 'Vassvandraren'], teeth: ['The Smiler', 'Leendet'],
  height: ['The Tall Man', 'Den långe'], breath: ['The Breathless', 'Den andlösa'], glow: ['The Lantern Eyes', 'Lyktögat'],
  bell: ['The Silent Arrival', 'Den tysta ankomsten'], born: ['The Old Guest', 'Den gamla gästen'], camera: ['The Double', 'Dubbelgångaren'],
  twoshadows: ['The Two-in-One', 'Två i en'], ring: ['The Lake Bride', 'Sjöns brud'], stamp: ['The Unstamped', 'Den ostämplade'],
  pupils: ['The Milk-Eyed', 'Mjölkögat'], echo: ['The Echo', 'Ekot'], mirror: ['The Mirror Clerk', 'Spegelskrivaren'], frost: ['The Frozen Hand', 'Den frusna handen'],
};
export const REGISTER_ORDER = Object.keys(RULE_NIGHT);

// ---------- Hittegodset: tolv saker som hittas vid gryningen. Hela samlingen ger Sjöklockan + 300 i lön ----------
// art: 10×10 pixlar. o = sakens färg, d = mörkare, # = kontur, w = ljus
export const LOST = {
  watch: { name: ['Stopped pocket watch', 'Stannat fickur'], what: ['It stopped at 03:33.', 'Det stannade 03.33.'], col: '#d8b15a', art: ['...##.....', '..#ww#....', '.#oooo#...', '#oowooo#..', '#oowddo#..', '#oooooo#..', '.#oooo#...', '..####....', '..........', '..........'] },
  glove: { name: ['Edwin\'s glove', 'Edwins handske'], what: ['Still warm inside.', 'Fortfarande varm inuti.'], col: '#6a4a3a', art: ['.#.#.#....', '#o#o#o#...', '#o#o#o#.#.', '#oooooo#o#', '#oooooooo#', '#ooooooo#.', '.#oooooo#.', '.#dddddd#.', '.########.', '..........'] },
  postcard: { name: ['Postcard from 1961', 'Vykort från 1961'], what: ['«Wish you were here.» No name.', '«Önskar att du var här.» Inget namn.'], col: '#e6dcc0', art: ['##########', '#oooooooo#', '#o#####oo#', '#o#ddd#oo#', '#o#####oo#', '#oooo#oo##', '#ooooooooo', '##########', '..........', '..........'] },
  drawing: { name: ['A child\'s drawing', 'En barnteckning'], what: ['The motel, under water.', 'Motellet, under vatten.'], col: '#7fb0c4', art: ['##########', '#oooooooo#', '#oo####oo#', '#oo#ww#oo#', '#oo####oo#', '#dddddddd#', '#dddddddd#', '##########', '..........', '..........'] },
  float: { name: ['Fishing float', 'Flöte'], what: ['Red and white, from the old pier.', 'Rött och vitt, från gamla bryggan.'], col: '#c8483c', art: ['....#.....', '....#.....', '...###....', '..#ooo#...', '..#ooo#...', '..#www#...', '..#www#...', '...###....', '....#.....', '..........'] },
  ring: { name: ['Wedding ring', 'Vigselring'], what: ['Engraved «M.V. 1958».', 'Graverad «M.V. 1958».'], col: '#e2c25a', art: ['..........', '...####...', '..#oooo#..', '.#oo##oo#.', '.#o#..#o#.', '.#oo##oo#.', '..#oooo#..', '...####...', '..........', '..........'] },
  jar: { name: ['Jar of lake water', 'Burk med sjövatten'], what: ['Something small swims in it.', 'Något litet simmar i den.'], col: '#3d7f7a', art: ['..######..', '..#dddd#..', '.#wwwwww#.', '.#oooooo#.', '.#oowooo#.', '.#oooooo#.', '.#oooooo#.', '.########.', '..........', '..........'] },
  ticket: { name: ['Dam opening ticket', 'Biljett till dammens invigning'], what: ['1958. Seat 6.', '1958. Plats 6.'], col: '#d9c46a', art: ['..........', '##########', '#oooo#ooo#', '#o##o#ooo#', '#oooo#o#o#', '#o##o#ooo#', '#oooo#ooo#', '##########', '..........', '..........'] },
  shell: { name: ['Mussel shell', 'Musselskal'], what: ['It hums when you hold it to your ear.', 'Det surrar när man håller det mot örat.'], col: '#5a6f8a', art: ['..........', '...####...', '..#oooo#..', '.#owoooo#.', '#oowooooo#', '#owoooooo#', '.#oooooo#.', '..######..', '..........', '..........'] },
  bear: { name: ['Teddy bear', 'Nalle'], what: ['Its fur smells of fog.', 'Pälsen luktar dimma.'], col: '#a0704a', art: ['.##...##..', '#oo#.#oo#.', '#oo###oo#.', '.#oooooo#.', '.#o#oo#o#.', '.#oooooo#.', '.#oo##oo#.', '..#oooo#..', '..######..', '..........'] },
  film: { name: ['Reel of film', 'Filmrulle'], what: ['Home movies of a summer by a valley.', 'Hemfilm från en sommar i en dal.'], col: '#4a4a52', art: ['..######..', '.#oooooo#.', '#oo#oo#oo#', '#oooooooo#', '#oo#ww#oo#', '#oooooooo#', '#oo#oo#oo#', '.#oooooo#.', '..######..', '..........'] },
  umbrella: { name: ['Black umbrella', 'Svart paraply'], what: ['It is still dripping. It has not rained for days.', 'Det droppar fortfarande. Det har inte regnat på flera dagar.'], col: '#2e3a40', art: ['...####...', '.##oooo##.', '#oooooooo#', '##########', '....#.....', '....#.....', '....#.....', '....#..#..', '.....##...', '..........'] },
};
export const LOST_ORDER = Object.keys(LOST);
export const LOST_REWARD = 300;

// ---------- dekor vid disken (kosmetika): klockor och tapeter ----------
// cost = lön, iap = ingår i köpet, prize = belöning för hela hittegodset
export const DECOR = {
  bell_brass: { kind: 'bell', name: ['Brass bell', 'Mässingsklocka'], cost: 0, c: ['#c8b45a', '#efe0a0', '#5e5124'] },
  bell_silver: { kind: 'bell', name: ['Silver bell', 'Silverklocka'], cost: 180, c: ['#b8c2c4', '#eef3f2', '#6a7476'] },
  bell_lake: { kind: 'bell', name: ['Lake bell', 'Sjöklocka'], prize: 'lost', c: ['#3d8f86', '#8fe0cf', '#1e4a46'] },
  bell_gold: { kind: 'bell', name: ['Gold bell', 'Guldklocka'], iap: 'keepsake', c: ['#f0c23a', '#fff0a0', '#9a6a10'] },
  wall_sage: { kind: 'wall', name: ['Old green', 'Gammalgrön'], cost: 0, c: ['#1d2826', '#26332f'] },
  wall_rose: { kind: 'wall', name: ['Faded rose', 'Blekt rosa'], cost: 150, c: ['#2e2226', '#3e2c31'] },
  wall_lake: { kind: 'wall', name: ['Lake blue', 'Sjöblå'], cost: 220, c: ['#17262e', '#1f3540'] },
  wall_velvet: { kind: 'wall', name: ['Red velvet', 'Röd sammet'], iap: 'keepsake', c: ['#2c1416', '#47201f'] },
};
export const DECOR_ORDER = ['bell_brass', 'bell_silver', 'bell_lake', 'bell_gold', 'wall_sage', 'wall_rose', 'wall_lake', 'wall_velvet'];

// ---------- dagens uppdrag: tre om dagen, 25 i lön var och 50 extra för alla tre ----------
export const MISSIONS = {
  refuse: { n: 3, t: ['Send away {0} guests that are not human', 'Skicka bort {0} gäster som inte är människor'] },
  keys: { n: 6, t: ['Give keys to {0} real guests', 'Ge nycklar till {0} riktiga gäster'] },
  perfect: { n: 1, t: ['Survive a night without a mistake', 'Klara en natt utan fel'] },
  lake: { n: 1, t: ['Survive a night in the Lake Wing', 'Klara en natt i Sjöflygeln'] },
  call: { n: 1, t: ['Answer the phone from room 6', 'Svara i telefonen från rum 6'] },
  daily: { n: 1, t: ['Meet today\'s guest', 'Möt dagens gäst'] },
  knock: { n: 1, t: ['Lock the doors in the right order', 'Lås dörrarna i rätt ordning'] },
  nights: { n: 2, t: ['Survive {0} nights', 'Klara {0} nätter'] },
};
export const MISSION_PAY = 25, MISSION_BONUS = 50;

// ---------- händelsen som lanserar Sjöflygeln (och App Store-händelsen med samma datum) ----------
// Under händelsen: ett Sjöflygel-uppdrag varje dag, dubbel lön i Sjöflygeln och en extra gåva om dagen.
export const EVENT = { id: 'sjoflygeln', from: '2026-12-20', to: '2027-01-17', name: ['Lake Wing Opening', 'Sjöflygeln öppnar'], text: ['Double wages in the Lake Wing, a Lake Wing task every day and an extra gift.', 'Dubbel lön i Sjöflygeln, ett uppdrag i Sjöflygeln varje dag och en extra gåva.'] };

// ---------- nyheter i versionen (visas en gång efter uppdateringen) ----------
export const WHATS_NEW = { v: '1.2', title: ['New: 15 languages', 'Nytt: 15 språk'], lines: [
  ['Hollowmere now speaks 15 languages', 'Hollowmere talar nu 15 språk'],
  ['Change language under Settings → Language', 'Byt språk under Inställningar → Språk'],
  ['8 new nights in the Lake Wing, with 6 new rules', '8 nya nätter i Sjöflygeln, med 6 nya regler'],
  ['Desk decor, daily tasks and Game Center', 'Dekor vid disken, dagens uppdrag och Game Center'],
] };
// det som sägs i telefonen från rum 6 (ett nytt meddelande per natt, inget om man låter bli att svara)
export const ROOM6 = [
  ['…is someone there? It\'s so wet in here.', '…är det någon där? Det är så blött här inne.'],
  ['Don\'t give the tall one a key. Please.', 'Ge inte den långa en nyckel. Snälla.'],
  ['I can hear the water in the walls.', 'Jag hör vattnet i väggarna.'],
  ['It\'s me. Edwin. Don\'t hang up.', 'Det är jag. Edwin. Lägg inte på.'],
  ['They wear our faces. Count their fingers.', 'De bär våra ansikten. Räkna fingrarna.'],
  ['Mrs Vale knows. Ask her about the dam.', 'Fru Vale vet. Fråga henne om dammen.'],
  ['There is a brass key under the desk. Keep it.', 'Det finns en mässingsnyckel under disken. Spara den.'],
  ['I tried to leave. The lake brought me back.', 'Jag försökte gå härifrån. Sjön tog tillbaka mig.'],
  ['The coat keeps you warm. They hate warm things.', 'Rocken håller dig varm. De hatar varma saker.'],
  ['Room 6 has a window to the bottom of the lake.', 'Rum 6 har ett fönster mot sjöns botten.'],
];

// ---------- sluten (natt 20 vid gryningen) ----------
export const ENDINGS = {
  stay: { name: ['The Night Porter', 'Nattportiern'], need: null, text: ['You stay at the desk until the sun comes up, and the next night, and the one after that. Hollowmere has a porter again. The lake is patient.', 'Du blir kvar vid disken tills solen går upp, och nästa natt, och natten därpå. Hollowmere har en portier igen. Sjön har tålamod.'] },
  room6: { name: ['Room 6', 'Rum 6'], need: null, text: ['You climb the stairs and open room 6. The window shows the bottom of the lake, and Edwin is standing in it. He smiles, and walks out past you. The door closes.', 'Du går upp och öppnar rum 6. Fönstret visar sjöns botten, och Edwin står i det. Han ler och går ut förbi dig. Dörren stängs.'] },
  key: { name: ['The Last Key', 'Den sista nyckeln'], need: 'calls', text: ['You lock room 6 with Edwin\'s brass key from the outside. The phone stops ringing. In the morning, Edwin walks in through the front door, dry, and asks for coffee.', 'Du låser rum 6 med Edwins mässingsnyckel utifrån. Telefonen slutar ringa. På morgonen kommer Edwin in genom ytterdörren, torr, och ber om kaffe.'] },
  fog: { name: ['The Fog Lifts', 'Dimman lättar'], need: 'perfect', text: ['You open every window to the lake. The fog rolls out over the water, and for the first time since 1961 you can see the far shore – and a village, waving.', 'Du öppnar alla fönster mot sjön. Dimman rullar ut över vattnet, och för första gången sedan 1961 syns andra stranden – och en by som vinkar.'] },
  leave: { name: ['Checkout', 'Utcheckning'], need: null, text: ['You hang every key back on the board and walk out into the morning. Behind you, the bell rings once. You do not turn around.', 'Du hänger tillbaka alla nycklar på tavlan och går ut i morgonen. Bakom dig ringer klockan en gång. Du vänder dig inte om.'] },
};
export const ENDING_ORDER = ['stay', 'room6', 'key', 'fog', 'leave'];

// ---------- gästerna ----------
export const FIRST = ['Agnes', 'Walter', 'Iris', 'Harold', 'Mabel', 'Otto', 'Ruth', 'Felix', 'Doris', 'Arthur', 'Nora', 'Leon', 'Edith', 'Victor', 'Clara', 'Ernest', 'Hazel', 'Stanley', 'Vera', 'Milo', 'Greta', 'Silas', 'June', 'Rupert', 'Alma', 'Bruno', 'Ines', 'Cyril', 'Lotte', 'Gideon', 'Pearl', 'Hugo'];
export const LAST = ['Hale', 'Brenner', 'Quist', 'Morrow', 'Lindqvist', 'Ashby', 'Pell', 'Torvald', 'Graves', 'Whitlock', 'Saar', 'Fenwick', 'Okafor', 'Rask', 'Delaney', 'Moss', 'Harlan', 'Voss', 'Kemp', 'Ostrander', 'Lund', 'Bishop', 'Crane', 'Nyberg'];
// en gäst som säger något när den ställer sig vid disken
export const HELLO = [
  ['Evening. I have a reservation.', 'God kväll. Jag har bokat.'], ['Terrible fog out there.', 'Hemsk dimma därute.'], ['Just one night, please.', 'Bara en natt, tack.'],
  ['Is the restaurant still open?', 'Är restaurangen fortfarande öppen?'], ['My car broke down by the lake.', 'Bilen gick sönder nere vid sjön.'], ['A quiet room, if you have one.', 'Ett tyst rum, om ni har.'],
  ['I drove all the way from the city.', 'Jag har kört hela vägen från stan.'], ['Do you take cash?', 'Tar ni kontanter?'], ['Sorry it\'s so late.', 'Förlåt att det är så sent.'],
  ['Is it always this cold here?', 'Är det alltid så här kallt här?'], ['I stayed here years ago.', 'Jag bodde här för många år sedan.'], ['The road signs are all gone.', 'Vägskyltarna är borta allihop.'],
];
export const HELLO6 = [
  ['I\'d like room 6, please. It\'s my room.', 'Jag vill ha rum 6, tack. Det är mitt rum.'], ['Room 6. I always stay in room 6.', 'Rum 6. Jag bor alltid i rum 6.'],
  ['Is room 6 free? Someone is waiting for me there.', 'Är rum 6 ledigt? Någon väntar på mig där.'],
];

// ---------- utrustningen (köps för lönen vid gryningen) ----------
export const GEAR = {
  battery: { cost: 90, icon: 'lamp', name: ['Stronger lamp', 'Starkare lampa'], what: ['One more bar of light every night.', 'Ett streck ljus till varje natt.'] },
  coffee: { cost: 60, icon: 'coffee', name: ['Coffee machine', 'Kaffebryggare'], what: ['Once a night: a cup brings back one bar of light.', 'En gång per natt: en kopp ger tillbaka ett streck ljus.'] },
  camera: { cost: 120, icon: 'camera', name: ['New camera', 'Ny kamera'], what: ['A sharper hallway camera: the knocks are shown twice.', 'Skarpare korridorkamera: knackningarna visas två gånger.'] },
  glass: { cost: 80, icon: 'info', name: ['Magnifier', 'Förstoringsglas'], what: ['Tap the ID photo or the hand to see it up close.', 'Tryck på fotot eller handen för att se det på nära håll.'] },
  radio: { cost: 40, icon: 'music', name: ['Old radio', 'Gammal radio'], what: ['Company through the night. The calls from room 6 come clearer.', 'Sällskap genom natten. Samtalen från rum 6 hörs tydligare.'] },
};
export const GEAR_ORDER = ['battery', 'coffee', 'glass', 'camera', 'radio'];

// smeknamn till kompislistan (ingen textinmatning)
export const NICK_A = ['Night', 'Quiet', 'Brass', 'Foggy', 'Lucky', 'Pale', 'Sleepy', 'Brave', 'Rainy', 'Late'];
export const NICK_B = ['Porter', 'Owl', 'Keeper', 'Lamp', 'Bellhop', 'Guest', 'Clerk', 'Moth', 'Lantern', 'Key'];

// Fler spel från 8bitcat: listan kommer från appar.8bitcat.io/flerspel (flerspel8.js). Det här är bara reserven utan
// nät och innan första hämtningen, och den har bara spel (inga appar). Appen själv visas aldrig.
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
