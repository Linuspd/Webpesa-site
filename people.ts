export type PresenceStatus = "Online" | "Offline";

export interface PersonProfile {
  index: number;
  flag: string;
  name: string;
  age: number;
  country: string;
  defaultStatus: PresenceStatus;
  rateLabel: string;
  avatar: string;
}

export interface ChatDurationOption {
  minutes: number;
  label: string;
  amount: number;
  amountLabel: string;
}

export const CHAT_DURATION_OPTIONS: ChatDurationOption[] = [
  { minutes: 1, label: "Dakika 1", amount: 5000, amountLabel: "TZS 5,000" },
  { minutes: 20, label: "Dakika 20", amount: 30000, amountLabel: "TZS 30,000" },
  { minutes: 30, label: "Dakika 30", amount: 50000, amountLabel: "TZS 50,000" },
  { minutes: 45, label: "Dakika 45", amount: 65000, amountLabel: "TZS 65,000" },
  { minutes: 60, label: "Saa moja", amount: 120000, amountLabel: "TZS 120,000" },
  { minutes: 120, label: "Masaa mawili", amount: 150000, amountLabel: "TZS 150,000" },
];

export const REWARD_BY_MINUTES: Record<number, number> = {
  1: 5000,
  20: 30000,
  30: 50000,
  45: 65000,
  60: 120000,
  120: 150000,
};

const RAW_PEOPLE: [string, string, number, string, PresenceStatus, string, string][] = [["🇬🇧", "James Wilson", 21, "England", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/1.jpg"], ["🇩🇪", "Daniel Smith", 28, "Germany", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/2.jpg"], ["🇫🇷", "William Carter", 35, "France", "Offline", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/3.jpg"], ["🇮🇹", "Michael Brown", 42, "Italy", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/4.jpg"], ["🇳🇱", "John Anderson", 26, "Netherlands", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/5.jpg"], ["🇳🇴", "Thomas Miller", 33, "Norway", "Offline", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/6.jpg"], ["🇪🇸", "David Johnson", 40, "Spain", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/7.jpg"], ["🇨🇦", "Robert Taylor", 24, "Canada", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/8.jpg"], ["🇮🇪", "Christopher Moore", 31, "Ireland", "Offline", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/9.jpg"], ["🇦🇺", "Matthew Davis", 38, "Australia", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/10.jpg"], ["🇸🇪", "Andrew Martin", 22, "Sweden", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/11.jpg"], ["🇩🇰", "Joseph Thompson", 29, "Denmark", "Offline", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/12.jpg"], ["🇨🇭", "Charles White", 36, "Switzerland", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/13.jpg"], ["🇦🇹", "Benjamin Harris", 43, "Austria", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/14.jpg"], ["🇵🇹", "Samuel Clark", 27, "Portugal", "Offline", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/15.jpg"], ["🇫🇮", "Henry Lewis", 34, "Finland", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/16.jpg"], ["🇳🇿", "Alexander Walker", 41, "New Zealand", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/17.jpg"], ["🇵🇱", "Jack Robinson", 25, "Poland", "Offline", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/18.jpg"], ["🇧🇪", "George Young", 32, "Belgium", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/19.jpg"], ["🇬🇷", "Edward Hall", 39, "Greece", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/20.jpg"], ["🇬🇧", "Oliver Allen", 23, "England", "Offline", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/21.jpg"], ["🇩🇪", "Lucas Wright", 30, "Germany", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/22.jpg"], ["🇫🇷", "Ethan King", 37, "France", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/23.jpg"], ["🇮🇹", "Noah Scott", 21, "Italy", "Offline", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/24.jpg"], ["🇳🇱", "Liam Green", 28, "Netherlands", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/25.jpg"], ["🇳🇴", "Nathan Baker", 35, "Norway", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/26.jpg"], ["🇪🇸", "Jacob Adams", 42, "Spain", "Offline", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/27.jpg"], ["🇨🇦", "Leo Nelson", 26, "Canada", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/28.jpg"], ["🇮🇪", "Oscar Parker", 33, "Ireland", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/29.jpg"], ["🇦🇺", "Arthur Cooper", 40, "Australia", "Offline", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/30.jpg"], ["🇸🇪", "Harry Richardson", 24, "Sweden", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/31.jpg"], ["🇩🇰", "Max Brooks", 31, "Denmark", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/32.jpg"], ["🇨🇭", "Dylan Morgan", 38, "Switzerland", "Offline", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/33.jpg"], ["🇦🇹", "Owen Bennett", 22, "Austria", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/34.jpg"], ["🇵🇹", "Mason Foster", 29, "Portugal", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/35.jpg"], ["🇫🇮", "Logan Collins", 36, "Finland", "Offline", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/36.jpg"], ["🇳🇿", "Isaac Mitchell", 43, "New Zealand", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/37.jpg"], ["🇵🇱", "Adam Ward", 27, "Poland", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/38.jpg"], ["🇧🇪", "Jason Hughes", 34, "Belgium", "Offline", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/39.jpg"], ["🇬🇷", "Eric Price", 41, "Greece", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/40.jpg"], ["🇬🇧", "Kevin Reed", 25, "England", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/41.jpg"], ["🇩🇪", "Brian Bailey", 32, "Germany", "Offline", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/42.jpg"], ["🇫🇷", "Steven Russell", 39, "France", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/43.jpg"], ["🇮🇹", "Justin Griffin", 23, "Italy", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/44.jpg"], ["🇳🇱", "Brandon Turner", 30, "Netherlands", "Offline", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/45.jpg"], ["🇳🇴", "Connor Phillips", 37, "Norway", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/46.jpg"], ["🇪🇸", "Joshua Evans", 21, "Spain", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/47.jpg"], ["🇨🇦", "Caleb Edwards", 28, "Canada", "Offline", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/48.jpg"], ["🇮🇪", "Aaron Morris", 35, "Ireland", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/49.jpg"], ["🇦🇺", "Zachary Murphy", 42, "Australia", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/50.jpg"], ["🇸🇪", "Cameron Hayes", 26, "Sweden", "Offline", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/51.jpg"], ["🇩🇰", "Tyler Bishop", 33, "Denmark", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/52.jpg"], ["🇨🇭", "Evan Coleman", 40, "Switzerland", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/53.jpg"], ["🇦🇹", "Cole Jenkins", 24, "Austria", "Offline", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/54.jpg"], ["🇵🇹", "Adrian Perry", 31, "Portugal", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/55.jpg"], ["🇫🇮", "Nicholas Powell", 38, "Finland", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/men/56.jpg"], ["🇳🇿", "Jonathan Long", 22, "New Zealand", "Offline", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/men/57.jpg"], ["🇵🇱", "Nicholas Patterson", 29, "Poland", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/men/58.jpg"], ["🇧🇪", "Patrick Henderson", 36, "Belgium", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/men/59.jpg"], ["🇬🇷", "Thomas Fisher", 43, "Greece", "Offline", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/men/60.jpg"], ["🇨🇦", "Emma Robinson", 21, "Canada", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/1.jpg"], ["🇮🇪", "Olivia Young", 26, "Ireland", "Offline", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/2.jpg"], ["🇦🇺", "Amelia Hall", 31, "Australia", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/3.jpg"], ["🇸🇪", "Sophia Allen", 36, "Sweden", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/4.jpg"], ["🇩🇰", "Emily Wright", 41, "Denmark", "Offline", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/5.jpg"], ["🇨🇭", "Grace King", 22, "Switzerland", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/6.jpg"], ["🇦🇹", "Charlotte Scott", 27, "Austria", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/7.jpg"], ["🇵🇹", "Lily Green", 32, "Portugal", "Offline", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/8.jpg"], ["🇫🇮", "Ava Baker", 37, "Finland", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/9.jpg"], ["🇳🇿", "Mia Adams", 42, "New Zealand", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/10.jpg"], ["🇵🇱", "Ella Nelson", 23, "Poland", "Offline", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/11.jpg"], ["🇧🇪", "Chloe Parker", 28, "Belgium", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/12.jpg"], ["🇬🇷", "Isabella Cooper", 33, "Greece", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/13.jpg"], ["🇬🇧", "Sophie Richardson", 38, "England", "Offline", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/14.jpg"], ["🇩🇪", "Jessica Brooks", 43, "Germany", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/15.jpg"], ["🇫🇷", "Hannah Morgan", 24, "France", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/16.jpg"], ["🇮🇹", "Lucy Bennett", 29, "Italy", "Offline", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/17.jpg"], ["🇳🇱", "Sarah Foster", 34, "Netherlands", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/18.jpg"], ["🇳🇴", "Anna Collins", 39, "Norway", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/19.jpg"], ["🇪🇸", "Megan Mitchell", 44, "Spain", "Offline", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/20.jpg"], ["🇨🇦", "Laura Ward", 25, "Canada", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/21.jpg"], ["🇮🇪", "Alice Hughes", 30, "Ireland", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/22.jpg"], ["🇦🇺", "Ruby Price", 35, "Australia", "Offline", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/23.jpg"], ["🇸🇪", "Ellie Reed", 40, "Sweden", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/24.jpg"], ["🇩🇰", "Katie Bailey", 21, "Denmark", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/25.jpg"], ["🇨🇭", "Rachel Russell", 26, "Switzerland", "Offline", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/26.jpg"], ["🇦🇹", "Natalie Griffin", 31, "Austria", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/27.jpg"], ["🇵🇹", "Victoria Turner", 36, "Portugal", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/28.jpg"], ["🇫🇮", "Claire Phillips", 41, "Finland", "Offline", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/29.jpg"], ["🇳🇿", "Zoe Evans", 22, "New Zealand", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/30.jpg"], ["🇵🇱", "Abigail Edwards", 27, "Poland", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/31.jpg"], ["🇧🇪", "Madison Morris", 32, "Belgium", "Offline", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/32.jpg"], ["🇬🇷", "Lily Murphy", 37, "Greece", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/33.jpg"], ["🇬🇧", "Eva Hayes", 42, "England", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/34.jpg"], ["🇩🇪", "Molly Bishop", 23, "Germany", "Offline", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/35.jpg"], ["🇫🇷", "Scarlett Coleman", 28, "France", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/36.jpg"], ["🇮🇹", "Isla Jenkins", 33, "Italy", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/37.jpg"], ["🇳🇱", "Amy Perry", 38, "Netherlands", "Offline", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/38.jpg"], ["🇳🇴", "Jessica Powell", 43, "Norway", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/39.jpg"], ["🇪🇸", "Rebecca Long", 24, "Spain", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/40.jpg"], ["🇨🇦", "Lauren Patterson", 29, "Canada", "Offline", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/41.jpg"], ["🇮🇪", "Nicole Henderson", 34, "Ireland", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/42.jpg"], ["🇦🇺", "Megan Fisher", 39, "Australia", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/43.jpg"], ["🇸🇪", "Samantha Wilson", 44, "Sweden", "Offline", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/44.jpg"], ["🇩🇰", "Brooke Smith", 25, "Denmark", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/45.jpg"], ["🇨🇭", "Daisy Carter", 30, "Switzerland", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/46.jpg"], ["🇦🇹", "Violet Brown", 35, "Austria", "Offline", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/47.jpg"], ["🇵🇹", "Rose Anderson", 40, "Portugal", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/48.jpg"], ["🇫🇮", "Phoebe Miller", 21, "Finland", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/49.jpg"], ["🇳🇿", "Naomi Johnson", 26, "New Zealand", "Offline", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/50.jpg"], ["🇵🇱", "Leah Taylor", 31, "Poland", "Online", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/51.jpg"], ["🇧🇪", "Maya Moore", 36, "Belgium", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/52.jpg"], ["🇬🇷", "Eliza Davis", 41, "Greece", "Offline", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/53.jpg"], ["🇬🇧", "Jasmine Martin", 22, "England", "Online", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/54.jpg"], ["🇩🇪", "Clara Thompson", 27, "Germany", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/55.jpg"], ["🇫🇷", "Julia White", 32, "France", "Offline", "Dakika 45 — TZS 65,000", "https://randomuser.me/api/portraits/women/56.jpg"], ["🇮🇹", "Eleanor Harris", 37, "Italy", "Online", "Saa moja — TZS 120,000", "https://randomuser.me/api/portraits/women/57.jpg"], ["🇳🇱", "Elizabeth Clark", 42, "Netherlands", "Online", "Masaa mawili — TZS 150,000", "https://randomuser.me/api/portraits/women/58.jpg"], ["🇳🇴", "Lillian Lewis", 23, "Norway", "Offline", "Dakika 20 — TZS 30,000", "https://randomuser.me/api/portraits/women/59.jpg"], ["🇪🇸", "Florence Walker", 28, "Spain", "Online", "Dakika 30 — TZS 50,000", "https://randomuser.me/api/portraits/women/60.jpg"]];

export const PEOPLE_POOL: PersonProfile[] = RAW_PEOPLE.map((p, index) => ({
  index,
  flag: p[0],
  name: p[1],
  age: p[2],
  country: p[3],
  defaultStatus: p[4],
  rateLabel: p[5],
  avatar: p[6],
}));

export interface LearnerChatProfile {
  focus: string;
  intro: string;
  replies: string[];
}

export const CHAT_PROFILES: LearnerChatProfile[] = [
 {focus:'salamu',intro:'Hi 😊! Nimekuwa nikitaka kujifunza Kiswahili cha kawaida. Leo ningependa tuanze na salamu zinazotumika na watu wa Tanzania.',replies:[
  'Nimejifunza “habari yako?” lakini nataka kujua kama kuna salamu nyingine ambazo marafiki hutumia kila siku.',
  'Kama nikisema “mambo vipi?” kwa mtu niliyemzoea, inaonekana kawaida au kuna wakati mwingine ni bora kutumia “habari yako?”',
  'Nataka kujifunza Kiswahili cha mazungumzo, si kutamka maneno tu. Unaweza kunisahihisha nikikosea?'
 ]},
 {focus:'zanzibar',intro:'Hello 😊! Zanzibar imenivutia sana. Ningependa kujifunza Kiswahili huku nikijua zaidi maisha na utamaduni wa visiwani.',replies:[
  'Ningependa kujua tofauti kidogo za Kiswahili unachokisikia Zanzibar na kile kinachozungumzwa Dar es Salaam.',
  'Stone Town inaonekana kuwa na historia ndefu sana. Ni sehemu gani ungependekeza nijue kwanza?',
  'Nataka kuelewa maisha ya kawaida Zanzibar, si mambo ya watalii pekee. Watu hupenda kufanya nini jioni?'
 ]},
 {focus:'chakula',intro:'Hi! 😊 Nimekuja kujifunza Kiswahili kupitia chakula cha Tanzania. Najua kidogo kuhusu ugali, lakini bado nina mengi ya kujifunza.',replies:[
  'Pilau ya Tanzania ina ladha gani inayotofautisha na pilau ninazojua? Na ni viungo gani muhimu?',
  'Nikitaka kuagiza chakula kwa Kiswahili, ni sentensi gani rahisi ninayoweza kutumia?',
  'Ningependa kujua tofauti ya chakula cha bara na kile cha pwani, hasa Zanzibar.'
 ]},
 {focus:'tamaduni',intro:'Habari 😊! Sitaki kujifunza lugha pekee; nataka kuelewa pia namna watu wanavyoishi na kuheshimiana Tanzania.',replies:[
  'Ni jambo gani la heshima ambalo mgeni anapaswa kujua akialikwa nyumbani kwa familia ya Kitanzania?',
  'Nimegundua lugha na utamaduni vinaenda pamoja. Ni msemo gani wa Kiswahili unaonyesha hilo vizuri?',
  'Ningependa kujua zaidi kuhusu jinsi watu hukaa pamoja na kuzungumza katika jamii.'
 ]},
 {focus:'stone-town',intro:'Hello 😊! Nimeona picha za Stone Town na nimevutiwa na milango na mitaa yake. Unaweza kunifundisha kuhusu historia yake huku nikijifunza Kiswahili?',replies:[
  'Kwa nini milango ya zamani ya Zanzibar ina michoro mingi hivyo? Ina maana ya kitamaduni?',
  'Nimesikia Stone Town ni sehemu ya urithi wa dunia. Ni nini hasa kinachoifanya iwe ya kipekee?',
  'Nataka kujifunza neno “baraza” na jinsi linavyohusiana na maisha ya watu wa Stone Town.'
 ]},
 {focus:'lugha',intro:'Hi 😊! Lengo langu ni kuweza kuzungumza Kiswahili bila kuogopa kukosea. Tafadhali nivumilie nikichanganya maneno.',replies:[
  'Nikiwa nasema “nimefurahi kukutana na wewe”, hiyo ni sentensi ya kawaida kwa mazungumzo?',
  'Ninapenda kujifunza kwa mifano. Unaweza kunipa sentensi moja halafu niijibu mwenyewe?',
  'Wakati mwingine ninajua neno lakini sijui jinsi ya kulitia kwenye sentensi. Hapo ndipo nataka msaada wako.'
 ]},
 {focus:'pwani',intro:'Hello 😊! Napenda sana historia ya pwani ya Afrika Mashariki. Ningependa kujifunza Kiswahili huku tukizungumzia maisha ya pwani.',replies:[
  'Kwa nini Kiswahili kimekuwa lugha muhimu sana katika pwani ya Afrika Mashariki?',
  'Ni vitu gani vya maisha ya pwani vinaonekana kwenye maneno au misemo ya Kiswahili?',
  'Ningependa kujua zaidi kuhusu biashara za zamani za Bahari ya Hindi bila kufanya mazungumzo ya darasani sana.'
 ]},
 {focus:'music',intro:'Habari 😊! Nimependa muziki wa Afrika Mashariki na nataka kuelewa maneno ya Kiswahili yanayotumika kwenye mazungumzo kuhusu muziki.',replies:[
  'Ni aina gani ya muziki ningesikia Tanzania ikiwa nataka kuelewa utamaduni wa sasa?',
  'Nataka kujua tofauti kati ya kuzungumza kuhusu muziki na kucheza muziki kwa maneno ya Kiswahili.',
  'Kuna msamiati gani rahisi wa Kiswahili unaohusiana na muziki na dansi?'
 ]},
 {focus:'dar',intro:'Hi! 😊 Ningependa kujifunza Kiswahili cha maisha ya mjini. Tuongelee Tanzania kama mtu anayeishi huko angeongea kawaida.',replies:[
  'Dar es Salaam inaonekana kuwa na mchanganyiko mkubwa wa watu. Hilo linaathirije matumizi ya Kiswahili?',
  'Ningependa kujua sehemu ambazo mtu anaweza kuona maisha ya kawaida ya Dar, si vivutio vya watalii tu.',
  'Ni maneno gani ya kawaida ya mjini ambayo mwanafunzi wa Kiswahili anapaswa kuyajua?'
 ]},
 {focus:'tanzania',intro:'Hello 😊! Tanzania ndiyo mada yangu leo. Nataka kujua watu, lugha, chakula na maisha ya kila siku huku nikifanya mazoezi ya Kiswahili.',replies:[
  'Tanzania ina mikoa na mazingira tofauti sana. Kiswahili hubaki kuwa daraja kati ya watu wa maeneo tofauti?',
  'Ningependa kujua tofauti kati ya maisha ya Dodoma na Dar es Salaam kwa mazungumzo ya kawaida.',
  'Kama ningekuja Tanzania kwa mara ya kwanza, ni mambo gani matatu ya kitamaduni ningefaa kujua?'
 ]},
 {focus:'zanzibar-food',intro:'Hi 😊! Nimependa kusikia kuhusu Zanzibar na chakula chake. Nataka tuzungumze kawaida huku ukinifundisha maneno mapya.',replies:[
  'Viungo vya Zanzibar vinajulikana sana. Ni viungo gani ningesikia majina yake mara nyingi?',
  'Ningependa kujifunza jinsi ya kuelezea ladha ya chakula kwa Kiswahili.',
  'Kuna chakula cha Zanzibar ambacho ungependekeza mtu ajaribu kwanza?'
 ]},
 {focus:'family',intro:'Habari 😊! Nataka kujifunza Kiswahili kupitia mazungumzo kuhusu familia na maisha ya kila siku Tanzania.',replies:[
  'Ni salamu gani zinazotumika unapokutana na mtu mkubwa katika familia?',
  'Nataka kujua namna ya kuzungumza kwa heshima bila kufanya Kiswahili changu kisikike cha ajabu.',
  'Ni maneno gani ya kawaida mtu hutumia kumjulia hali ndugu au rafiki?'
 ]},
 {focus:'travel',intro:'Hello! 😊 Nataka kujifunza Kiswahili cha msafiri, lakini pia nijue jinsi ya kuheshimu jamii ninapotembelea Tanzania.',replies:[
  'Nikifika sehemu mpya, ni sentensi gani ya Kiswahili inaweza kunisaidia kuanzisha mazungumzo kwa heshima?',
  'Nataka kujua jinsi ya kuuliza njia bila kutumia Kiingereza.',
  'Ni jambo gani mgeni anaweza kufanya bila kukusudia ambalo linaweza kuonekana si la heshima?'
 ]},
 {focus:'proverbs',intro:'Hi 😊! Nimevutiwa na methali za Kiswahili. Ningependa kujifunza maana yake badala ya kukariri maneno.',replies:[
  'Unaweza kunifundisha methali moja rahisi na kueleza inatumika katika hali gani?',
  'Ninapenda jinsi methali zinavyobeba hekima. Ni methali gani ungeanza nayo kwa mwanafunzi mpya?',
  'Je, methali hutumiwa sana kwenye mazungumzo ya kawaida au zaidi kwenye mazingira maalum?'
 ]},
 {focus:'baraza',intro:'Habari 😊! Leo nataka kuelewa maisha ya kijamii ya pwani. Nimeona neno “baraza” likitajwa kwenye historia ya Stone Town.',replies:[
  'Baraza lilikuwa na nafasi gani katika maisha ya kijamii ya Stone Town?',
  'Je, kukaa nje na kuzungumza na majirani ni sehemu muhimu ya maisha ya pwani?',
  'Ningependa kujua maneno ya Kiswahili yanayotumika wakati watu wanakaa pamoja na kupiga stori.'
 ]},
 {focus:'architecture',intro:'Hello 😊! Napenda majengo ya zamani ya Zanzibar. Nifundishe Kiswahili huku tukizungumza kuhusu usanifu wa Stone Town.',replies:[
  'Milango ya kuchonga ya Zanzibar ni maarufu sana. Ni nini kinachofanya iwe sehemu muhimu ya utamaduni?',
  'Nimeona mitaa ya Stone Town ni myembamba na yenye kujipinda. Kuna historia gani nyuma ya mpangilio huo?',
  'Nataka kujifunza maneno ya Kiswahili kama “mlango”, “ua”, “baraza” na “duka” kwa sentensi.'
 ]},
 {focus:'sea',intro:'Hi 😊! Bahari ya Hindi inanivutia. Ningependa kujifunza Kiswahili cha pwani na kuelewa historia ya watu waliokuwa wakisafiri baharini.',replies:[
  'Biashara za Bahari ya Hindi ziliathirije miji ya pwani na lugha ya Kiswahili?',
  'Nataka kuelewa kwa nini pwani ya Afrika Mashariki ina mchanganyiko wa tamaduni nyingi.',
  'Ni maneno gani ya Kiswahili yanayohusiana na bahari ambayo yanafaa kwa mwanafunzi?'
 ]},
 {focus:'daily-life',intro:'Habari 😊! Leo sitaki somo rasmi. Nataka tuongee kama watu wawili wanaokutana na wewe unirekebishe polepole.',replies:[
  'Ningependa kujua siku ya kawaida Tanzania huwa inaanzaje kwa watu wengi.',
  'Ni mazungumzo gani madogo watu hufanya wanapokutana njiani au dukani?',
  'Nataka kujifunza lugha inayosikika ya kawaida, hata kama wakati mwingine si rasmi kabisa.'
 ]},
 {focus:'respect',intro:'Hello 😊! Nataka kujifunza Kiswahili pamoja na namna ya kuwasiliana kwa heshima na watu wa Tanzania.',replies:[
  'Ni wakati gani ni bora kutumia “tafadhali”, na ni wakati gani sentensi inaweza kuwa rahisi bila neno hilo?',
  'Ningependa kujua jinsi ya kumuita mtu ninayemheshimu kwa Kiswahili.',
  'Kuna tofauti gani kati ya kuzungumza na rafiki na kuzungumza na mtu mkubwa?'
 ]},
 {focus:'swahili-coast',intro:'Hi 😊! Nimeanza kugundua kuwa Kiswahili kina historia ndefu ya pwani. Nataka kujifunza lugha kupitia historia hiyo.',replies:[
  'Kwa nini Kiswahili kina maneno yenye asili tofauti lakini bado kinaonekana kuwa lugha moja?',
  'Ningependa kuelewa zaidi kuhusu mchanganyiko wa tamaduni za pwani bila ku-generalize watu wote.',
  'Tunaweza kufanya mazoezi ambapo unanipa sentensi ya Kiswahili, mimi najibu, halafu unisahihisha?'
 ]},
 {focus:'tourism',intro:'Habari 😊! Mimi napenda kusafiri lakini sitaki kuangalia Tanzania kama sehemu ya safari tu. Nataka kuelewa watu na utamaduni.',replies:[
  'Ni uzoefu gani wa kitamaduni ungependekeza ambao unaruhusu mtu kujifunza kutoka kwa jamii kwa heshima?',
  'Ningependa kujua jinsi chakula, muziki na historia vinavyoungana kwenye uzoefu wa Tanzania.',
  'Nikitaka kuzungumza na mwenyeji kwa Kiswahili, ni mada gani rahisi inaweza kuanzisha stori nzuri?'
 ]},
 {focus:'islands',intro:'Hello 😊! Nataka kujua zaidi kuhusu visiwa vya Zanzibar na maisha ya watu wake huku nikijifunza Kiswahili.',replies:[
  'Unguja na Pemba zina tofauti gani ambazo mgeni anaweza kuziona katika maisha ya kawaida?',
  'Ningependa kujua kuhusu maisha ya pwani, uvuvi na chakula bila kuzungumza tu kuhusu hoteli.',
  'Ni neno gani la Kiswahili la pwani ambalo ungependa mgeni alijue?'
 ]},
 {focus:'history',intro:'Hi 😊! Historia ya Tanzania inanivutia, hasa jinsi historia inavyoonekana kwenye lugha na miji.',replies:[
  'Stone Town inaonekana kama mahali ambapo historia ya Afrika, Arabia, India na Ulaya ilikutana. Hilo linaonekana vipi leo?',
  'Nataka kujifunza historia lakini kwa Kiswahili rahisi ili nisome na kuzungumza kwa wakati mmoja.',
  'Ni eneo gani la Tanzania ungependekeza kwa mtu anayependa historia ya jamii?'
 ]},
 {focus:'swahili-phrases',intro:'Habari 😊! Nipe changamoto kidogo. Nataka kujifunza misemo ya Kiswahili ambayo mtu hutumia kweli kwenye mazungumzo.',replies:[
  'Nataka kujua tofauti ya “sawa”, “poa” na “safi” katika mazungumzo ya kawaida.',
  'Ni msemo gani wa kirafiki unaweza kunifanya nisikike kawaida zaidi nikizungumza Kiswahili?',
  'Ninapenda kujifunza kwa hali halisi. Tuigize mazungumzo ya dukani au sokoni?'
 ]},
 {focus:'market',intro:'Hello 😊! Nataka kujifunza Kiswahili cha sokoni na madukani, pamoja na namna ya kuzungumza kwa heshima.',replies:[
  'Nikitaka kuuliza bei kwa Kiswahili, ni sentensi gani ya kawaida kabisa?',
  'Kuna maneno gani ambayo muuzaji anaweza kutumia na mwanafunzi wa Kiswahili akashindwa kuelewa?',
  'Tunaweza kuigiza mimi ni mteja na wewe unaniambia bei kwa Kiswahili?'
 ]},
 {focus:'coffee',intro:'Hi 😊! Nimesikia sana kuhusu kahawa na vinywaji vya Tanzania. Ningependa kujifunza maneno ya mazungumzo yanayohusiana navyo.',replies:[
  'Tanzania ina maeneo gani yanayojulikana kwa kahawa, na ningewezaje kuuliza kuhusu aina yake kwa Kiswahili?',
  'Nataka kujua jinsi watu wanavyokaa na kuzungumza kwenye sehemu za kahawa au mikahawa.',
  'Ni sentensi gani rahisi ya kuagiza kinywaji bila kutumia Kiingereza?'
 ]},
 {focus:'coastal-food',intro:'Habari 😊! Napenda vyakula vya pwani. Nifundishe Kiswahili huku tukizungumzia ladha, viungo na mila za chakula.',replies:[
  'Kwa nini vyakula vya pwani vina viungo vingi? Kuna historia gani nyuma yake?',
  'Nataka kujua maneno ya kuelezea chakula kitamu kwa Kiswahili bila kusema tu “kitamu”.',
  'Ni chakula gani ungependekeza nijaribu Zanzibar kama napenda samaki na viungo?'
 ]},
 {focus:'community',intro:'Hello 😊! Nataka kujua namna jamii zinavyoshirikiana Tanzania na kujifunza Kiswahili kupitia mazungumzo hayo.',replies:[
  'Ni shughuli gani za kijamii zinazoleta watu pamoja katika maeneo ya Tanzania?',
  'Ningependa kuelewa kwa nini salamu na kuuliza hali vina nafasi kubwa kwenye mazungumzo.',
  'Tamaduni zinatofautiana kati ya maeneo, lakini ni mambo gani yanaweza kuwa ya kawaida kwa Watanzania wengi?'
 ]},
 {focus:'learn-correct',intro:'Hi 😊! Tafadhali kuwa mwalimu wangu wa Kiswahili leo. Nataka nijifunze kwa kujaribu, kukosea na kusahihishwa.',replies:[
  'Ninaweza kuandika sentensi na wewe uniambie sehemu moja tu ya kurekebisha ili nijifunze?',
  'Nataka usinijibu kwa Kiingereza kila mara. Tumia Kiswahili rahisi halafu nieleweshe nikikwama.',
  'Ninapenda mazungumzo ya kawaida kwa sababu nikifanya makosa hapo ndipo ninajifunza.'
 ]},
 {focus:'culture-mix',intro:'Habari 😊! Nimevutiwa na namna pwani ya Tanzania ilivyokutana na watu kutoka maeneo mbalimbali. Nataka kuelewa hilo kwa mazungumzo ya kawaida.',replies:[
  'Stone Town inaonyesha mchanganyiko wa tamaduni za Afrika, Arabia, India na Ulaya. Hilo linaonekana kwenye majengo na maisha ya mji.',
  'Nataka kujifunza kuhusu mchanganyiko wa tamaduni bila kudhani kwamba kila mtu Zanzibar ana maisha au utamaduni mmoja.',
  'Ni sehemu gani ya utamaduni wa pwani ungependa mgeni aielewe kwa undani zaidi?'
 ]},
 {focus:'future-travel',intro:'Hello 😊! Labda siku moja nitasafiri Tanzania. Kwa sasa nataka kujiandaa kwa kujifunza Kiswahili na kujua namna ya kuzungumza na wenyeji.',replies:[
  'Nataka nikifika Tanzania niweze kusalimia, kuuliza swali na kuendelea na stori bila kuogopa.',
  'Ni mada gani ungependa tuifanye leo ili nijifunze maneno nitakayatumia kweli nikisafiri?',
  'Ningependa kujifunza pia maneno ya heshima kwa sababu sitaki kuonekana mkorofi bila kukusudia.'
 ]},
 {focus:'food-culture',intro:'Hi 😊! Nimegundua chakula kinaweza kuwa njia nzuri ya kujifunza utamaduni. Tuongee kuhusu Tanzania huku nikijifunza Kiswahili.',replies:[
  'Chakula kinaonyesha historia ya watu kwa njia gani? Ningependa kuelewa hilo kupitia vyakula vya pwani.',
  'Nataka kujifunza maneno ya kupika kwa Kiswahili, kama kuchemsha, kukaanga na kuchanganya.',
  'Tunaweza kuzungumzia chakula kimoja cha Tanzania na wewe unifundishe maneno matano mapya?'
 ]}
];

export interface ReviewItem {
  initial: string;
  name: string;
  city: string;
  comment: string;
  stars: string;
}

const RAW_REVIEWS: [string, string, string, string, string][] = [["A", "Amina Hassan", "Dar es Salaam", "Nimepata dakika 30 nikaipwa TZS 50,000 bila usumbufu. Site ni ya uhakika kabisa.", "★★★★★"], ["J", "Joseph Mwakalinga", "Mbeya", "Wamenionyesha vizuri, huduma ni nzuri kabisa na rahisi. Najipendeleza kwa kila mtu.", "★★★★★"], ["N", "Neema Kimaro", "Arusha", "Wazungu wanaongea vizuri na wanajibu kwa haraka. Huduma kwa wateja ni wepesi kujibu.", "★★★★☆"], ["B", "Baraka Msigwa", "Dodoma", "WebPesa imenisaidia kupata kipato cha ziada kila siku nikiwa nyumbani. Asante sana.", "★★★★★"], ["S", "Sarah Mollel", "Moshi", "Nilitoa pesa yangu kupitia M-Pesa ndani ya dakika chache. Ni hamani ya kuaminika.", "★★★★★"], ["E", "Emmanuel Chuwa", "Mwanza", "Mfumo ni rahisi kutumia hata kwenye simu ndogo. Nashauri uongeze wazungu zaidi online.", "★★★★☆"]];

export const USER_REVIEWS: ReviewItem[] = RAW_REVIEWS.map((r) => ({
  initial: r[0],
  name: r[1],
  city: r[2],
  comment: r[3],
  stars: r[4],
}));
