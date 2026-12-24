// Univers: id, Yahoo-symbol, navn, type, valuta, branche, kort beskrivelse
const RAW = [
['WORLD','EUNL.DE','iShares MSCI World','etf','EUR','Hele verden','Cirka 1.300 store og mellemstore selskaber i de udviklede lande.'],
['ALLW','VWCE.DE','Vanguard All-World','etf','EUR','Hele verden','Store og mellemstore selskaber i både udviklede lande og nye markeder.'],
['SP500','SXR8.DE','iShares S&P 500','etf','EUR','USA','500 af de største amerikanske selskaber.'],
['EURO','EXSA.DE','iShares STOXX Europe 600','etf','EUR','Europa','600 europæiske selskaber.'],
['EM','IS3N.DE','iShares Emerging Markets','etf','EUR','Nye markeder','Aktier fra blandt andet Kina, Indien, Taiwan og Brasilien.'],
['SMALL','IUSN.DE','iShares World Small Cap','etf','EUR','Små selskaber','Tusindvis af mindre selskaber i udviklede lande.'],
['BOND','EUNA.DE','iShares Global Aggregate Bond','bond','EUR','Obligationer','Stats- og erhvervsobligationer fra hele verden, valutasikret til euro.'],
['GOVT','EUNH.DE','iShares Euro Govt Bond','bond','EUR','Obligationer','Statsobligationer fra eurolande.'],
['MONEY','XEON.DE','Xtrackers EUR Overnight','cash','EUR','Pengemarked','Følger den korte eurorente. Tæt på kontanter.'],
['GOLD','4GLD.DE','Xetra-Gold','gold','EUR','Guld','Følger guldprisen i euro.'],
['NOVO','NOVO-B.CO','Novo Nordisk B','stock','DKK','Medicin','Dansk producent af medicin mod diabetes og overvægt.'],
['DSV','DSV.CO','DSV','stock','DKK','Transport','Global transport og logistik.'],
['MAERSK','MAERSK-B.CO','A.P. Møller - Mærsk B','stock','DKK','Transport','Containerskibe, havne og logistik.'],
['VESTAS','VWS.CO','Vestas','stock','DKK','Energi','Bygger og servicerer vindmøller.'],
['ORSTED','ORSTED.CO','Ørsted','stock','DKK','Energi','Udvikler og driver havvind.'],
['DANSKE','DANSKE.CO','Danske Bank','stock','DKK','Bank','Danmarks største bank.'],
['CARLSB','CARL-B.CO','Carlsberg B','stock','DKK','Forbrug','Øl og læskedrikke i Europa og Asien.'],
['COLOP','COLO-B.CO','Coloplast B','stock','DKK','Medicin','Medicinsk udstyr til intim pleje og sår.'],
['PANDORA','PNDORA.CO','Pandora','stock','DKK','Forbrug','Smykker solgt i hele verden.'],
['GENMAB','GMAB.CO','Genmab','stock','DKK','Medicin','Antistofbaseret kræftmedicin.'],
['NOVON','NSIS-B.CO','Novonesis B','stock','DKK','Industri','Enzymer, bakteriekulturer og bioløsninger.'],
['TRYG','TRYG.CO','Tryg','stock','DKK','Forsikring','Nordisk skadesforsikring.'],
['JYSKE','JYSK.CO','Jyske Bank','stock','DKK','Bank','Bank og realkredit i Danmark.'],
['ROYALU','RBREW.CO','Royal Unibrew','stock','DKK','Forbrug','Øl, sodavand og energidrikke.'],
['NKT','NKT.CO','NKT','stock','DKK','Industri','Kabler til elnettet og havvind.'],
['AAPL','AAPL','Apple','stock','USD','Teknologi','iPhone, Mac og tjenester.'],
['MSFT','MSFT','Microsoft','stock','USD','Teknologi','Windows, Office og cloud.'],
['NVDA','NVDA','Nvidia','stock','USD','Teknologi','Chips til kunstig intelligens og spil.'],
['GOOGL','GOOGL','Alphabet','stock','USD','Teknologi','Google, YouTube og cloud.'],
['AMZN','AMZN','Amazon','stock','USD','Teknologi','Nethandel og cloud.'],
['META','META','Meta','stock','USD','Teknologi','Facebook, Instagram og WhatsApp.'],
['TSLA','TSLA','Tesla','stock','USD','Biler','Elbiler, batterier og software.'],
['LLY','LLY','Eli Lilly','stock','USD','Medicin','Medicin, blandt andet mod diabetes og overvægt.'],
['JPM','JPM','JPMorgan Chase','stock','USD','Bank','USA’s største bank.'],
['VISA','V','Visa','stock','USD','Betaling','Verdensomspændende kortnetværk.'],
['COST','COST','Costco','stock','USD','Forbrug','Medlemsvarehuse.'],
['KO','KO','Coca-Cola','stock','USD','Forbrug','Læskedrikke i næsten hele verden.'],
['JNJ','JNJ','Johnson & Johnson','stock','USD','Medicin','Medicin og medicinsk udstyr.'],
['NFLX','NFLX','Netflix','stock','USD','Medier','Streaming af film og serier.'],
['ASML','ASML.AS','ASML','stock','EUR','Teknologi','Maskiner til produktion af chips.'],
['SAP','SAP.DE','SAP','stock','EUR','Teknologi','Software til virksomheder.'],
['LVMH','MC.PA','LVMH','stock','EUR','Forbrug','Luksusmærker som Louis Vuitton og Dior.'],
['BTC','BTC-EUR','Bitcoin','crypto','EUR','Krypto','Den største kryptovaluta. Meget store udsving.'],
['ETH','ETH-EUR','Ethereum','crypto','EUR','Krypto','Næststørste kryptovaluta. Meget store udsving.'],
['I_OMX','^OMXC25','C25','index','DKK','Danmark',''],
['I_SPX','^GSPC','S&P 500','index','USD','USA',''],
['I_NDX','^NDX','Nasdaq 100','index','USD','USA',''],
['I_STX','^STOXX50E','Euro Stoxx 50','index','EUR','Europa',''],
['FX_USD','USDDKK=X','Dollar','fx','DKK','Valuta',''],
['FX_EUR','EURDKK=X','Euro','fx','DKK','Valuta','']];
const UNI = RAW.map(([id, sym, name, type, cur, sector, desc]) => ({ id, sym, name, type, cur, sector, desc }));
const BY = Object.fromEntries(UNI.map(u => [u.id, u]));
const TYPES = { etf: 'Aktiefonde', stock: 'Enkeltaktier', bond: 'Obligationer', cash: 'Pengemarked', gold: 'Guld', crypto: 'Krypto' };
const TCOL = { etf: 'var(--c1)', stock: 'var(--c2)', bond: 'var(--c3)', gold: 'var(--c4)', crypto: 'var(--c5)', cash: 'var(--c6)' };

// Risikoniveauer. mu og sd er antagelser for afkast og udsving pr. år, brugt i fremskrivningen.
const RISK = [null,
 { n: 'Stille', mu: .025, sd: .035, max: 0, mix: { MONEY: 45, BOND: 40, WORLD: 12, GOLD: 3 }, t: 'Du vil helst ikke se minus. Pengene skal måske bruges snart.' },
 { n: 'Let brise', mu: .035, sd: .06, max: .03, mix: { MONEY: 15, BOND: 50, WORLD: 28, EM: 3, GOLD: 4 }, t: 'Lidt udsving er fint, hvis det giver mere end en konto.' },
 { n: 'Frisk vind', mu: .048, sd: .10, max: .05, mix: { BOND: 38, WORLD: 47, EM: 6, SMALL: 4, GOLD: 5 }, t: 'Balancen mellem vækst og ro. Du kan vente nogle år.' },
 { n: 'Hård vind', mu: .058, sd: .14, max: .08, mix: { BOND: 14, WORLD: 63, EM: 10, SMALL: 8, GOLD: 5 }, t: 'Mest aktier. Du kan se et stort fald uden at sælge.' },
 { n: 'Storm', mu: .066, sd: .18, max: .10, mix: { WORLD: 70, EM: 17, SMALL: 13 }, t: 'Kun aktiefonde fra hele verden. Halvdelen kan forsvinde i et dårligt år.' }];

const QUIZ = [
 ['Hvornår skal du bruge pengene?', [['Inden for 2 år', 0], ['Om 3 til 5 år', 2], ['Om 6 til 10 år', 3], ['Om mere end 10 år', 4]]],
 ['Dine 10.000 kr. er pludselig 7.500 kr. værd. Hvad gør du?', [['Sælger det hele', 0], ['Sælger noget', 1], ['Venter', 3], ['Køber mere', 4]]],
 ['Har du penge til tre måneders uforudsete udgifter ved siden af?', [['Nej, ikke endnu', 0], ['Næsten', 2], ['Ja', 4]]]];

function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
const ISIN = { WORLD: 'IE00B4L5Y983', ALLW: 'IE00BK5BQT80', SP500: 'IE00B5BMR087', EURO: 'DE0002635307', EM: 'IE00BKM4GZ66', SMALL: 'IE00BF4RFH31', BOND: 'IE00BDBRDM35', GOVT: 'IE00B4WXJJ64', MONEY: 'LU0290358497', GOLD: 'DE000A0S9GB0',
 NOVO: 'DK0062498333', DSV: 'DK0060079531', MAERSK: 'DK0010244508', VESTAS: 'DK0061539921', ORSTED: 'DK0060094928', DANSKE: 'DK0010274414', CARLSB: 'DK0010181759', COLOP: 'DK0060448595', PANDORA: 'DK0060252690', GENMAB: 'DK0010272202', NOVON: 'DK0060336014', TRYG: 'DK0060636678', JYSKE: 'DK0010307958', ROYALU: 'DK0060634707', NKT: 'DK0010287663',
 AAPL: 'US0378331005', MSFT: 'US5949181045', NVDA: 'US67066G1040', GOOGL: 'US02079K3059', AMZN: 'US0231351067', META: 'US30303M1027', TSLA: 'US88160R1014', LLY: 'US5324571083', JPM: 'US46625H1007', VISA: 'US92826C8394', COST: 'US22160K1051', KO: 'US1912161007', JNJ: 'US4781601046', NFLX: 'US64110L1061', ASML: 'NL0010273215', SAP: 'DE0007164600', LVMH: 'FR0000121014' };
