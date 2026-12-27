/* ============================================================
   SILENT, webversie · echte analyse, 100% in je eigen browser
   Wat dit écht doet:
   - echt opnemen met je microfoon (MediaRecorder)
   - echt inleveren van een eigen geluidsbestand
   - echte soortdetectie met BirdNET+ (Cornell Lab of Ornithology &
     Chemnitz University of Technology), draaiend op je eigen toestel
     via onnxruntime-web, geen server, geen upload: je audio verlaat
     je browser nooit
   - metingen + resultaten blijven bewaard in je browser (localStorage)
   - echte .txt-export van jouw eigen metingen en resultaten
   Geen nepdata: alles hier komt uit het model of uit jouw acties.
   Als iets niet lukt, staat er eerlijk waarom.
   ============================================================ */

const byId = id => document.getElementById(id);
const esc = s => (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------- taal: Nederlands voor BE/NL-bezoekers, anders Engels ----------
   - eerste bezoek: land via eigen worker (/geo, Cloudflare cf.country) met
     publieke fallback (ipwho.is), beide zonder key. NL/BE → Nederlands.
   - de keuze wordt bewaard; de NL/EN-knop overschrijft detectie altijd.    */
const LANG_KEY = 'silent_lang_v1';
const GEO_URLS = [
  'https://silent-ai.vanderstocktesmee.workers.dev/geo',
  'https://ipwho.is/'
];
let taal = 'en';

function T(nl, en) { return taal === 'nl' ? nl : en; }

function leesTaalVoorkeur() {
  try { const v = localStorage.getItem(LANG_KEY); return (v === 'nl' || v === 'en') ? v : null; }
  catch (e) { return null; }
}
function slaTaalVoorkeur(v) {
  try { localStorage.setItem(LANG_KEY, v); } catch (e) { /* geen opslag */ }
}
function zetTaal(v) { if (v === 'nl' || v === 'en') taal = v; }

function fetchTimeout(ms) {
  try { return (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(ms) : undefined; }
  catch (e) { return undefined; }
}

async function detecteerLand() {
  try {
    const r = await fetch(GEO_URLS[0], { signal: fetchTimeout(1200) });
    if (r.ok) { const j = await r.json(); if (j && j.country) return String(j.country).toUpperCase(); }
  } catch (e) { /* val terug op publieke bron */ }
  try {
    const r = await fetch(GEO_URLS[1], { signal: fetchTimeout(1200) });
    if (r.ok) { const j = await r.json(); if (j && j.country_code) return String(j.country_code).toUpperCase(); }
  } catch (e) { /* niks gevonden */ }
  return null;
}

async function bepaalTaal() {
  const voorkeur = leesTaalVoorkeur();
  if (voorkeur) { taal = voorkeur; return taal; }
  taal = 'en';
  const land = await detecteerLand();
  if (land === 'NL' || land === 'BE') { taal = 'nl'; slaTaalVoorkeur('nl'); }
  return taal;
}

/* vertaling van de statische pagina (keys = exacte Engelse tekst) */
const NL_STATISCH = {
  '1 · Record & submit': '1 · Opnemen & inleveren',
  '2 · Your measurements': '2 · Jouw metingen',
  '3 · Location & AI': '3 · Locatie & AI',
  'How does it work?': 'Hoe werkt het?',
  'Save measurements': 'Metingen opslaan',
  '🗑️ Clear all': '🗑️ Wis alle metingen',
  'Your forest, heard.': 'Jouw bos, gehoord.',
  'Capture': 'Vang',
  'your forest': 'jouw bos',
  ', in sound': ' in geluid',
  'Record where you stand, or upload an audio clip. SILENT hears which species are around. BirdNET, a bird-sound AI, runs entirely in your browser and turns that into concrete tips to make your patch healthier. No upload, no server: your audio never leaves your device.': 'Neem op waar je staat, of lever een geluidsfragment in. SILENT hoort welke soorten er rondkomen. BirdNET, een AI voor vogelgeluid, draait volledig in je browser en maakt daar concrete tips van om jouw plek gezonder te maken. Geen upload, geen server: je audio verlaat je toestel nooit.',
  '🎙️ New measurement': '🎙️ Nieuwe meting',
  'Tap to record': 'Tik om op te nemen',
  'or': 'of',
  'Drop your audio file here': 'Sleep je geluidsbestand hierheen',
  'Choose a file': 'Kies een bestand',
  'WAV, MP3 or any other recording · the file stays on your device': 'WAV, MP3 of een andere opname · het bestand blijft op je toestel',
  '🎧 Best results: 1 minute of quiet recording': '🎧 Beste resultaten: 1 minuut rustig opnemen',
  '🧠 Species detection via BirdNET. First measurement loads the model (~95 MB)': '🧠 Soortdetectie via BirdNET. De eerste meting laadt het model (~95 MB)',
  '🎙️ Sound only, no cameras needed': '🎙️ Alleen geluid, geen camera nodig',
  '🌿 Every measurement comes with advice for a healthier patch': '🌿 Bij elke meting komt advies voor een gezonder bosje',
  '🔒 Everything stays local in your browser: audio and analysis': '🔒 Alles blijft lokaal in je browser: audio én analyse',
  '📊 Your measurements': '📊 Jouw metingen',
  'Everything you actually submitted, with the real species the model hears and honest advice for a healthier patch. The first measurement loads the model (~95 MB, one-time); after that it just works.': 'Alles wat je écht hebt ingeleverd, met de echte soorten die het model hoort en eerlijk advies voor een gezonder bosje. De eerste meting laadt het model (~95 MB, één keer); daarna werkt het gewoon.',
  '⬇️ Export measurements (.txt)': '⬇️ Metingen exporteren (.txt)',
  'Location of your measurements': 'Locatie van je metingen',
  'Add your location. It stays local in your browser and appears in your export. With a location, the AI ecologist tailors your advice to your region: native plants and habitat tips that actually fit your area.': 'Voeg je locatie toe. Hij blijft lokaal in je browser en verschijnt in je export. Met een locatie maakt de AI-ecoloog je advies gebiedsspecifiek: inheemse planten en habitat-tips die écht bij jouw streek horen.',
  'Add location': 'Locatie toevoegen',
  'AI ecologist, automatic': 'AI-ecoloog, automatisch',
  'Every measurement automatically gets species-specific advice from our AI ecologist: what each detected call actually means, and which plants or structures attract that species. Detection stays 100% local, only the species list, measurements and (if you added one) your location go to the AI provider, never your audio.': 'Elke meting krijgt automatisch soort-specifiek advies van onze AI-ecoloog: wat elke gedetecteerde roep écht betekent, en welke planten of structuren die soort aantrekken. Detectie blijft 100% lokaal, alleen de soortenlijst, metingen en (als je er één toevoegde) je locatie gaan naar de AI-provider, nooit je audio.',
  'Set up AI': 'AI instellen',
  'Google Gemini (free tier)': 'Google Gemini (gratis)',
  'Z.ai · GLM (own credits)': 'Z.ai · GLM (eigen credits)',
  'Save key': 'Key opslaan',
  'Test connection': 'Verbinding testen',
  'Remove key': 'Key verwijderen',
  'Not configured.': 'Niet ingesteld.',
  'The AI ecologist is pre-configured: advice runs through our own tiny proxy server (free Cloudflare Worker) and the API key stays a server-side secret, visitors need no key and change nothing. Want a different provider or model? Adjust it below.': 'De AI-ecoloog is al ingesteld: het advies loopt via onze eigen mini-proxy (gratis Cloudflare Worker) en de API-key blijft een geheim op de server, bezoekers hebben geen key nodig en hoeven niets te doen. Andere provider of model? Pas het hieronder aan.',
  'SILENT · test version · species detection: BirdNET+ (Cornell Lab of Ornithology & Chemnitz University of Technology) · CC BY-NC-SA, non-commercial ·': 'SILENT · testversie · soortdetectie: BirdNET+ (Cornell Lab of Ornithology & Chemnitz University of Technology) · CC BY-NC-SA, niet-commercieel ·',
  '📱 Phone version': '📱 Telefoonversie',
  'Test version.': 'Testversie.',
  'Record': 'Opnemen',
  'Measurements': 'Metingen',
  'Location': 'Locatie'
};
const NL_PLACEHOLDER = {
  'API key': 'API-key',
  'model, optional override': 'model, optioneel (standaard laat je dit leeg)',
  'Proxy URL, optional, for a public demo: your key stays secret on your proxy server, visitors need no key (see proxy/ folder)': 'Proxy-URL, optioneel, voor een publieke demo: je key blijft geheim op je proxy-server, bezoekers hebben geen key nodig (zie map proxy/)'
};
const NL_ARIA = { 'Record': 'Opnemen' };

function updateTaalKnop() {
  const knop = byId('lang-btn');
  if (knop) knop.textContent = taal === 'nl' ? 'EN' : 'NL';
}

function vertaalStatisch() {
  if (taal !== 'nl') return;
  const knopen = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  while (walker.nextNode()) knopen.push(walker.currentNode);
  for (const n of knopen) {
    const t = n.nodeValue || '';
    const k = t.trim();
    if (k && Object.prototype.hasOwnProperty.call(NL_STATISCH, k)) n.nodeValue = t.replace(k, NL_STATISCH[k]);
  }
  document.querySelectorAll('[placeholder]').forEach(el => {
    const p = el.getAttribute('placeholder');
    if (NL_PLACEHOLDER[p]) el.setAttribute('placeholder', NL_PLACEHOLDER[p]);
  });
  document.querySelectorAll('[aria-label]').forEach(el => {
    const a = el.getAttribute('aria-label');
    if (NL_ARIA[a]) el.setAttribute('aria-label', NL_ARIA[a]);
  });
  document.documentElement.lang = 'nl';
  document.title = 'SILENT, jouw bos, gehoord';
}

const MODEL = {
  versie: 'BirdNET+ V3.0-preview3.1 (11,560 species)',
  sampleRate: 32000,
  chunkLen: 32000 * 3,   // 3-secondenvensters = 96000 samples, ruwe audio direct in het model
  drempel: 0.35,         // zekerheidsgrens om een soort te tonen
  topN: 5,
  minConf: 0.05          // wat intern wordt meegeteld vóór het filteren
};

/* ---------- Nederlandse soortnamen ----------
   BirdNET levert common names altijd in het Engels ("Great Tit"). Deze tabel
   vertaalt wetenschappelijke namen naar de officiële Nederlandse namen van
   soorten die in BE/NL (vrijwel) allemaal voorkomen. Keys = sci_name uit de
   labels-CSV, kleine letters, elke key is gecontroleerd tegen de échte lijst.
   Soorten die hier niet instaan tonen gewoon de Engelse naam: nooit
   verzonnen vertalingen.                                                          */
const SOORTEN_NL = {
  /* mezen, klimmers, winterkoning, haantjes, spreeuwen */
  'parus major': 'Koolmees', 'cyanistes caeruleus': 'Pimpelmees', 'periparus ater': 'Zwarte mees',
  'poecile palustris': 'Glanskop', 'poecile montanus': 'Matkop', 'lophophanes cristatus': 'Kuifmees',
  'aegithalos caudatus': 'Staartmees', 'remiz pendulinus': 'Buidelmees', 'panurus biarmicus': 'Baardman',
  'sitta europaea': 'Boomklever', 'certhia familiaris': 'Taigaboomkruiper', 'certhia brachydactyla': 'Boomkruiper',
  'troglodytes troglodytes': 'Winterkoning', 'cinclus cinclus': 'Waterspreeuw',
  'regulus regulus': 'Goudhaantje', 'regulus ignicapilla': 'Vuurhaantje', 'prunella modularis': 'Heggemus',
  'sturnus vulgaris': 'Spreeuw', 'pastor roseus': 'Roze spreeuw', 'sturnus unicolor': 'Zwarte spreeuw',
  'oriolus oriolus': 'Wielewaal', 'bombycilla garrulus': 'Pestvogel',
  /* lijsters, roodborsten, vliegenvangers */
  'erithacus rubecula': 'Roodborstje', 'luscinia megarhynchos': 'Nachtegaal', 'luscinia svecica': 'Blauwborst',
  'phoenicurus ochruros': 'Zwarte roodstaart', 'phoenicurus phoenicurus': 'Gekraagde roodstaart',
  'saxicola rubetra': 'Paapje', 'saxicola rubicola': 'Roodborsttapuit', 'oenanthe oenanthe': 'Tapuit',
  'muscicapa striata': 'Grauwe vliegenvanger', 'ficedula hypoleuca': 'Bonte vliegenvanger',
  'ficedula albicollis': 'Withalsvliegenvanger', 'ficedula parva': 'Kleine vliegenvanger',
  'turdus merula': 'Merel', 'turdus philomelos': 'Zanglijster', 'turdus pilaris': 'Kramsvogel',
  'turdus viscivorus': 'Grote lijster', 'turdus iliacus': 'Koperwiek', 'turdus torquatus': 'Beflijster',
  /* zangers */
  'sylvia atricapilla': 'Zwartkop', 'curruca communis': 'Grasmus', 'curruca curruca': 'Braamsluiper',
  'sylvia borin': 'Tuinsluiper', 'curruca nisoria': 'Barmsluiper',
  'phylloscopus collybita': 'Tjiftjaf', 'phylloscopus trochilus': 'Fitis', 'phylloscopus sibilatrix': 'Fluiter',
  'phylloscopus ibericus': 'Iberische tjiftjaf', 'phylloscopus bonelli': 'Bergfluiter', 'phylloscopus inornatus': 'Bladkoning',
  'acrocephalus scirpaceus': 'Kleine karekiet', 'acrocephalus schoenobaenus': 'Rietzanger',
  'acrocephalus arundinaceus': 'Grote karekiet', 'acrocephalus palustris': 'Bosrietzanger',
  'acrocephalus paludicola': 'Waterrietzanger', 'acrocephalus melanopogon': 'Baardzanger',
  'hippolais icterina': 'Spotvogel',
  'locustella naevia': 'Graszanger', 'locustella luscinioides': 'Snor', 'locustella fluviatilis': 'Krekelzanger',
  'cettia cetti': "Cetti's zanger",
  /* klauwieren, gaaiachtigen */
  'lanius collurio': 'Grauwe klauwier', 'lanius excubitor': 'Klapekster', 'lanius minor': 'Zwarte klauwier',
  'lanius senator': 'Roodkopklauwier',
  'garrulus glandarius': 'Gaai', 'pica pica': 'Ekster', 'coloeus monedula': 'Kauw',
  'corvus corone': 'Zwarte kraai', 'corvus cornix': 'Bonte kraai', 'corvus frugilegus': 'Roek', 'corvus corax': 'Raaf',
  /* vinkachtigen, gorzen */
  'fringilla coelebs': 'Vink', 'fringilla montifringilla': 'Keep', 'coccothraustes coccothraustes': 'Appelvink',
  'spinus spinus': 'Sijs', 'chloris chloris': 'Groenling', 'carduelis carduelis': 'Putter',
  'linaria cannabina': 'Kneu', 'acanthis flammea': 'Barmsijs', 'acanthis cabaret': 'Kleine barmsijs',
  'loxia curvirostra': 'Kruisbek', 'loxia pytyopsittacus': 'Grote kruisbek', 'pyrrhula pyrrhula': 'Goudvink',
  'emberiza citrinella': 'Geelgors', 'emberiza schoeniclus': 'Rietgors', 'emberiza hortulana': 'Ortolaan',
  'emberiza calandra': 'Grauwe gors', 'emberiza cirlus': 'Cirlgors', 'emberiza pusilla': 'Dwerggors',
  'emberiza rustica': 'Bontgors', 'plectrophenax nivalis': 'Sneeuwgors', 'calcarius lapponicus': 'IJsgors',
  /* leeuweriken, zwaluwen, kwikstaarten, piepers */
  'alauda arvensis': 'Veldleeuwerik', 'lullula arborea': 'Boomleeuwerik', 'galerida cristata': 'Kuifleeuwerik',
  'hirundo rustica': 'Boerenzwaluw', 'delichon urbicum': 'Huiszwaluw', 'riparia riparia': 'Oeverzwaluw',
  'motacilla alba': 'Witte kwikstaart', 'motacilla cinerea': 'Grote gele kwikstaart', 'motacilla flava': 'Gele kwikstaart',
  'motacilla citreola': 'Citroenkwikstaart',
  'anthus pratensis': 'Graspieper', 'anthus trivialis': 'Boompieper', 'anthus campestris': 'Duinpieper',
  'anthus cervinus': 'Roodkeelpieper', 'anthus petrosus': 'Oeverpieper', 'anthus spinoletta': 'Waterpieper',
  /* duiven, parkieten */
  'columba palumbus': 'Houtduif', 'columba livia': 'Rotsduif', 'columba oenas': 'Holenduif',
  'streptopelia decaocto': 'Turkse tortel', 'streptopelia turtur': 'Zomertortel',
  'psittacula krameri': 'Halsbandparkiet', 'myiopsitta monachus': 'Monniksparkiet',
  /* roofvogels, uilen */
  'buteo buteo': 'Buizerd', 'buteo lagopus': 'Ruigpootbuizerd', 'accipiter nisus': 'Sperwer', 'astur gentilis': 'Havik',
  'pernis apivorus': 'Wespendief', 'milvus milvus': 'Rode wouw', 'milvus migrans': 'Zwarte wouw',
  'haliaeetus albicilla': 'Zeearend', 'circus aeruginosus': 'Bruine kiekendief', 'circus cyaneus': 'Blauwe kiekendief',
  'circus pygargus': 'Grauwe kiekendief', 'circus macrourus': 'Steppekiekendief', 'pandion haliaetus': 'Visarend',
  'circaetus gallicus': 'Slangenarend', 'hieraaetus pennatus': 'Dwergarend', 'gyps fulvus': 'Vale gier', 'aegypius monachus': 'Monniksgier',
  'falco tinnunculus': 'Torenvalk', 'falco peregrinus': 'Slechtvalk', 'falco subbuteo': 'Boomvalk',
  'falco columbarius': 'Smelleken', 'falco vespertinus': 'Roodpootvalk', 'falco rusticolus': 'Giervalk',
  'strix aluco': 'Bosuil', 'strix uralensis': 'Oeraluil', 'strix nebulosa': 'Lappuil',
  'bubo bubo': 'Oehoe', 'bubo scandiacus': 'Sneeuwuil', 'athene noctua': 'Steenuil',
  'asio otus': 'Ransuil', 'asio flammeus': 'Velduil', 'tyto alba': 'Kerkuil',
  'aegolius funereus': 'Ruigpootuil', 'glaucidium passerinum': 'Dwerguil', 'otus scops': 'Dwergooruil', 'surnia ulula': 'Sperweruil',
  /* spechten */
  'dendrocopos major': 'Grote bonte specht', 'dryobates minor': 'Kleine bonte specht',
  'dendrocoptes medius': 'Middelste bonte specht', 'dryocopus martius': 'Zwarte specht',
  'picus viridis': 'Groene specht', 'picus canus': 'Grijze specht', 'jynx torquilla': 'Draaihals',
  /* koekoek, gierzwaluwen, ijsvogelachtigen */
  'cuculus canorus': 'Koekoek', 'clamator glandarius': 'Kuifkoekoek',
  'apus apus': 'Gierzwaluw', 'apus pallidus': 'Vale gierzwaluw', 'tachymarptis melba': 'Alpengierzwaluw',
  'caprimulgus europaeus': 'Nachtzwaluw', 'alcedo atthis': 'IJsvogel', 'merops apiaster': 'Bijeneter',
  'upupa epops': 'Hop', 'coracias garrulus': 'Scharrelaar',
  /* ooievaar, reigers, aalscholver, stormvogels, duikers */
  'ciconia ciconia': 'Ooievaar', 'ciconia nigra': 'Zwarte ooievaar', 'platalea leucorodia': 'Lepelaar',
  'ardea cinerea': 'Blauwe reiger', 'ardea alba': 'Grote zilverreiger', 'ardea purpurea': 'Purperreiger',
  'ardea ibis': 'Koereiger', 'ardeola ralloides': 'Ralreiger', 'egretta garzetta': 'Kleine zilverreiger',
  'botaurus stellaris': 'Roerdomp', 'botaurus minutus': 'Woudaapje', 'nycticorax nycticorax': 'Kwak',
  'phalacrocorax carbo': 'Aalscholver', 'morus bassanus': 'Jan-van-gent',
  'fulmarus glacialis': 'Noordse stormvogel', 'hydrobates pelagicus': 'Stormvogeltje',
  'gavia stellata': 'Roodkeelduiker', 'gavia arctica': 'Parelduiker', 'gavia immer': 'IJsduiker',
  /* meeuwen, sterns, jagers, alken */
  'larus argentatus': 'Zilvermeeuw', 'larus fuscus': 'Kleine mantelmeeuw', 'larus canus': 'Stormmeeuw',
  'larus marinus': 'Grote mantelmeeuw', 'larus michahellis': 'Geelpootmeeuw',
  'larus glaucoides': 'Burgemeester', 'larus hyperboreus': 'Grote burgemeester',
  'chroicocephalus ridibundus': 'Kokmeeuw', 'chroicocephalus genei': 'Dunbekmeeuw',
  'hydrocoloeus minutus': 'Dwergmeeuw', 'ichthyaetus melanocephalus': 'Zwartkopmeeuw', 'rissa tridactyla': 'Drieteenmeeuw',
  'sterna hirundo': 'Visdief', 'sterna paradisaea': 'Noordse stern', 'thalasseus sandvicensis': 'Grote stern',
  'sternula albifrons': 'Dwergstern', 'chlidonias niger': 'Zwarte stern', 'chlidonias leucopterus': 'Witvleugelstern',
  'chlidonias hybrida': 'Witbaardstern', 'hydroprogne caspia': 'Reuzenstern', 'gelochelidon nilotica': 'Lachstern',
  'stercorarius skua': 'Grote jager', 'stercorarius parasiticus': 'Kleine jager',
  'fratercula arctica': 'Papegaaiduiker', 'alca torda': 'Alk', 'uria aalge': 'Zeekoet',
  'cepphus grylle': 'Zwarte zeekoet', 'alle alle': 'Kleine alk',
  /* steltlopers */
  'vanellus vanellus': 'Kievit', 'vanellus spinosus': 'Sporenkievit', 'haematopus ostralegus': 'Scholekster',
  'charadrius dubius': 'Kleine plevier', 'charadrius hiaticula': 'Bontbekplevier', 'anarhynchus alexandrinus': 'Strandplevier',
  'eudromias morinellus': 'Morinelplevier', 'pluvialis apricaria': 'Goudplevier', 'pluvialis squatarola': 'Zilverplevier',
  'numenius arquata': 'Wulp', 'numenius phaeopus': 'Regenwulp', 'limosa limosa': 'Grutto', 'limosa lapponica': 'Rosse grutto',
  'tringa totanus': 'Tureluur', 'tringa nebularia': 'Groenpootruiter', 'tringa erythropus': 'Zwarte ruiter',
  'tringa ochropus': 'Witgat', 'tringa glareola': 'Bosruiter', 'tringa stagnatilis': 'Poelruiter',
  'tringa flavipes': 'Kleine geelpootruiter', 'tringa melanoleuca': 'Grote geelpootruiter',
  'actitis hypoleucos': 'Oeverloper', 'arenaria interpres': 'Steenloper', 'xenus cinereus': 'Terekruiter',
  'calidris canutus': 'Kanoet', 'calidris alpina': 'Bonte strandloper', 'calidris alba': 'Drieteenstrandloper',
  'calidris minuta': 'Kleine strandloper', 'calidris temminckii': 'Temmincks strandloper',
  'calidris ferruginea': 'Krombekstrandloper', 'calidris maritima': 'Paarse strandloper',
  'calidris falcinellus': 'Breedbekstrandloper', 'calidris pugnax': 'Kemphaan',
  'gallinago gallinago': 'Watersnip', 'gallinago media': 'Dubbelsnip', 'scolopax rusticola': 'Houtsnip',
  'recurvirostra avosetta': 'Kluut', 'himantopus himantopus': 'Steltkluut', 'burhinus oedicnemus': 'Griel',
  'phalaropus lobatus': 'Grauwe franjepoot', 'phalaropus fulicarius': 'Rosse franjepoot',
  /* eenden, ganzen, zwanen */
  'anas platyrhynchos': 'Wilde eend', 'anas crecca': 'Wintertaling', 'anas acuta': 'Pijlstaart',
  'spatula querquedula': 'Zomertaling', 'spatula clypeata': 'Slobeend',
  'mareca penelope': 'Smient', 'mareca strepera': 'Krakeend',
  'aythya fuligula': 'Kuifeend', 'aythya ferina': 'Tafeleend', 'aythya marila': 'Topper', 'aythya nyroca': 'Witooieend',
  'somateria mollissima': 'Eider', 'somateria spectabilis': 'Koningseider', 'bucephala clangula': 'Brilduiker',
  'mergellus albellus': 'Nonnetje', 'mergus merganser': 'Grote zaagbek', 'mergus serrator': 'Middelste zaagbek',
  'clangula hyemalis': 'IJseend', 'tadorna tadorna': 'Bergeend', 'tadorna ferruginea': 'Kasarka',
  'alopochen aegyptiaca': 'Nijlgans', 'aix galericulata': 'Mandarijneend',
  'branta canadensis': 'Canadese gans', 'branta hutchinsii': 'Kleine Canadese gans', 'branta leucopsis': 'Brandgans',
  'branta bernicla': 'Rotgans', 'branta ruficollis': 'Roodhalsgans',
  'anser anser': 'Grauwe gans', 'anser fabalis': 'Rietgans', 'anser serrirostris': 'Toendrarietgans',
  'anser brachyrhynchus': 'Kleine rietgans', 'anser albifrons': 'Kolgans', 'anser erythropus': 'Dwerggans',
  'anser indicus': 'Indische gans', 'anser cygnoides': 'Zwaangans',
  'cygnus olor': 'Knobbelzwaan', 'cygnus cygnus': 'Wilde zwaan', 'cygnus columbianus': 'Kleine zwaan',
  /* rallen, kraanvogel, futen, hoenders */
  'gallinula chloropus': 'Waterhoen', 'fulica atra': 'Meerkoet', 'rallus aquaticus': 'Waterral',
  'porzana porzana': 'Porseleinhoen', 'crex crex': 'Kwartelkoning', 'grus grus': 'Kraanvogel',
  'tachybaptus ruficollis': 'Dodaars', 'podiceps cristatus': 'Fuut', 'podiceps grisegena': 'Roodhalsfuut',
  'podiceps nigricollis': 'Geoorde fuut',
  'phasianus colchicus': 'Fazant', 'coturnix coturnix': 'Kwartel', 'perdix perdix': 'Patrijs',
  'lyrurus tetrix': 'Korhoen', 'tetrao urogallus': 'Auerhoen', 'tetrastes bonasia': 'Hazelhoen',
  /* zoogdieren */
  'vulpes vulpes': 'Vos', 'sciurus vulgaris': 'Rode eekhoorn', 'capreolus capreolus': 'Ree',
  'cervus elaphus': 'Edelhert', 'dama dama': 'Damhert', 'muntiacus reevesi': 'Chinese muntjak',
  'sus scrofa': 'Wild zwijn', 'meles meles': 'Das', 'martes martes': 'Boommarter', 'martes foina': 'Steenmarter',
  'neogale vison': 'Amerikaanse nerts', 'lutra lutra': 'Otter', 'castor fiber': 'Bever', 'erinaceus europaeus': 'Egel',
  'glis glis': 'Relmuis', 'muscardinus avellanarius': 'Hazelmuis', 'eliomys quercinus': 'Grote slaapmuis',
  'crocidura russula': 'Wittandspitsmuis', 'sorex araneus': 'Bosspitsmuis', 'rattus norvegicus': 'Bruine rat',
  'eptesicus serotinus': 'Laatvlieger', 'myotis dasycneme': 'Meervleermuis', 'myotis nattereri': 'Franjestaart',
  'vespertilio murinus': 'Tweekleurige vleermuis',
  'halichoerus grypus': 'Grijze zeehond', 'phoca vitulina': 'Gewone zeehond',
  'phocoena phocoena': 'Bruinvis', 'tursiops truncatus': 'Tuimelaar',
  /* amfibieën */
  'rana temporaria': 'Heikikker', 'rana dalmatina': 'Springkikker', 'pelophylax lessonae': 'Poelkikker',
  'pelophylax esculentus': 'Groene kikker', 'bufo bufo': 'Gewone pad', 'bufo spinosus': 'Gewone pad',
  'epidalea calamita': 'Rugstreeppad', 'bufotes viridis': 'Groene pad', 'hyla arborea': 'Boomkikker',
  'pelobates fuscus': 'Knoflookpad',
  /* zanginsecten (hun geluid hoort ook bij gezond bos) */
  'tettigonia viridissima': 'Grote groene sabelsprinkhaan', 'cicada orni': 'Zangcicade', 'chorthippus biguttulus': 'Kniksprinkhaan'
};

/* NL-naam als de taal Nederlands is én de vertaling bestaat, anders Engelse naam */
function weergaveNaam(d) {
  if (taal === 'nl' && d && d.sci && SOORTEN_NL[d.sci.toLowerCase()]) return SOORTEN_NL[d.sci.toLowerCase()];
  return (d && d.naam) || '';
}

/* ---------- kleine helpers ---------- */
let toastTimer = null;
function showToast(msg) {
  byId('toast-msg').textContent = msg || 'SILENT.';
  const t = byId('toast');
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

function fmtSecs(ms) {
  const s = Math.floor(ms / 1000);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

/* ---------- audio-wiskunde (standaard DSP) ---------- */
function linearResample(input, srcRate, dstRate) {
  if (!srcRate || srcRate === dstRate) return input;
  const ratio = srcRate / dstRate;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = idx < input.length ? input[idx] : 0;
    const s1 = (idx + 1 < input.length) ? input[idx + 1] : s0;
    out[i] = s0 + (s1 - s0) * frac;
  }
  return out;
}

function chunkStarts(len, chunkLen) {
  const starts = [];
  for (let s = 0; s < len; s += chunkLen) {
    starts.push(s);
    if (s + chunkLen >= len) break;
  }
  return starts;
}

/* ---------- BirdNET-soortenlijst ---------- */
function parseLabels(tekst) {
  const regels = tekst.replace(/^\uFEFF/, '').trim().split(/\r?\n/);
  const kop = regels[0].split(';').map(h => h.trim().toLowerCase());
  const iSci = kop.indexOf('sci_name');
  const iCom = kop.indexOf('com_name');
  const iOrd = kop.indexOf('order');
  if (iSci === -1) throw new Error(T('soortenlijst heeft geen sci_name-kolom', 'species list has no sci_name column'));
  const sci = [], com = [], orders = [];
  for (let i = 1; i < regels.length; i++) {
    if (!regels[i]) continue;
    const kol = regels[i].split(';');
    const s = (kol[iSci] || '').trim();
    const c = iCom === -1 ? '' : (kol[iCom] || '').trim();
    const o = iOrd === -1 ? '' : (kol[iOrd] || '').trim();
    if (s || c) { sci.push(s); com.push(c); orders.push(o); }
  }
  if (!sci.length) throw new Error(T('soortenlijst is leeg', 'species list is empty'));
  return { sci, com, orders };
}

/* ---------- akoestisch profiel (QC-metrics, volgens het SILENCE-plan) ----------
   Echte, eerlijke DSP-metingen op het fragment zelf:
   - clipping-fractie (plan hfst. 4: flag bij >1% samples |x| >= 0,999)
   - ruisvloer en akoestische activiteit (frame-RMS in dB)
   - windproxy (plan hfst. 5.8: lage-frequentie-energie omhoog = wind)
   - aandeel 'natuurgeluid' (vereenvoudigde NDSI: energie boven/onder 2 kHz,
     vogelzang leeft vooral >2 kHz, verkeer/machines vooral <2 kHz)             */
function audioMetrics(x, sr) {
  const n = x.length;
  const HOP = Math.max(1, Math.round(sr * 0.064)); // 64 ms frames
  const clipGrens = 0.999;
  let clipCount = 0, eTot = 0, eLaag = 0, eHoog = 0, eSub = 0;

  // one-pole coëfficiënten: LP = exp(-2π fc/fs); HP = signaal − LP
  const c2k = Math.exp(-2 * Math.PI * 2000 / sr);
  const c200 = Math.exp(-2 * Math.PI * 200 / sr);
  let lp2k = 0, lp2k2 = 0, lp200 = 0, lp200a = 0;

  for (let i = 0; i < n; i++) {
    const s = x[i];
    if (s >= clipGrens || s <= -clipGrens) clipCount++;
    lp2k = lp2k + (1 - c2k) * (s - lp2k);
    lp2k2 = lp2k2 + (1 - c2k) * (lp2k - lp2k2);   // 12 dB/oct
    lp200 = lp200 + (1 - c200) * (s - lp200);
    lp200a = lp200a + (1 - c200) * (lp200 - lp200a); // 12 dB/oct
    const laag = lp2k2, hoog = s - lp2k2, sub = lp200a;
    eTot += s * s;
    eLaag += laag * laag;
    eHoog += hoog * hoog;
    eSub += sub * sub;
  }

  // frame-RMS in dB voor ruisvloer/activiteit
  const frames = Math.max(1, Math.floor(n / HOP));
  const dbs = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let som = 0, cnt = 0;
    const st = f * HOP, en = Math.min(n, st + HOP);
    for (let i = st; i < en; i++) { som += x[i] * x[i]; cnt++; }
    const rms = Math.sqrt(som / Math.max(1, cnt));
    dbs[f] = rms > 0 ? Math.max(-90, 20 * Math.log10(rms)) : -90;
  }
  const gesorteerd = Float32Array.from(dbs).sort();
  const pct = p => gesorteerd[Math.min(gesorteerd.length - 1, Math.max(0, Math.round(p * (gesorteerd.length - 1))))];
  const ruisvloerDb = pct(0.10);
  const mediaanDb = pct(0.50);
  let actief = 0;
  for (let f = 0; f < frames; f++) if (dbs[f] > ruisvloerDb + 6) actief++;

  const natureSharePct = eTot > 1e-12 ? Math.round((eHoog / (eHoog + eLaag)) * 100) : null;
  // wind: aandeel sub-bass (<200 Hz) binnen de laagband (<2 kHz), verkeers-/windgebrul leeft daar
  const windSharePct = eLaag > 1e-12 ? Math.round((eSub / eLaag) * 100) : null;

  return {
    rmsDb: Math.round(mediaanDb),
    noiseFloorDb: Math.round(ruisvloerDb),
    activityPct: Math.round((actief / frames) * 100),
    clippingPct: Math.round((clipCount / Math.max(1, n)) * 10000) / 100,
    natureSharePct,
    windSharePct,
    windLike: windSharePct !== null && windSharePct >= 50 && mediaanDb > -40
  };
}

/* ---------- advies-engine: eerlijke tips uit wat dit fragment écht meet ----------
   Geen verzonnen gezondheidsscore: elke tip is een heuristische regel die
   vertrekt vanuit een echt signaal (meetkwaliteit, ruis, rijkdom, indicator-
   orden uit de soortenlijst). Formulering: waarschijnlijke oorzaak + actie. */
function buildTips(res) {
  const tips = [];
  const m = res.metrics || {};
  const n = res.aantalSoorten;
  const orden = res.orders || [];
  const heeft = o => orden.indexOf(o) !== -1;

  /* meetkwaliteit eerst, die bepaalt hoeveel het fragment waard is */
  if (res.duurSec < 30) {
    tips.push({ icon: '⏱️', kind: 'measure',
      title: T('Langere opnames geven betere resultaten', 'Longer recordings give better results'),
      body: T('Een kort fragment vangt maar een plak van wat er leeft. Neem 1–3 minuten op, ideaal rond zonsopgang als vogels het meest zingen, voor een veel voller beeld.', 'A short clip only captures a slice of what is out there. Record 1–3 minutes, ideally around dawn when birds sing most, for a much fuller picture.') });
  }
  if (m.clippingPct > 1) {
    tips.push({ icon: '📢', kind: 'measure',
      title: T('De opname knijpt af (clipping)', 'Recording is clipping'),
      body: T(m.clippingPct + '% van de audio piekt op maximaal volume. Neem van verder op of zet het opnameniveau lager, afgeknepen audio verbergt precies de zachte geluiden waar het model naar zoekt.', m.clippingPct + '% of the audio peaks at maximum volume. Record from further away or lower the input level, clipped audio hides exactly the softer sounds the model looks for.') });
  } else if (m.rmsDb !== null && m.rmsDb !== undefined && m.rmsDb < -45) {
    tips.push({ icon: '🔉', kind: 'measure',
      title: T('De opname is erg stil', 'Recording is very quiet'),
      body: T('De audio komt nauwelijks boven de ruisvloer uit. Ga dichter naar het geluid toe of zet de microfoonversterking hoger, zodat zachte roepen herkenbaar worden.', 'The audio barely rises above the noise floor. Get closer to the sound source or raise the microphone gain, so faint calls become recognisable.') });
  }
  if (m.noiseFloorDb !== null && m.noiseFloorDb !== undefined && m.noiseFloorDb > -35) {
    tips.push({ icon: '🔊', kind: 'measure',
      title: T('Constante achtergrondruis gedetecteerd', 'Constant background noise detected'),
      body: T('Ook in de stilste momenten blijft de opname luid. Constante ruis maskeert zachtere soorten. Kies een rustiger plekje of moment, en als de bron permanent is (weg, machines), helpt een dichte struik- of boombuffer daarheen echt.', 'Even in the quietest moments the recording stays loud. Constant noise masks softer species. Pick a quieter spot or hour, and if the source is permanent (road, machinery), a dense shrub or tree buffer towards it genuinely helps.') });
  }
  if (m.windLike) {
    tips.push({ icon: '🍃', kind: 'measure',
      title: T('Aanwijzingen voor wind in de opname', 'Signs of wind in the recording'),
      body: T('Het meeste akoestische vermogen zit in de laagste frequenties, een typisch windpatroon. Wind verbergt vogelroepen. Scherm de microfoon af, neem onder het bladerdak op, of kies een kalmer moment.', 'Most acoustic energy sits in the lowest frequencies, a typical wind signature. Wind hides bird calls. Shield the microphone, record below the canopy, or pick a calmer moment.') });
  }
  if (m.natureSharePct !== null && m.natureSharePct !== undefined && m.natureSharePct < 35 && !m.windLike) {
    tips.push({ icon: '🚗', kind: 'signal',
      title: T('Menselijke geluiden domineren dit fragment', 'Human sounds dominate this clip'),
      body: T(Math.round(100 - m.natureSharePct) + '% van het akoestische vermogen zit onder 2 kHz, het bereik waar verkeer en machines leven. Vogels zingen erboven, maar moeten eroverheen roepen. Groene buffers tussen jouw plek en de bron verlichten die last.', Math.round(100 - m.natureSharePct) + '% of the acoustic energy sits below 2 kHz, the range where traffic and machines live. Birds sing above it, but they must shout over it. Green buffers between your patch and the source lower that burden.') });
  }

  /* rijkdom, geen verdict, wel richting */
  if (n === 0) {
    tips.push({ icon: '🤔', kind: 'signal',
      title: T('Geen soorten boven de grens, nog geen conclusies', 'No species above the threshold, no conclusions yet'),
      body: T('Dit is geen oordeel over jouw bos: één fragment mist verre of stille vogels. Neem op rond zonsopgang, 2–3 minuten, vanaf een rustig plekje. Als meerdere goed getimede opnames leeg blijven, wordt dat een echt signaal om in te duiken.', 'This is not a verdict on your forest: one clip misses distant or quiet birds. Record around dawn, for 2–3 minutes, from a quiet spot. If several well-timed recordings stay empty, that becomes a real signal worth investigating.') });
  } else if (n <= 2) {
    tips.push({ icon: '🌱', kind: 'habitat',
      title: T('Een klein koor, de basics doen het meeste', 'A small chorus, the basics matter most'),
      body: T(n + ' soorten gedetecteerd. Om er meer uit te nodigen: plant een inheemse struiklaag (voedsel + dekking), zet een waterpunt neer, laat randen ongemaaid, en leg één of twee dode-hout-stammen neer. Klein, goedkoop, grote impact.', n + ' species detected. To invite more: plant a native shrub layer (food + cover), put out a water point, leave unmowed edges, and add a dead-wood log or two. Small, cheap, high impact.') });
  } else if (n <= 6) {
    tips.push({ icon: '🌿', kind: 'habitat',
      title: T('Een gezond koor, bouw erop verder', 'A healthy chorus, build on it'),
      body: T(n + ' soorten in dit fragment. Versterk het door verticale lagen te variëren (bodem, kruiden, struiken, bomen), je plek te verbinden met nabij groen, en water beschikbaar te houden. Meer lagen, meer nissen, meer soorten.', n + ' species in this clip. Strengthen it by varying the vertical layers (ground, herbs, shrubs, trees), connecting your patch with neighbouring green, and keeping water available. More layers, more niches, more species.') });
  } else {
    tips.push({ icon: '🌳', kind: 'habitat',
      title: T('Een rijk koor, bescherm wat werkt', 'A rich chorus, protect what works'),
      body: T(n + ' soorten in één fragment is een sterk signaal. Houd dood hout staan, houd doorgangen verbonden, vermijd pesticiden, en houd verstoring laag in het broedseizoen. Vasthoudendheid maakt dat ze blijven terugkomen.', n + ' species in one clip is a strong signal. Keep dead wood standing, keep corridors connected, avoid pesticides, and keep disturbance low in breeding season. Consistency is what keeps them coming back.') });
  }

  /* indicatorgroepen, gebaseerd op de dieren-orden die écht gedetecteerd zijn */
  if (heeft('Piciformes')) {
    tips.push({ icon: '🪵', kind: 'habitat',
      title: T('Spechtenverwant gedetecteerd, dood hout werkt', 'Woodpecker relative detected, dead wood works'),
      body: T('Spechten hebben oude of dode bomen vol insecten nodig. Dat is een compliment voor jouw plek: houd dode stammen en takken waar het veilig kan.', 'Woodpeckers need old or dead trees full of insects. That is a compliment for your patch: keep dead trunks and branches wherever it is safe to do so.') });
  }
  if (heeft('Strigiformes')) {
    tips.push({ icon: '🦉', kind: 'habitat',
      title: T('Uil gedetecteerd, volwassen leefgebied nabij', 'Owl detected, mature habitat nearby'),
      body: T('Uilen wijzen op een volwassen, gelaagde omgeving met kleine prooidieren. Behoud oude bomen met holten en gebruik geen rattengif, uilen eten alles wat je vergiftigt.', 'Owls point to a mature, layered environment with small prey. Preserve old trees with cavities, and keep rodenticides out, owls eat whatever you poison.') });
  }
  if (heeft('Accipitriformes') || heeft('Falconiformes')) {
    tips.push({ icon: '🦅', kind: 'habitat',
      title: T('Roofvogel gedetecteerd, de voedselketen is intact', 'Bird of prey detected, the food chain is intact'),
      body: T('Roofvogels blijven alleen waar prooi genoeg is. Vermijd pesticiden en rattengif: die reizen via de voedselketen recht naar jagers als deze.', 'Predators only stay where prey is plentiful. Avoid pesticides and rat poison: they travel up the food chain straight to hunters like this one.') });
  }
  if (heeft('Anura') || heeft('Caudata')) {
    tips.push({ icon: '🐸', kind: 'habitat',
      title: T('Amfibie gedetecteerd, water is dichtbij', 'Amphibian detected, water is close'),
      body: T('Kikkers en salamanders hebben schoon, visvrij water met natuurlijke oevers nodig. Een kleine vijver, zelfs een ton, vermenigvuldigt hun leefgebied, en amfibieën zijn gevoelige waterkwaliteit-indicatoren.', 'Frogs and toads need clean, fish-free water with natural banks. A small pond, even a tub, multiplies their habitat, and amphibians are sensitive water-quality indicators.') });
  }
  if (heeft('Orthoptera')) {
    tips.push({ icon: '🦗', kind: 'habitat',
      title: T('Sprinkhaan gedetecteerd, ruige randen loonen', 'Grasshopper detected, rough edges pay off'),
      body: T('Krekels en sprinkhanen gedijen in ongemaaide, zonnige randen. Ze zijn voedsel voor tientallen vogelsoorten: laat stroken ruig gras langs paden en grenzen staan.', 'Crickets and grasshoppers thrive in unmowed, sunny field edges. They are food for dozens of bird species: leave strips of rough grass along paths and borders.') });
  }

  return tips.slice(0, 7);
}

/* ---------- grote lokale bestanden laden (met echte voortgang) ----------
   Base64-.js-bronnen, zodat dit werkt óók als je index.html gewoon
   opent vanaf je schijf (file://): klassieke script-tags mogen daar wel.
   Op https (online) gebruiken we fetch mét echte download-percentage.   */
function b64UitTekst(tekst) {
  const a = tekst.indexOf('"');
  const b = tekst.lastIndexOf('"');
  if (a === -1 || b <= a) throw new Error(T('kapot asset-bestand: ', 'corrupt asset file: ') + tekst.slice(0, 60));
  return tekst.slice(a + 1, b);
}

function b64NaarBytes(b64) {
  const bin = atob(b64);
  const n = bin.length;
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function laadScript(src) {
  return new Promise((resolve, reject) => {
    const bestaand = document.querySelector('script[data-silent-src="' + src + '"]');
    if (bestaand) { resolve(); return; }
    const s = document.createElement('script');
    s.src = src;
    s.dataset.silentSrc = src;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(src + T(' niet gevonden, dit bestand hoort naast index.html', ' not found, this file belongs next to index.html')));
    document.head.appendChild(s);
  });
}

async function laadAsset(src, globalNaam, onFraction) {
  // 1) fetch (https/http): streaming + echte voortgang
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error('HTTP ' + res.status + T(' bij ', ' at ') + src);
    const totaal = +(res.headers.get('content-length') || 0);
    let bytes;
    if (res.body && totaal) {
      const lezer = res.body.getReader();
      const delen = [];
      let ontvangen = 0;
      for (;;) {
        const stap = await lezer.read();
        if (stap.done) break;
        delen.push(stap.value);
        ontvangen += stap.value.length;
        if (onFraction) onFraction(Math.min(1, ontvangen / totaal));
      }
      bytes = new Uint8Array(ontvangen);
      let off = 0;
      for (const d of delen) { bytes.set(d, off); off += d.length; }
    } else {
      bytes = new Uint8Array(await res.arrayBuffer());
      if (onFraction) onFraction(1);
    }
    return b64NaarBytes(b64UitTekst(new TextDecoder('utf-8').decode(bytes)));
  } catch (e) {
    // 2) file:// of fetch zonder streaming: klassieke script-tag
  }
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => {
      const b64 = self[globalNaam];
      if (!b64) { reject(new Error(src + T(' is niet bruikbaar', ' is not usable'))); return; }
      resolve(b64NaarBytes(b64));
    };
    s.onerror = () => reject(new Error(src + T(' niet gevonden, dit bestand hoort naast index.html', ' not found, this file belongs next to index.html')));
    document.head.appendChild(s);
  });
}

/* ---------- model laden (lazy: pas bij de eerste meting) ---------- */
let ortSession = null, ortLib = null, labels = null, modelPromise = null;

function setModelChip(state) {
  const chip = byId('model-chip');
  if (!chip) return;
  const map = {
    idle:  [T('🧠 BirdNET: laadt bij de eerste meting', '🧠 BirdNET: loads on first measurement'), 'idle'],
    laden: [T('🧠 BirdNET: laden…', '🧠 BirdNET: loading…'), 'bezig'],
    klaar: [T('🧠 BirdNET: klaar', '🧠 BirdNET: ready'), 'ok'],
    fout:  [T('🧠 BirdNET: niet beschikbaar', '🧠 BirdNET: unavailable'), 'err']
  };
  const [txt, cls] = map[state] || map.idle;
  chip.textContent = txt;
  chip.className = 'chip model-chip ' + cls;
}

async function ensureModel(meld) {
  if (ortSession && labels) return ortSession;
  if (!modelPromise) {
    setModelChip('laden');
    modelPromise = (async () => {
      meld(T('🎧 analyse-engine laden…', '🎧 loading analysis engine…'));
      await laadScript('ort/ort.wasm.min.js');
      ortLib = self.ort;
      if (!ortLib) throw new Error(T('kon onnxruntime niet laden', 'could not load onnxruntime'));
      ortLib.env.wasm.wasmBinary = await laadAsset('ort/ort-wasm-simd-threaded.wasm.js', '__SILENT_ORT_WASM_B64', null);
      // onnxruntime importeert zijn wasm-glue als ES-module. Dat mag niet van een
      // file://-pagina, dus geven we de glue daar als Blob-URL mee; op https werkt
      // de gewone import van ort/ort-wasm-simd-threaded.mjs gewoon.
      if (self.location && self.location.protocol === 'file:') {
        const glueBytes = await laadAsset('ort/ort-wasm-simd-threaded.mjs.js', '__SILENT_ORT_GLUE_B64', null);
        const glueUrl = URL.createObjectURL(new Blob([new TextDecoder('utf-8').decode(glueBytes)], { type: 'text/javascript' }));
        ortLib.env.wasm.wasmPaths = { mjs: glueUrl };
      }
      ortLib.env.wasm.numThreads = 1;
      ortLib.env.wasm.proxy = false;

      meld(T('📋 soortenlijst laden…', '📋 loading species list…'));
      const labelBytes = await laadAsset('model/BirdNET_V3_Labels.csv.js', '__SILENT_LABELS_B64', null);
      labels = parseLabels(new TextDecoder('utf-8').decode(labelBytes));

      meld(T('🧠 model laden… (~95 MB, één keer)', '🧠 loading model… (~95 MB, one-time)'));
      const modelBytes = await laadAsset('model/BirdNET_V3.onnx.js', '__SILENT_MODEL_B64',
        f => meld(f === null || f === undefined ? T('🧠 model laden…', '🧠 loading model…') : T('🧠 model laden… ', '🧠 loading model… ') + Math.round(f * 100) + '%'));

      meld(T('🧠 model starten…', '🧠 starting model…'));
      ortSession = await ortLib.InferenceSession.create(modelBytes, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all'
      });
      setModelChip('klaar');
      return ortSession;
    })();
    modelPromise.catch(() => { modelPromise = null; setModelChip('fout'); });
  }
  return modelPromise;
}

/* ---------- audio → mono Float32 @ 32 kHz ---------- */
async function blobNaarMono32k(blob) {
  const ab = await blob.arrayBuffer();
  let buf = null;
  try {
    const ctx = new OfflineAudioContext(1, 1, MODEL.sampleRate);
    buf = await ctx.decodeAudioData(ab.slice(0));
  } catch (e1) {
    try {
      const AC = self.AudioContext || self.webkitAudioContext;
      if (!AC) throw new Error('no AudioContext');
      const ctx = new AC();
      try { buf = await ctx.decodeAudioData(ab.slice(0)); }
      finally { if (ctx.close) ctx.close(); }
    } catch (e2) { buf = null; }
  }
  if (!buf) throw new Error(T('dit bestand kon niet als audio gelezen worden (probeer WAV of MP3)', 'this file could not be read as audio (try WAV or MP3)'));
  const n = buf.length;
  const mono = new Float32Array(n);
  const k = buf.numberOfChannels;
  for (let c = 0; c < k; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < n; i++) mono[i] += d[i] / k;
  }
  const klaar = (Math.abs(buf.sampleRate - MODEL.sampleRate) < 1)
    ? mono
    : linearResample(mono, buf.sampleRate, MODEL.sampleRate);
  // geen normalisatie: BirdNET verwacht de ruwe waveform (gevalideerd tegen
  // de officiële referentieresultaten van het model)
  return klaar;
}

function kiesSoortenTensor(outputs, aantalLabels) {
  const lijst = Object.values(outputs);
  const match = lijst.find(t => t.dims && t.dims.length >= 2 && t.dims[t.dims.length - 1] === aantalLabels);
  return match || lijst[0];
}

/* ---------- de echte analyse ---------- */
async function analyseerAudio(blob, onVoortgang) {
  const meld = txt => { if (onVoortgang) onVoortgang(txt); };
  meld(T('🎧 model klaarmaken…', '🎧 preparing model…'));
  const session = await ensureModel(meld);

  meld(T('🔊 audio decoderen…', '🔊 decoding audio…'));
  const mono = await blobNaarMono32k(blob);
  const duurSec = mono.length / MODEL.sampleRate;
  if (duurSec < 0.9) {
    throw new Error(T('de opname is te kort (' + duurSec.toFixed(1) + 's), neem minstens ~1 seconde geluid op', 'the recording is too short (' + duurSec.toFixed(1) + 's), capture at least ~1 second of sound'));
  }

  meld(T('📡 akoestisch profiel opstellen…', '📡 building acoustic profile…'));
  const metrics = audioMetrics(mono, MODEL.sampleRate);

  const starts = chunkStarts(mono.length, MODEL.chunkLen);
  const maxConf = new Map();
  const BATCH = 4;

  for (let b = 0; b < starts.length; b += BATCH) {
    const cnt = Math.min(BATCH, starts.length - b);
    const input = new Float32Array(cnt * MODEL.chunkLen);
    for (let j = 0; j < cnt; j++) {
      const st = starts[b + j];
      const avail = Math.min(MODEL.chunkLen, mono.length - st);
      if (avail > 0) input.set(mono.subarray(st, st + avail), j * MODEL.chunkLen);
    }
    const feeds = { [session.inputNames[0]]: new ortLib.Tensor('float32', input, [cnt, MODEL.chunkLen]) };
    const out = await session.run(feeds);
    const t = kiesSoortenTensor(out, labels.sci.length);
    const data = t.data;
    const dim = t.dims[t.dims.length - 1];
    for (let j = 0; j < cnt; j++) {
      const off = j * dim;
      for (let c = 0; c < labels.sci.length; c++) {
        const p = data[off + c];
        if (p >= MODEL.minConf) {
          const sleutel = labels.sci[c];
          const cur = maxConf.get(sleutel);
          if (!cur || p > cur.p) maxConf.set(sleutel, { p, com: labels.com[c], ord: labels.orders[c] || '', chunk: b + j });
        }
      }
    }
    meld(T('🧠 analyseren, segment ', '🧠 analysing, segment ') + Math.min(b + cnt, starts.length) + '/' + starts.length + '…');
    await new Promise(r => setTimeout(r, 0)); // let the UI breathe between batches
  }

  const alle = [];
  for (const [sci, v] of maxConf) {
    if (v.p >= MODEL.drempel) alle.push({ naam: v.com || sci, sci, order: v.ord || '', zekerheid: Math.round(v.p * 1000) / 1000, chunk: v.chunk });
  }
  alle.sort((a, b) => b.zekerheid - a.zekerheid);

  const orders = [];
  for (const d of alle) if (d.order && orders.indexOf(d.order) === -1) orders.push(d.order);

  const result = {
    modelVersie: MODEL.versie,
    drempel: MODEL.drempel,
    duurSec: Math.round(duurSec * 10) / 10,
    segments: starts.length,
    aantalSoorten: alle.length,
    detecties: alle.slice(0, MODEL.topN),
    metrics,
    orders
  };
  result.advice = buildTips(result);
  result.taal = taal; // taal van dit advies, zodat bij een taalwissel herbouwd kan worden
  /* audio-referentie voor de ▶-knoppen (welk 3 s-fragment hoort bij welke soort).
     Bewust NIET enumerable: slaOp() stringifies history, en de ruwe audio hoort
     nooit in localStorage of ergens op een server. analyseAsync haalt hem direct
     op in het geheugen (audioCache) en verwijdert hem van het resultaat.        */
  Object.defineProperty(result, '__mono32', { value: mono, enumerable: false, configurable: true });
  return result;
}

/* ---------- 🔊 fragment van een detectie beluisteren ----------
   ▶ speelt het 3 s-venster af waar BirdNET die soort hoorde, zo kun je zelf
   horen of een match klopt. De audio blijft lokaal op het toestel: in het
   geheugen (nieuwste meting) én in IndexedDB (werkt ook ná een herladen).
   Nooit verstuurd, nooit in localStorage. */
const audioCache = new Map(); // hist-id → Float32Array @32 kHz mono
let playCtx = null, playSrc = null;

/* IndexedDB-cache voor de ruwe audio van metingen (key = meting-id).
   Alles graceful: geen IndexedDB (privé-modus, quota) → ▶ valt terug op de
   sessie-cache, de rest van de app werkt gewoon door. */
const IDB_NAAM = 'silent-audio-v1', IDB_STORE = 'audio', IDB_MAX = 30 * 1024 * 1024;
let idbDb = null;
const idbHeeft = new Set(); // ids waarvan we weten dat er audio bewaard is

function idbOpen() {
  if (idbDb) return Promise.resolve(idbDb);
  if (!self.indexedDB) return Promise.reject(new Error('geen indexedDB'));
  return new Promise((res, rej) => {
    const req = self.indexedDB.open(IDB_NAAM, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE); };
    req.onsuccess = () => { idbDb = req.result; res(idbDb); };
    req.onerror = () => rej(req.error || new Error('indexedDB open mislukt'));
  });
}
function idbTx(mode) {
  return idbOpen().then(db => db.transaction(IDB_STORE, mode).objectStore(IDB_STORE));
}
function idbZet(id, blob) {
  if (!blob || blob.size > IDB_MAX) return Promise.resolve();
  idbHeeft.add(id);
  return idbTx('readwrite').then(st => new Promise((res, rej) => {
    const req = st.put(blob, id);
    req.onsuccess = () => res();
    req.onerror = () => rej(req.error);
  })).catch(() => { idbHeeft.delete(id); });
}
function idbKrijg(id) {
  if (!idbHeeft.has(id)) return Promise.resolve(null);
  return idbTx('readonly').then(st => new Promise((res, rej) => {
    const req = st.get(id);
    req.onsuccess = () => res(req.result || null);
    req.onerror = () => rej(req.error);
  })).catch(() => null);
}
function idbWis(id) {
  idbHeeft.delete(id);
  return idbTx('readwrite').then(st => new Promise((res, rej) => {
    const req = st.delete(id);
    req.onsuccess = () => res();
    req.onerror = () => rej(req.error);
  })).catch(() => {});
}
function idbWisAlles() {
  idbHeeft.clear();
  return idbTx('readwrite').then(st => new Promise((res, rej) => {
    const req = st.clear();
    req.onsuccess = () => res();
    req.onerror = () => rej(req.error);
  })).catch(() => {});
}
function idbSleutels() {
  return idbTx('readonly').then(st => new Promise((res, rej) => {
    const req = st.getAllKeys();
    req.onsuccess = () => { idbHeeft.clear(); for (const k of (req.result || [])) idbHeeft.add(k); res(); };
    req.onerror = () => rej(req.error);
  })).catch(() => {});
}

function stopDetAudio() {
  if (playSrc) { try { playSrc.stop(); } catch (e) { /* was al gestopt */ } playSrc = null; }
}

async function speelDet(histId, chunk, btn) {
  if (btn && btn.textContent === '…') return; // decode loopt al voor deze knop
  let mono = audioCache.get(histId);
  if (!mono) {
    if (btn) btn.textContent = '…';
    try {
      const blob = await idbKrijg(histId);
      if (!blob) throw new Error('geen audio bewaard');
      mono = await blobNaarMono32k(blob);
      audioCache.set(histId, mono);
      while (audioCache.size > 4) audioCache.delete(audioCache.keys().next().value);
    } catch (e) {
      if (btn && btn.isConnected) btn.textContent = '▶';
      showToast(T('Van deze meting is de audio niet (meer) bewaard.', 'The audio of this measurement was not (or no longer) stored.'));
      return;
    }
  }
  const AC = self.AudioContext || self.webkitAudioContext;
  if (!AC) {
    if (btn && btn.isConnected) btn.textContent = '▶';
    showToast(T('Audio afspelen wordt hier niet ondersteund.', 'Audio playback is not supported here.'));
    return;
  }
  try {
    if (!playCtx) playCtx = new AC();
    if (playCtx.resume) playCtx.resume();
    stopDetAudio();
    const startSample = chunk * MODEL.chunkLen;
    const lengte = Math.min(MODEL.chunkLen, mono.length - startSample);
    if (lengte <= 0) { if (btn && btn.isConnected) btn.textContent = '▶'; return; }
    const buf = playCtx.createBuffer(1, lengte, MODEL.sampleRate);
    buf.getChannelData(0).set(mono.subarray(startSample, startSample + lengte));
    const src = playCtx.createBufferSource();
    src.buffer = buf;
    src.connect(playCtx.destination);
    src.onended = () => { if (playSrc === src) playSrc = null; if (btn && btn.isConnected) btn.textContent = '▶'; };
    src.start();
    playSrc = src;
    if (btn) btn.textContent = '⏹';
  } catch (e) {
    if (btn && btn.isConnected) btn.textContent = '▶';
    showToast(T('Afspelen mislukt: ', 'Playback failed: ') + ((e && e.message) ? e.message : T('onbekende fout', 'unknown error')));
  }
}

/* ---------- echt opnemen met de microfoon ---------- */
let mediaStream = null, recorder = null, recChunks = [], recStart = 0, recTick = null, recBlobUrl = null, recDurTxt = '00:00', laatsteOpnameBlob = null;

function setRecStatus(txt, isErr) {
  const st = byId('rec-status');
  st.textContent = txt;
  st.classList.toggle('err', !!isErr);
}

async function toggleRec() {
  if (recorder && recorder.state === 'recording') { stopRec(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
    setRecStatus(T('Opnemen wordt hier niet ondersteund, lever een bestand in.', 'Recording is not supported here, submit a file instead.'), true);
    return;
  }
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch (e) {
    setRecStatus(T('Geen toegang tot de microfoon, controleer de permissies, of lever een bestand in.', 'No microphone access, check permissions, or submit a file instead.'), true);
    return;
  }
  recChunks = [];
  recorder = new MediaRecorder(mediaStream);
  recorder.ondataavailable = e => { if (e.data && e.data.size) recChunks.push(e.data); };
  recorder.onstop = onRecStopped;
  recorder.start();
  recStart = Date.now();
  byId('rec-timer').textContent = '00:00';
  byId('rec-live').hidden = false;
  byId('rec-btn').classList.add('recording');
  setRecStatus(T('Opnemen, klik om te stoppen', 'Recording, click to stop'));
  recTick = setInterval(() => {
    byId('rec-timer').textContent = fmtSecs(Date.now() - recStart);
  }, 500);
}

function stopRec() {
  if (recTick) { clearInterval(recTick); recTick = null; }
  recDurTxt = fmtSecs(Date.now() - recStart);
  if (recorder && recorder.state !== 'inactive') recorder.stop();
}

function onRecStopped() {
  if (mediaStream) mediaStream.getTracks().forEach(t => t.stop());
  byId('rec-live').hidden = true;
  byId('rec-btn').classList.remove('recording');
  setRecStatus(T('Klik om op te nemen', 'Click to record'));
  byId('rec-timer').textContent = '00:00';
  if (recBlobUrl) URL.revokeObjectURL(recBlobUrl);
  const blob = new Blob(recChunks, { type: (recorder && recorder.mimeType) || 'audio/webm' });
  laatsteOpnameBlob = blob;
  recBlobUrl = URL.createObjectURL(blob);
  byId('rec-playback').innerHTML = `
    <div class="pb-card">
      <h3>${T('🎙️ Opname klaar · ', '🎙️ Recording ready · ')}${recDurTxt}</h3>
      <audio controls src="${recBlobUrl}"></audio>
      <div class="pb-actions">
        <button class="btn primary" id="pb-submit">${T('Inleveren als meting', 'Submit as measurement')}</button>
        <button class="btn" id="pb-retry">${T('Opnieuw opnemen', 'Record again')}</button>
      </div>
    </div>`;
  byId('pb-submit').addEventListener('click', () => {
    submitMeting(laatsteOpnameBlob, T('🎙️ Eigen opname · ', '🎙️ Own recording · ') + recDurTxt, 'opname');
    byId('rec-playback').innerHTML = '';
    laatsteOpnameBlob = null;
  });
  byId('pb-retry').addEventListener('click', () => {
    if (recBlobUrl) { URL.revokeObjectURL(recBlobUrl); recBlobUrl = null; }
    laatsteOpnameBlob = null;
    byId('rec-playback').innerHTML = '';
  });
}

/* ---------- metingen: echt opgeslagen, echt geanalyseerd ---------- */
const HIST_KEY = 'silent_history_v1';
let history = [];

/* opslaan aan/uit: de gebruiker kiest. Uit = metingen leven alleen in de sessie. */
const SAVE_KEY = 'silent_save_v1';
let opslaanAan = true;

function slaOpslaanVoorkeur(v) {
  opslaanAan = !!v;
  try { localStorage.setItem(SAVE_KEY, opslaanAan ? 'aan' : 'uit'); } catch (e) { /* geen opslag */ }
}

function laadOpslaanVoorkeur() {
  try { opslaanAan = localStorage.getItem(SAVE_KEY) !== 'uit'; } catch (e) { opslaanAan = true; }
  return opslaanAan;
}

function slaOp() {
  try {
    if (!opslaanAan) { localStorage.removeItem(HIST_KEY); return; }
    localStorage.setItem(HIST_KEY, JSON.stringify(history));
  } catch (e) { /* opslag vol of geblokkeerd: verder werken kan nog */ }
}

function laadGeschiedenis() {
  try {
    const ruw = JSON.parse(localStorage.getItem(HIST_KEY) || 'null');
    if (Array.isArray(ruw)) {
      history = ruw.filter(x => x && x.id && x.n).map(x => {
        if (x.status === 'bezig') {
          x.status = 'fout';
          x.statusTxt = null;
          x.fout = T('de pagina is herladen tijdens de analyse, audio wordt niet bewaard, doe deze meting opnieuw', 'the page reloaded during analysis, audio is not kept, please redo this measurement');
        }
        // half-afgeronde AI-aanroep: anders blijft die kaart voor eeuwig "denkt na…"
        if (x.analyse && x.analyse.aiBezig) {
          x.analyse.aiBezig = false;
          x.analyse.aiFout = T('AI-advies onderbroken door het herladen van de pagina, klik op de knop om het opnieuw op te halen.', 'AI advice was interrupted by the page reloading, click the button to fetch it again.');
        }
        return x;
      });
    }
  } catch (e) { history = []; }
}

function submitMeting(blob, naam, bron) {
  if (!blob) { showToast(T('Geen audio om te analyseren.', 'No audio to analyse.')); return; }
  const nu = new Date();
  const item = {
    id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    n: naam,
    bron,
    tijd: String(nu.getHours()).padStart(2, '0') + ':' + String(nu.getMinutes()).padStart(2, '0'),
    datumISO: nu.toISOString(),
    locatie: locName || null,
    status: 'bezig',
    statusTxt: T('🎧 model klaarmaken…', '🎧 preparing model…'),
    analyse: null,
    fout: null
  };
  history.unshift(item);
  slaOp();
  renderHistory();
  showToast(T('Meting toegevoegd, de analyse draait in je eigen browser.', 'Measurement added, the analysis runs in your own browser.'));
  analyseAsync(item, blob);
}

async function analyseAsync(item, blob) {
  try {
    const res = await analyseerAudio(blob, txt => patchStatus(item.id, txt));
    if (res && res.__mono32) { // alleen het nieuwste fragment blijft in het geheugen
      audioCache.clear();
      audioCache.set(item.id, res.__mono32);
      delete res.__mono32;
    }
    if (opslaanAan) idbZet(item.id, blob); // audio lokaal bewaren → ▶ werkt ook ná een herladen
    item.status = 'klaar';
    item.statusTxt = null;
    item.analyse = res;
    slaOp();
    renderHistory();
    if (aiGeconfigureerd()) await runAi(item); // AI-advies erbovenop; detecties zijn al zichtbaar
    return;
  } catch (e) {
    item.status = 'fout';
    item.statusTxt = null;
    item.fout = (e && e.message) ? e.message : T('onbekende fout tijdens de analyse', 'unknown error during the analysis');
  }
  slaOp();
  renderHistory();
}

function patchStatus(id, txt) {
  const el = document.querySelector('[data-hist-id="' + id + '"] .hist-status');
  if (el) el.textContent = txt;
}

function datumLabel(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const nu = new Date();
  const zelfdeDag = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const gisteren = new Date(nu);
  gisteren.setDate(gisteren.getDate() - 1);
  if (zelfdeDag(d, nu)) return T('vandaag', 'today');
  if (zelfdeDag(d, gisteren)) return T('gisteren', 'yesterday');
  return d.getDate() + '-' + (d.getMonth() + 1) + '-' + d.getFullYear();
}

function subline(h) {
  const datum = datumLabel(h.datumISO);
  const vandaag = T('vandaag', 'today');
  const moment = datum && datum !== vandaag ? datum + T(' om ', ' at ') + h.tijd : T('ingeleverd om ', 'submitted at ') + h.tijd;
  let s = moment;
  if (h.locatie) s += ' · 📍 ' + h.locatie;
  if (h.analyse) s += ' · ' + String(h.analyse.duurSec) + 's';
  return s;
}

function detRow(d, histId, audioOk, idx) {
  const pct = Math.round(d.zekerheid * 100);
  let knoppen = '';
  if (audioOk && Number.isFinite(d.chunk)) {
    knoppen += `<button class="det-btn" data-action="det-play" data-hist-id="${esc(histId)}" data-chunk="${d.chunk}" title="${esc(T('Beluister het fragment waar deze detectie in zat', 'Listen to the clip this detection came from'))}">▶</button>`;
  }
  knoppen += `<button class="det-btn del" data-action="det-del" data-hist-id="${esc(histId)}" data-idx="${idx}" title="${esc(T('Klopt niet? Verwijder deze detectie', 'Not right? Remove this detection'))}">✕</button>`;
  return `
    <div class="det-row">
      <div class="det-top"><b>${esc(weergaveNaam(d))}</b><span class="det-sci">${esc(d.sci)}</span><span class="det-conf">${pct}%</span><span class="det-act">${knoppen}</span></div>
      <div class="det-bar"><i style="width:${pct}%"></i></div>
    </div>`;
}

/* detectie verwijderen (vals alarm, bv. een zeehond in een tuin):
   lijst, aantal, orders en quick-tips herbouwen; AI-advies was op de oude
   lijst gebaseerd → weg (de knop om het opnieuw op te halen komt terug)  */
function wisDetectie(histId, idx) {
  const h = history.find(x => x.id === histId);
  if (!h || !h.analyse || !Array.isArray(h.analyse.detecties)) return false;
  const a = h.analyse;
  if (idx < 0 || idx >= a.detecties.length) return false;
  a.detecties.splice(idx, 1);
  a.aantalSoorten = a.detecties.length;
  a.orders = [];
  for (const d of a.detecties) if (d.order && a.orders.indexOf(d.order) === -1) a.orders.push(d.order);
  a.advice = buildTips(a);
  a.taal = taal;
  delete a.aiAdvice;
  delete a.aiFout;
  delete a.aiTaal;
  slaOp();
  renderHistory();
  return true;
}

function statusBlok(h) {
  if (h.status === 'bezig') {
    return `<div class="hist-status bezig">${esc(h.statusTxt || T('bezig…', 'working…'))}</div>`;
  }
  if (h.status === 'fout') {
    return `<div class="hist-status err">${T('Analyse mislukt: ', 'Analysis failed: ')}${esc(h.fout || T('onbekende reden', 'unknown reason'))}</div>`;
  }
  const a = h.analyse;
  if (!a) return '';
  const dets = a.detecties || [];
  const m = a.metrics || {};
  const nf = (m.noiseFloorDb === null || m.noiseFloorDb === undefined) ? '–' : Math.round(m.noiseFloorDb) + ' dB';
  const act = (m.activityPct === null || m.activityPct === undefined) ? '–' : Math.round(m.activityPct) + '%';
  const nat = (m.natureSharePct === null || m.natureSharePct === undefined) ? '–' : Math.round(m.natureSharePct) + '%';
  let blok = `<div class="snap">
      <div><b>${a.aantalSoorten}</b><span>${T('soorten ≥ ', 'species ≥ ')}${Math.round(a.drempel * 100)}%</span></div>
      <div><b>${act}</b><span>${T('akoestische activiteit', 'acoustic activity')}</span></div>
      <div><b>${nf}</b><span>${T('achtergrondruis', 'background noise')}</span></div>
      <div><b>${nat}</b><span>${T('natuuraandeel van het geluid', 'nature share of sound')}</span></div>
    </div>
    <div class="det-h">${a.aantalSoorten} ${T('soorten ≥ ', 'species ≥ ')}${Math.round(a.drempel * 100)}% · ${a.segments} ${T('segmenten van 3 s', 'segments of 3 s')} · ${String(a.duurSec)} s</div>`;
  if (dets.length) {
    const audioOk = audioCache.has(h.id) || idbHeeft.has(h.id);
    blok += dets.map((d, i) => detRow(d, h.id, audioOk, i)).join('');
    blok += `<div class="det-note">${T('Zekerheidsscores zijn een indicatie, BirdNET kan zich vergissen.', 'Confidence scores are an indication, BirdNET can be wrong.')}</div>`;
    if (audioOk) {
      blok += `<div class="det-note">🔊 ${T('▶ = beluister het 3 s-fragment van die detectie (audio blijft lokaal op je toestel). ✕ = verwijder een detectie die duidelijk niet klopt.', '▶ = listen to the 3 s clip of that detection (audio stays on your device). ✕ = remove a detection that is clearly wrong.')}</div>`;
    } else {
      blok += `<div class="det-note">🔊 ${T('▶ ontbreekt hier: van deze meting is de audio niet (meer) lokaal bewaard. Nieuwe metingen onthouden hun audio automatisch.', 'No ▶ here: the audio of this measurement was not (or no longer) stored locally. New measurements remember their audio automatically.')}</div>`;
    }
  } else {
    blok += `<div class="det-note">${T('Geen soorten boven de zekerheidsgrens. Mogelijk weinig vogelgeluid, veel achtergrondruis, of een korte opname.', 'No species above the confidence threshold. Possibly little bird sound, a lot of background noise, or a short recording.')}</div>`;
  }
  const quickTips = a.advice || [];
  const ai = a.aiAdvice;
  if (ai) {
    blok += `<div class="det-h">🤖 ${T('AI-ecoloog', 'AI ecologist')}${ai.model ? ', ' + esc(ai.model) : ''}</div>`;
    if (ai.summary) blok += `<p class="ai-sum">${esc(ai.summary)}</p>`;
    blok += (ai.tips || []).map(t =>
      `<div class="tip"><span class="tip-ic">${esc(t.icon || '🌿')}</span><div class="tip-body"><b>${esc(t.title)}</b><p>${esc(t.body)}</p></div></div>`).join('');
    if (ai.priority && ai.priority.length) {
      blok += `<div class="det-note"><b>${T('Topacties:', 'Top actions:')}</b> ${ai.priority.map(x => esc(x)).join(' · ')}</div>`;
    }
  } else {
    if (quickTips.length) {
      blok += `<div class="det-h">🌿 ${T('Bosadvies, snelle checks', 'Forest advice, quick checks')}</div>`;
      blok += quickTips.map(t =>
        `<div class="tip"><span class="tip-ic">${t.icon}</span><div class="tip-body"><b>${t.title}</b><p>${t.body}</p></div></div>`).join('');
    }
    if (a.aiBezig) {
      blok += `<div class="det-h">🤖 ${T('De AI-ecoloog denkt na…', 'AI ecologist is thinking…')}</div>`;
    } else {
      blok += `<button class="btn sm ai-btn" data-action="ai-tip" data-hist-id="${esc(h.id)}">🤖 ${T('Haal soort-specifiek AI-advies op', 'Get species-specific AI advice')}</button>`;
      if (a.aiFout) blok += `<div class="det-note">${T('AI-advies mislukt: ', 'AI advice failed: ')}${esc(a.aiFout)}</div>`;
    }
  }
  blok += `<div class="det-note">${T('Eén fragment meet maar een plak: dit advies volgt wat je opname écht bevat. Afwezigheid is geen bewijs, BirdNET mist stille of verre vogels. Herhaalde opnames op verschillende momenten geven een eerlijker beeld.', 'One clip can only measure a slice: this advice follows what your recording actually contains. Absence isn\'t proof, BirdNET misses quiet or distant birds. Repeated recordings at different moments give a fairer picture.')}</div>`;
  return blok;
}

/* open/dicht-staat van meetkaarten: nieuwste staat default open, de rest gevouwen;
   wat de gebruiker handmatig opent blijft open bij herrenders (bv. als AI-advies binnenkomt) */
let histOpen = null, histBekend = new Set();

/* ---------- taal-sync: na een taalwissel moet alles in de nieuwe taal staan ----------
   Quick-tips zijn deterministisch uit de opgeslagen analyse → gratis herbouwen.
   AI-advies is modeltekst → stilletjes opnieuw opvragen (nieuwste 5, oud advies
   blijft staan als de ophaal mislukt). Legacy-items zonder taalmarkering waren
   Nederlands (de eerste testperiode).                                        */
function synchroniseerTaal() {
  if (!history.length) return;
  let gewijzigd = false;
  history.forEach(h => {
    const a = h.analyse;
    if (!a || !a.advice) return;
    if (a.taal !== taal) { a.advice = buildTips(a); a.taal = taal; gewijzigd = true; }
  });
  if (gewijzigd) slaOp();
  const teHerladen = history
    .filter(h => h.analyse && h.analyse.aiAdvice && (h.analyse.aiTaal || 'nl') !== taal)
    .slice(0, 5);
  if (teHerladen.length) {
    (async () => { for (const h of teHerladen) await runAi(h, true); })();
  }
}

function renderHistory() {
  byId('export-btn').hidden = !history.length;
  const clearBtn = byId('clear-btn');
  if (clearBtn) clearBtn.hidden = !history.length;
  const saveNote = byId('save-note');
  if (saveNote) saveNote.textContent = opslaanAan ? '' : T('💾 Opslaan staat uit, metingen verdwijnen zodra je de pagina sluit.', '💾 Saving is off, measurements disappear when you close the page.');
  if (!history.length) {
    histOpen = null;
    byId('hist-list').innerHTML = `
      <div class="empty-state">
        <span>📭</span>
        <b>${T('Nog geen metingen', 'No measurements yet')}</b>
        <p>${T('Neem op of lever een geluidsfragment in. SILENT analyseert het meteen, de soorten die het hoort verschijnen hier.', 'Record or upload an audio clip. SILENT analyses it right away, the species it hears will appear here.')}</p>
      </div>`;
    return;
  }
  if (histOpen === null) {
    histOpen = new Set([history[0].id]);
  } else if (!histBekend.has(history[0].id)) {
    histOpen.add(history[0].id); // nieuwe meting verschijnt automatisch open
  }
  histBekend = new Set(history.map(h => h.id));
  byId('hist-list').innerHTML = history.map((h, idx) => {
    const a = h.analyse;
    const klaar = h.status === 'klaar' && a;
    const soortChip = klaar
      ? `<span class="hist-count">${a.aantalSoorten} ${a.aantalSoorten === 1 ? T('soort', 'species') : T('soorten', 'species')}</span>`
      : '';
    const open = histOpen.has(h.id);
    return `
    <div class="hist-item ${h.status} ${open ? '' : 'gesloten'}" data-hist-id="${esc(h.id)}">
      <div class="hist-head">
        <button type="button" class="hist-toggle" data-action="hist-toggle" data-hist-id="${esc(h.id)}" aria-expanded="${open ? 'true' : 'false'}">
          <span class="hist-score">${h.bron === 'opname' ? '🎙️' : '📄'}</span>
          <span class="hist-info">
            <b>${esc(h.n)}</b>
            <span>${subline(h)}</span>
          </span>
          ${soortChip}
          <span class="hist-tag">${h.bron === 'opname' ? T('opname', 'recording') : T('bestand', 'file')}</span>
          <span class="hist-chev" aria-hidden="true">▾</span>
        </button>
        <button type="button" class="hist-del" data-action="hist-del" data-hist-id="${esc(h.id)}" title="${esc(T('Meting verwijderen', 'Delete measurement'))}">✕</button>
      </div>
      <div class="hist-details">${statusBlok(h)}</div>
    </div>`;
  }).join('');
}

/* ---------- echte export van je eigen metingen en resultaten ---------- */
function exportMetingen() {
  if (!history.length) return;
  const nu = new Date();
  const pad = x => String(x).padStart(2, '0');
  const datumNL = d => pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear();
  const naam = T('SILENT-metingen-', 'SILENT-measurements-') + nu.getFullYear() + pad(nu.getMonth() + 1) + pad(nu.getDate()) + '-' + pad(nu.getHours()) + pad(nu.getMinutes()) + '.txt';

  const regels = [
    T('SILENT, mijn metingen', 'SILENT, my measurements'),
    T('Geëxporteerd om: ', 'Exported at: ') + nu.toLocaleString(taal === 'nl' ? 'nl-BE' : 'en-GB'),
    T('Aantal metingen: ', 'Number of measurements: ') + history.length,
    T('Analysemodel: ' + MODEL.versie + ', draaide volledig lokaal in de browser', 'Analysis model: ' + MODEL.versie + ', ran entirely locally in the browser'),
    T('Zekerheidsgrens: ' + Math.round(MODEL.drempel * 100) + '%. Zekerheidsscores zijn een indicatie; BirdNET kan zich vergissen.', 'Confidence threshold: ' + Math.round(MODEL.drempel * 100) + '%. Confidence scores are an indication; BirdNET can be wrong.'),
    ''
  ];

  history.forEach((h, i) => {
    regels.push('- ' + h.n + ' (' + (h.bron === 'opname' ? T('opname', 'recording') : T('bestand', 'file')) + ')');
    const d = new Date(h.datumISO);
    let regel2 = '  ' + T('moment: ', 'moment: ') + (isNaN(d) ? h.tijd : datumNL(d) + ' ' + h.tijd);
    if (h.locatie) regel2 += ' · ' + T('locatie: ', 'location: ') + h.locatie;
    if (h.analyse) regel2 += ' · ' + T('duur: ', 'duration: ') + String(h.analyse.duurSec) + ' s · ' + T('segmenten: ', 'segments: ') + h.analyse.segments;
    regels.push(regel2);
    const am = (h.analyse && h.analyse.metrics) || null;
    if (am) {
      const nfS = (am.noiseFloorDb === null || am.noiseFloorDb === undefined) ? '–' : Math.round(am.noiseFloorDb) + ' dB';
      const natS = (am.natureSharePct === null || am.natureSharePct === undefined) ? '–' : Math.round(am.natureSharePct) + '%';
      regels.push('  ' + T('akoestisch profiel: activiteit ', 'acoustic profile: activity ') + Math.round(am.activityPct) + '%' + T(' · achtergrondruis ', ' · background noise ') + nfS + T(' · natuuraandeel van het geluid ', ' · nature share of sound ') + natS);
    }
    if (h.status === 'fout') {
      regels.push('  ' + T('analyse mislukt: ', 'analysis failed: ') + h.fout);
    } else if (h.analyse) {
      const dets = h.analyse.detecties || [];
      if (dets.length) {
        regels.push('  ' + T('soorten (≥ ', 'species (≥ ') + Math.round(MODEL.drempel * 100) + '%): ' + h.analyse.aantalSoorten);
        dets.forEach((x, j) => regels.push('    ' + (j + 1) + '. ' + weergaveNaam(x) + ' (' + x.sci + '), ' + Math.round(x.zekerheid * 100) + '%'));
      } else {
        regels.push('  ' + T('geen soorten boven de zekerheidsgrens', 'no species above the confidence threshold'));
      }
      const advies = (h.analyse && h.analyse.advice) || [];
      if (advies.length) {
        regels.push('  ' + T('bosadvies (snelle checks):', 'forest advice (quick checks):'));
        advies.forEach(t => regels.push('    ' + t.icon + ' ' + t.title + ', ' + t.body));
      }
      const ai = h.analyse.aiAdvice;
      if (ai) {
        regels.push('  ' + T('AI-ecoloog (', 'AI ecologist (') + (ai.model || 'AI') + T('), AI-interpretatie, geen veldonderzoek:', '), AI interpretation, not a field survey:'));
        if (ai.summary) regels.push('    ' + ai.summary);
        (ai.tips || []).forEach(t => regels.push('    ' + t.icon + ' ' + t.title + ', ' + t.body));
        if (ai.priority && ai.priority.length) regels.push('    ' + T('Topacties: ', 'Top actions: ') + ai.priority.join(' | '));
      }
    } else {
      regels.push('  ' + T('geen analyseresultaat', 'no analysis result'));
    }
    if (i < history.length - 1) regels.push('');
  });

  regels.push('');
  regels.push(T('Soortdetectie: BirdNET+ (Cornell Lab of Ornithology en Chemnitz University of Technology), model V3.0-preview3.1.', 'Species detection: BirdNET+ (Cornell Lab of Ornithology and Chemnitz University of Technology), model V3.0-preview3.1.'));
  regels.push(T('AI-advies (indien aanwezig) is gegenereerd door een taalmodel op basis van de gedetecteerde soorten, verifieer altijd in het veld.', 'AI advice (when present) is generated by a language model from the detected species, always verify in the field.'));
  regels.push(T('De audio zelf zit niet in deze export, die blijft alleen in je browser.', 'The audio itself is not included in this export, it stays only in your browser.'));

  const blob = new Blob([regels.join('\n')], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = naam;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ---------- bestand inleveren ---------- */
function toonBestandsKaart(f, fi) {
  if (!f) return;
  const mb = (f.size / 1048576).toFixed(1);
  byId('file-playback').innerHTML = `
    <div class="pb-card">
      <h3>📄 ${esc(f.name)}</h3>
      <p class="note">${mb} MB · ${T('klaar om in te leveren', 'ready to submit')}</p>
      <audio controls src="${URL.createObjectURL(f)}"></audio>
      <div class="pb-actions">
        <button class="btn primary" id="fp-submit">${T('Inleveren als meting', 'Submit as measurement')}</button>
        <button class="btn" id="fp-clear">${T('Ander bestand', 'Different file')}</button>
      </div>
    </div>`;
  byId('fp-submit').addEventListener('click', () => {
    submitMeting(f, f.name, 'bestand');
    byId('file-playback').innerHTML = '';
    fi.value = '';
  });
  byId('fp-clear').addEventListener('click', () => {
    fi.value = '';
    byId('file-playback').innerHTML = '';
  });
}

/* ---------- locatie (echt, met toestemming, lokaal bewaard) ---------- */
let locName = '', locCoords = null;
const LOC_KEY = 'silent_loc_v1';

function slaLoc() {
  try { localStorage.setItem(LOC_KEY, JSON.stringify({ naam: locName, coords: locCoords })); } catch (e) { /* idem */ }
}

function laadLoc() {
  try {
    const r = JSON.parse(localStorage.getItem(LOC_KEY) || 'null');
    if (r && r.naam) {
      locName = r.naam;
      locCoords = r.coords || null;
      renderLocPrecisie(locName, locCoords);
      return true;
    }
  } catch (e) { /* geen opslag: teaser tonen */ }
  return false;
}

function renderLocTeaser() {
  byId('loc-card').innerHTML = `
    <div class="loc-teaser">
      <span class="a-emoji">📍</span>
      <div class="grow">
        <h3>${T('Locatie van je metingen', 'Location of your measurements')}</h3>
        <p>${T('Voeg je locatie toe, hij blijft lokaal in je browser en verschijnt in je export. Met een locatie maakt de AI-ecoloog je advies gebiedsspecifiek: inheemse planten en habitat-tips die bij jouw streek horen.', 'Add your location, it stays local in your browser and appears in your export. With a location, the AI ecologist tailors your advice to your region: native plants and habitat tips that actually fit your area.')}</p>
      </div>
      <button class="btn sm" data-loc="open">${T('Locatie toevoegen', 'Add location')}</button>
    </div>`;
}

function renderLocForm(prev) {
  byId('loc-card').innerHTML = `
    <div class="loc-form">
      <h3>📍 ${T('Waar is deze opname gemaakt?', 'Where was this recording made?')}</h3>
      <p>${T('Plaats, postcode of gebied, grof mag. Je locatie blijft lokaal in je browser; hij gaat alleen mee naar de AI-ecoloog (samen met de soortenlijst, nooit je audio) en in je export.', 'Town, postcode or area, rough is fine. Your location stays local in your browser; it is only sent to the AI ecologist (together with the species list, never your audio) and appears in your export.')}</p>
      <div class="loc-row">
        <input id="loc-input" type="text" placeholder="${esc(T('bv. Gent, 9000 of \u2018het bosje achter mijn huis\u2019', "e.g. Springfield, 90210 or 'the woods behind my house'"))}" value="${esc(prev)}">
        <button class="btn primary sm" data-loc="apply">${T('Toepassen', 'Apply')}</button>
      </div>
      <div class="loc-alt">
        <button class="btn sm" data-loc="gps">📡 ${T('Mijn locatie (echt)', 'My location (real)')}</button>
      </div>
      <div class="loc-foot">
        <button class="link-look" data-loc="close">${T('Nu niet, terug', 'Not now, go back')}</button>
      </div>
    </div>`;
  byId('loc-input').focus();
}

function renderLocPrecisie(name, coords) {
  locName = (name || '').trim() || T('jouw omgeving', 'your area');
  locCoords = coords || null;
  slaLoc();
  byId('loc-card').innerHTML = `
    <div class="loc-head">
      <span class="a-emoji">📍</span>
      <h3>${T('Locatie opgeslagen', 'Location saved')}</h3>
    </div>
    <span class="chip ok" style="margin-top:8px"><span class="dot"></span>${esc(locName)}</span>
    ${locCoords ? `<p class="note" style="margin-top:8px">${T('Coördinaten: ', 'Coordinates: ')}${esc(locCoords)}</p>` : ''}
    <p class="note" style="margin-top:10px">${T('Deze blijft lokaal in je browser en wordt aan elke nieuwe meting en aan je export toegevoegd. Met deze locatie maakt de AI-ecoloog je advies gebiedsspecifiek: inheemse planten en tips die bij jouw streek passen.', 'This stays local in your browser and is attached to every new measurement and to your export. With this location, the AI ecologist makes your advice region-specific: native plants and tips that fit your area.')}</p>
    <button class="btn sm" data-loc="edit" style="width:100%;margin-top:14px">${T('Locatie wijzigen', 'Change location')}</button>`;
}

/* ---------- AI-ecoloog (optioneel): een LLM maakt van detecties echte adviezen ----------
   Architectuur: BirdNET is de oren (lokaal), de LLM is de ecoloog. We sturen
   GEEN audio, alleen de gedetecteerde soorten + het akoestisch profiel.       */
const AI_KEY = 'silent_ai_v1';
/* Standaard: AI-ecoloog staat AAN voor iedereen. Het advies loopt via onze eigen
   Cloudflare Worker-proxy, de API-key blijft een geheim op de server, bezoekers
   hoeven niets in te stellen. Alleen wat verstuurd wordt: soortenlijst + metingen,
   nooit audio. Een eigen opgeslagen config (localStorage) wint altijd.        */
const DEFAULT_PROXY_URL = 'https://silent-ai.vanderstocktesmee.workers.dev/';
let aiConfig = null;

function laadAiConfig() {
  try {
    const r = JSON.parse(localStorage.getItem(AI_KEY) || 'null');
    if (r && (r.key || (r.proxyUrl || '').trim())) { aiConfig = r; return true; }
  } catch (e) { /* geen opslag */ }
  aiConfig = { provider: 'zai', key: '', model: 'glm-4.5-flash', proxyUrl: DEFAULT_PROXY_URL, automatisch: true };
  return true;
}

function slaAiConfig(c) {
  aiConfig = c || null;
  try {
    if (c) localStorage.setItem(AI_KEY, JSON.stringify(c));
    else localStorage.removeItem(AI_KEY);
  } catch (e) { /* idem */ }
}

function aiGeconfigureerd() { return !!(aiConfig && (aiConfig.key || (aiConfig.proxyUrl || '').trim())); }

function aiSeizoen(datumISO) {
  const maand = new Date(datumISO || Date.now()).getMonth();
  return ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][maand];
}

function aiPrompt(analyse, datumISO) {
  const dets = (analyse.detecties || [])
    .map(d => '- ' + (d.order || 'unknown order') + ' | ' + weergaveNaam(d) + ' | ' + d.sci + ' | confidence ' + d.zekerheid)
    .join('\n') || '- (none above threshold)';
  const m = analyse.metrics || {};
  const seizoen = aiSeizoen(datumISO);
  const heeftLoc = !!(locName && locName.trim());
  const locRegel = heeftLoc
    ? 'Recording location: ' + locName.trim() + (locCoords ? ' (approx. coordinates: ' + locCoords + ')' : '')
    : 'Recording location: not provided';
  const plantRegel = heeftLoc
    ? 'For each detected species: what hearing it now typically means (e.g. a singing male is holding territory and seeking a mate in ' + seizoen + '), and which habitat feature attracts or supports it (structures, water, dead wood, plant layers). Use the location to make plant examples truly region-specific: name 1-2 native plants that genuinely occur in that region (common name + Latin name). If the location is too vague to determine a region, say so and keep plant suggestions general for a temperate climate.'
    : 'For each detected species: what hearing it now typically means (e.g. a singing male is holding territory and seeking a mate in ' + seizoen + '), and which habitat feature attracts or supports it (structures, water, dead wood, plant layers, say "native to your region" and mention 1-2 well-known plant examples).';
  return [
    'A recording was analysed with the BirdNET acoustic model. Detected species (animal order | common name | scientific name | confidence):',
    dets,
    'Total species above threshold: ' + analyse.aantalSoorten + '. Recording: ' + Math.round(analyse.duurSec) + ' s in ' + analyse.segments + ' segments of 3 s, taken in ' + seizoen + '.',
    'Acoustic profile: background noise ' + (m.noiseFloorDb != null ? m.noiseFloorDb : '?') + ' dBFS, acoustic activity ' + (m.activityPct != null ? m.activityPct : '?') + '%, nature share of sound ' + (m.natureSharePct != null ? m.natureSharePct : '?') + '% (share of acoustic energy above 2 kHz, where birds sing; traffic and machinery live below 2 kHz), wind signature: ' + (m.windLike ? 'yes' : 'no') + ', clipping ' + (m.clippingPct != null ? m.clippingPct : 0) + '%.',
    locRegel,
    '',
    'Give advice so the owner can make this patch of forest or garden healthier for birds and wildlife.',
    plantRegel,
    'Then the 3 highest-priority actions for this specific patch.',
    'Rules: use ONLY the species listed; never invent detections; confidences below 0.55 are uncertain, say so; if a listed species is biogeographically implausible for the recording location (for example a marine mammal far from the coast, or a tropical bird in a temperate garden), explicitly flag it as a likely false positive instead of giving habitat advice for it; if wind or noise was high, note that quieter species may have been masked; never claim exact weather or climate data you were not given; keep facts and interpretation clearly separate; be concrete; write plain, natural sentences and never use em dashes; max 6 tips.',
    taal === 'nl'
      ? 'Write ALL output values (summary, tip titles, tip bodies, priority items) in natural Dutch (nl-NL), suitable for Belgium and the Netherlands. Keep the JSON keys unchanged. Keep scientific plant names in Latin.'
      : 'Write all output values in English.',
    'Answer ONLY with valid JSON: {"summary": "2-3 sentences", "tips": [{"icon": "1 emoji", "title": "max 8 words", "body": "max 45 words, concrete"}], "priority": ["action 1", "action 2", "action 3"]}'
  ].join('\n');
}

/* OpenAI-compatibele aanroep: voor Z.ai/GLM direct, of via je eigen proxy-worker.
   Bij de proxy zit de key alleen op die server; de browser stuurt hem nooit mee. */
async function postOpenAi(url, headers, body, signal) {
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal });
  let data;
  try { data = await res.json(); } catch (e) { throw new Error(T('HTTP ' + res.status + ' (geen JSON in het AI-antwoord)', 'HTTP ' + res.status + ' (no JSON in AI response)')); }
  if (!res.ok || data.error) throw new Error((data.error && data.error.message) || ('HTTP ' + res.status));
  let txt = data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : null;
  if (Array.isArray(txt)) txt = txt.map(p => (p && p.text) || '').join('');
  if (!txt && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.reasoning_content) {
    // sommige reasonings-modellen (bijv. GLM) zetten het antwoord in reasoning_content
    txt = data.choices[0].message.reasoning_content;
  }
  if (!txt) throw new Error(T('leeg AI-antwoord', 'empty AI response'));
  return txt;
}

const AI_TIMEOUT_MS = 90000; // gratis GLM-tier kan traag zijn; 45 s was te krap
async function aiRuweAanroep(provider, key, model, prompt, proxyUrl) {
  const sys = 'You are an experienced forest ecologist and birdsong expert. You give concrete, honest habitat advice based strictly on the BirdNET detections provided. Write like a knowledgeable friend: plain, short, natural sentences. Never use em dashes; use commas or full stops instead. Avoid flowery words such as vibrant, symphony or tapestry. Reply ONLY with valid JSON, no markdown fences.';
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), AI_TIMEOUT_MS);
  try {
    if (proxyUrl) {
      return await postOpenAi(proxyUrl, { 'content-type': 'application/json' }, {
        model: model || 'glm-4.5-flash',
        messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }],
        temperature: 0.3,
        max_tokens: 1500
      }, ctrl.signal);
    }
    if (provider === 'zai') {
      return await postOpenAi('https://api.z.ai/api/paas/v4/chat/completions',
        { 'content-type': 'application/json', 'authorization': 'Bearer ' + key },
        {
          model: model || 'glm-4.5-flash',
          messages: [{ role: 'system', content: sys }, { role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 1500
        }, ctrl.signal);
    }
    if (provider === 'anthropic') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model: model || 'claude-3-5-haiku-latest',
          max_tokens: 1500,
          temperature: 0.3,
          system: sys,
          messages: [{ role: 'user', content: prompt }]
        }),
        signal: ctrl.signal
      });
      const data = await res.json();
      if (!res.ok || data.error) throw new Error((data.error && data.error.message) || ('HTTP ' + res.status));
      const txt = data.content && data.content[0] && data.content[0].text;
      if (!txt) throw new Error(T('leeg AI-antwoord', 'empty AI response'));
      return txt;
    }
    // default: Google Gemini
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model || 'gemini-2.5-flash') + ':generateContent?key=' + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: sys }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.3, maxOutputTokens: 1500 }
      }),
      signal: ctrl.signal
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error((data.error && data.error.message) || ('HTTP ' + res.status));
    const cand = data.candidates && data.candidates[0];
    const txt = cand && cand.content && cand.content.parts ? cand.content.parts.map(p => p.text || '').join('') : null;
    if (!txt) throw new Error(T('leeg AI-antwoord', 'empty AI response'));
    return txt;
  } finally {
    clearTimeout(timer);
  }
}

async function aiAdvies(analyse, datumISO) {
  if (!aiGeconfigureerd()) throw new Error(T('geen AI-key ingesteld', 'no AI key configured'));
  const proxyUrl = (aiConfig.proxyUrl || '').trim();
  const provider = proxyUrl ? 'zai' : (aiConfig.provider || 'gemini');
  const model = ((aiConfig.model || '').trim()) || (provider === 'anthropic' ? 'claude-3-5-haiku-latest' : provider === 'zai' ? 'glm-4.5-flash' : 'gemini-2.5-flash');
  const txt = await aiRuweAanroep(provider, aiConfig.key, model, aiPrompt(analyse, datumISO), proxyUrl);
  const a = txt.indexOf('{');
  const b = txt.lastIndexOf('}');
  if (a === -1 || b <= a) throw new Error(T('de AI gaf geen geldige JSON', 'the AI gave no valid JSON'));
  let parsed;
  try { parsed = JSON.parse(txt.slice(a, b + 1)); } catch (e) { throw new Error(T('het AI-antwoord was geen geldige JSON', 'the AI response was not valid JSON')); }
  if (!parsed || !Array.isArray(parsed.tips) || !parsed.tips.length) throw new Error(T('het AI-antwoord bevatte geen tips', 'the AI response contained no tips'));
  return {
    summary: String(parsed.summary || '').slice(0, 600),
    tips: (Array.isArray(parsed.tips) ? parsed.tips : []).slice(0, 7).map(t => ({
      icon: String(t.icon || '🌿').slice(0, 4),
      title: String(t.title || 'Advice').slice(0, 80),
      body: String(t.body || '').slice(0, 400)
    })),
    priority: Array.isArray(parsed.priority) ? parsed.priority.slice(0, 3).map(x => String(x).slice(0, 140)) : [],
    model: (proxyUrl ? 'proxy · ' : '') + provider + ' · ' + model
  };
}

async function runAi(item, behoudBijFout) {
  if (!item || !item.analyse) return;
  const oudAdvies = item.analyse.aiAdvice || null;
  item.analyse.aiBezig = true;
  item.analyse.aiFout = null;
  slaOp();
  renderHistory();
  try {
    item.analyse.aiAdvice = await aiAdvies(item.analyse, item.datumISO);
    item.analyse.aiTaal = taal; // taal van dit AI-antwoord
    item.analyse.aiFout = null;
  } catch (e) {
    if (behoudBijFout && oudAdvies) {
      item.analyse.aiAdvice = oudAdvies; // oud advies (andere taal) behouden bij mislukte taal-sync
    } else {
      item.analyse.aiAdvice = null;
      item.analyse.aiFout = (e && e.name === 'AbortError')
        ? T('AI duurde te lang (time-out na ' + Math.round(AI_TIMEOUT_MS / 1000) + ' s), probeer het opnieuw.', 'AI took too long (timeout after ' + Math.round(AI_TIMEOUT_MS / 1000) + ' s), please try again.')
        : ((e && e.message) ? e.message : T('AI-advies mislukt', 'AI advice failed'));
    }
  }
  item.analyse.aiBezig = false;
  slaOp();
  renderHistory();
}

/* ---------- init ---------- */
document.addEventListener('DOMContentLoaded', async () => {

  await bepaalTaal();
  vertaalStatisch();
  updateTaalKnop();
  const langBtn = byId('lang-btn');
  if (langBtn) langBtn.addEventListener('click', () => {
    slaTaalVoorkeur(taal === 'nl' ? 'en' : 'nl');
    location.reload();
  });

  const fi = byId('file-input');
  const dz = byId('dropzone');

  byId('rec-btn').addEventListener('click', toggleRec);

  dz.addEventListener('click', e => { if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'BUTTON') fi.click(); });
  dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') fi.click(); });
  byId('pick-btn').addEventListener('click', e => { e.stopPropagation(); fi.click(); });
  fi.addEventListener('change', () => toonBestandsKaart(fi.files[0], fi));

  ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('drag'); }));
  dz.addEventListener('drop', e => {
    const f = e.dataTransfer && e.dataTransfer.files[0];
    if (f) toonBestandsKaart(f, fi);
  });
  ['dragover', 'drop'].forEach(ev => document.addEventListener(ev, e => e.preventDefault()));

  document.addEventListener('click', e => {
    const toggle = e.target.closest('[data-action="hist-toggle"]');
    if (toggle) {
      const kaart = toggle.closest('.hist-item');
      if (kaart) {
        const dicht = kaart.classList.toggle('gesloten');
        toggle.setAttribute('aria-expanded', dicht ? 'false' : 'true');
        if (!histOpen) histOpen = new Set();
        if (dicht) histOpen.delete(kaart.dataset.histId);
        else histOpen.add(kaart.dataset.histId);
      }
      return;
    }
    if (e.target.closest('[data-action="export"]')) { exportMetingen(); return; }
    const delBtn = e.target.closest('[data-action="hist-del"]');
    if (delBtn) {
      const id = delBtn.dataset.histId;
      if (delBtn.dataset.arm !== '1') {
        delBtn.dataset.arm = '1';
        delBtn.classList.add('armed');
        delBtn.textContent = T('wis?', 'del?');
        setTimeout(() => {
          if (delBtn.isConnected) { delBtn.dataset.arm = ''; delBtn.classList.remove('armed'); delBtn.textContent = '✕'; }
        }, 3000);
        return;
      }
      history = history.filter(x => x.id !== id);
      idbWis(id);
      if (histOpen) histOpen.delete(id);
      histBekend.delete(id);
      slaOp();
      renderHistory();
      showToast(T('Meting verwijderd.', 'Measurement removed.'));
      return;
    }
    const playBtn = e.target.closest('[data-action="det-play"]');
    if (playBtn) {
      if (playBtn.textContent === '⏹') { stopDetAudio(); playBtn.textContent = '▶'; return; }
      speelDet(playBtn.dataset.histId, parseInt(playBtn.dataset.chunk, 10), playBtn);
      return;
    }
    const detDelBtn = e.target.closest('[data-action="det-del"]');
    if (detDelBtn) {
      if (detDelBtn.dataset.arm !== '1') {
        detDelBtn.dataset.arm = '1';
        detDelBtn.classList.add('armed');
        detDelBtn.textContent = T('wis?', 'del?');
        setTimeout(() => {
          if (detDelBtn.isConnected) { detDelBtn.dataset.arm = ''; detDelBtn.classList.remove('armed'); detDelBtn.textContent = '✕'; }
        }, 3000);
        return;
      }
      if (wisDetectie(detDelBtn.dataset.histId, parseInt(detDelBtn.dataset.idx, 10))) {
        showToast(T('Detectie verwijderd, BirdNET kan zich vergissen, jij kent jouw tuin.', 'Detection removed, BirdNET can be wrong, you know your own garden.'));
      }
      return;
    }
    const clrBtn = e.target.closest('[data-action="hist-clear"]');
    if (clrBtn) {
      if (clrBtn.dataset.arm !== '1') {
        clrBtn.dataset.arm = '1';
        clrBtn.classList.add('armed');
        clrBtn.textContent = T('Zeker? Wis alles', 'Sure? Clear all');
        setTimeout(() => {
          if (clrBtn.isConnected) { clrBtn.dataset.arm = ''; clrBtn.classList.remove('armed'); clrBtn.textContent = T('🗑️ Wis alle metingen', '🗑️ Clear all measurements'); }
        }, 4000);
        return;
      }
      history = [];
      idbWisAlles();
      histOpen = null;
      histBekend = new Set();
      slaOp();
      renderHistory();
      showToast(T('Alle metingen gewist.', 'All measurements cleared.'));
      return;
    }
    const aiBtn = e.target.closest('[data-action="ai-tip"]');
    if (aiBtn) {
      const item = history.find(x => x.id === aiBtn.dataset.histId);
      if (!item || !item.analyse) { showToast(T('De analyse is nog niet klaar.', 'The analysis is not finished yet.')); return; }
      runAi(item);
      return;
    }

    const locBtn = e.target.closest('[data-loc]');
    if (locBtn) {
      const actie = locBtn.dataset.loc;
      if (actie === 'open') renderLocForm('');
      else if (actie === 'gps') {
        if (!navigator.geolocation) { showToast(T('GPS is niet beschikbaar in deze browser, typ je plaats in.', 'GPS is not available in this browser, type your town instead.')); return; }
        const gpsBtn = e.target.closest('[data-loc="gps"]');
        const gpsLabel = gpsBtn ? gpsBtn.textContent : '';
        if (gpsBtn) { gpsBtn.disabled = true; gpsBtn.textContent = '📡 ' + T('bezig met bepalen…', 'locating…'); }
        navigator.geolocation.getCurrentPosition(
          pos => {
            if (gpsBtn) { gpsBtn.disabled = false; gpsBtn.textContent = gpsLabel; }
            const c = pos.coords.latitude.toFixed(2) + '° N, ' + pos.coords.longitude.toFixed(2) + '° E';
            renderLocPrecisie(c, c);
            showToast(T('📍 Locatie opgeslagen, je AI-advies is nu gebiedsspecifiek.', '📍 Location saved, your AI advice is now region-specific.'));
          },
          err => {
            if (gpsBtn) { gpsBtn.disabled = false; gpsBtn.textContent = gpsLabel; }
            const code = err && err.code;
            const reden = code === 1
              ? T('toegang geweigerd door de browser', 'access denied by the browser')
              : code === 2
                ? T('positie niet gevonden door het toestel', 'position unavailable on this device')
                : T('duurde te lang (time-out)', 'took too long (timeout)');
            showToast('⚠️ ' + T('GPS mislukt: ', 'GPS failed: ') + reden + T(', typ je plaats of postcode hierboven in, dat werkt altijd.', ', type your town or postcode above instead, that always works.'));
          },
          { timeout: 15000, maximumAge: 300000, enableHighAccuracy: false }
        );
      }
      else if (actie === 'apply') {
        const v = (byId('loc-input').value || '').trim();
        if (!v) { showToast(T('Voer eerst een plaats of postcode in.', 'Enter a place or postcode first.')); return; }
        renderLocPrecisie(v);
        byId('loc-card').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      else if (actie === 'edit') renderLocForm(locName);
      else if (actie === 'close') { locName = ''; locCoords = null; slaLoc(); renderLocTeaser(); }
      return;
    }
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && document.activeElement && document.activeElement.id === 'loc-input') {
      const v = (byId('loc-input').value || '').trim();
      if (v) renderLocPrecisie(v);
      else showToast(T('Voer eerst een plaats of postcode in.', 'Enter a place or postcode first.'));
    }
  });

  setModelChip('idle');
  if (!laadLoc()) renderLocTeaser();
  laadAiConfig(); // AI-ecoloog staat standaard aan voor iedereen (proxy, geen key nodig)
  laadOpslaanVoorkeur();
  const saveTgl = byId('save-toggle');
  if (saveTgl) {
    saveTgl.checked = opslaanAan;
    saveTgl.addEventListener('change', () => {
      const aan = saveTgl.checked;
      if (!aan) {
        const akkoord = window.confirm(T('Opslaan uit? Je opgeslagen metingen worden nu gewist, en nieuwe metingen verdwijnen zodra je de pagina sluit.', 'Turn saving off? Your saved measurements will be erased now, and new measurements will disappear when you close the page.'));
        if (!akkoord) { saveTgl.checked = true; return; }
        slaOpslaanVoorkeur(false);
        idbWisAlles();
        showToast(T('💾 Opslaan uit, nieuwe metingen zijn alleen voor deze sessie.', '💾 Saving off, new measurements are for this session only.'));
      } else {
        slaOpslaanVoorkeur(true);
        slaOp();
        showToast(T('💾 Opslaan aan, metingen blijven bewaard in deze browser.', '💾 Saving on, measurements are kept in this browser.'));
      }
      renderHistory();
    });
  }
  laadGeschiedenis();
  synchroniseerTaal();
  renderHistory();
  idbSleutels().then(() => renderHistory()).catch(() => {}); // ▶-knoppen tonen ook na een herladen
});

/* testhaken: zuivere functies testbaar buiten de browser (harness; onschuldig in productie) */
self.SILENT_API = {
  MODEL,
  linearResample, chunkStarts, parseLabels, audioMetrics, buildTips,
  b64UitTekst, b64NaarBytes,
  analyseerAudio, submitMeting, exportMetingen, laadGeschiedenis, slaOp, renderHistory, synchroniseerTaal,
  setModelChip,
  laadAiConfig, slaAiConfig, aiGeconfigureerd, aiAdvies, aiPrompt, weergaveNaam,
  audioCache, speelDet, stopDetAudio, wisDetectie,
  idbZet, idbKrijg, idbWis, idbWisAlles, idbSleutels,
  laadOpslaanVoorkeur, slaOpslaanVoorkeur,
  T, zetTaal, leesTaalVoorkeur, slaTaalVoorkeur, bepaalTaal, detecteerLand,
  NL_STATISCH, NL_PLACEHOLDER,
  get taal() { return taal; },
  get history() { return history; },
  setHistory: v => { history = v; }
};
