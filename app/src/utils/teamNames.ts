import { League } from '../types/wager';

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[.'’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const PRO_LEAGUES = new Set<League>(['NBA', 'NFL', 'NHL', 'MLB']);

/**
 * Multi-word pro nicknames that must never be split to just their last word
 * (e.g., "Columbus Blue Jackets" -> "Blue Jackets", not "Jackets").
 */
const PRO_MULTI_WORD_NICKNAMES: Record<string, string> = {
  'portland trail blazers': 'Trail Blazers',
  'columbus blue jackets': 'Blue Jackets',
  'detroit red wings': 'Red Wings',
  'toronto maple leafs': 'Maple Leafs',
  'vegas golden knights': 'Golden Knights',
  'boston red sox': 'Red Sox',
  'chicago white sox': 'White Sox',
  'toronto blue jays': 'Blue Jays',
};

/**
 * Explicit short display names for NCAAB / NCAAF schools.
 * Keeps names descriptive yet compact (<= ~14 chars) for the 430px board.
 */
const COLLEGE_SHORT_NAMES: Record<string, string> = {
  'abilene christian': 'Abilene Chr',
  'alabama a and m': 'Alabama A&M',
  'alabama state': 'Alabama St',
  'alcorn state': 'Alcorn St',
  'american university': 'American',
  'appalachian state': 'App State',
  'arizona state': 'Arizona St',
  'bethune cookman': 'Bethune-Cook',
  'boise state': 'Boise St',
  'boston college': 'Boston Coll',
  'boston university': 'Boston U',
  'cal poly': 'Cal Poly',
  'cal state bakersfield': 'CS Bakersfield',
  'cal state fullerton': 'CS Fullerton',
  'cal state northridge': 'CS Northridge',
  'california': 'Cal',
  'california baptist': 'Cal Baptist',
  'central connecticut': 'Central Conn',
  'charleston southern': 'Charleston So',
  'chicago state': 'Chicago St',
  'cleveland state': 'Cleveland St',
  'coastal carolina': 'Coastal Car',
  'colorado state': 'Colorado St',
  'connecticut': 'UConn',
  'coppin state': 'Coppin St',
  'detroit mercy': 'Detroit Mercy',
  'east tennessee state': 'ETSU',
  'east texas a and m': 'E. Texas A&M',
  'eastern kentucky': 'E. Kentucky',
  'eastern washington': 'E. Wash',
  'fairleigh dickinson': 'FDU',
  'florida a and m': 'Florida A&M',
  'florida atlantic': 'FAU',
  'florida gulf coast': 'FGCU',
  'florida international': 'FIU',
  'florida state': 'Florida St',
  'fresno state': 'Fresno St',
  'gardner webb': 'Gardner-Webb',
  'george mason': 'George Mason',
  'george washington': 'G. Washington',
  'georgia southern': 'Ga Southern',
  'georgia tech': 'Georgia Tech',
  'houston christian': 'Houston Chr',
  'idaho state': 'Idaho St',
  'illinois state': 'Illinois St',
  'incarnate word': 'UIW',
  'iowa state': 'Iowa St',
  'iu indianapolis': 'IU Indy',
  'jackson state': 'Jackson St',
  'jacksonville state': 'Jax State',
  'james madison': 'James Madison',
  'kansas city': 'Kansas City',
  'kansas state': 'Kansas St',
  'kent state': 'Kent St',
  'long beach state': 'Long Beach St',
  'long island university': 'LIU',
  'louisiana tech': 'LA Tech',
  'loyola chicago': 'Loyola Chi',
  'loyola maryland': 'Loyola MD',
  'loyola marymount': 'LMU',
  'miami florida': 'Miami (FL)',
  'miami ohio': 'Miami (OH)',
  'michigan state': 'Michigan St',
  'middle tennessee': 'Mid Tenn',
  'mississippi state': 'Miss State',
  'missouri state': 'Missouri St',
  'montana state': 'Montana St',
  'new hampshire': 'N. Hampshire',
  'new haven': 'New Haven',
  'new mexico': 'New Mexico',
  'new orleans': 'New Orleans',
  'norfolk state': 'Norfolk St',
  'north alabama': 'N. Alabama',
  'north carolina': 'UNC',
  'north carolina a and t': 'NC A&T',
  'north carolina central': 'NC Central',
  'north carolina state': 'NC State',
  'north dakota': 'N. Dakota',
  'north dakota state': 'N. Dakota St',
  'north florida': 'N. Florida',
  'north texas': 'North Texas',
  'northern arizona': 'N. Arizona',
  'northern illinois': 'N. Illinois',
  'northern iowa': 'N. Iowa',
  'northern kentucky': 'N. Kentucky',
  'northwestern': 'Northwestern',
  'northwestern state': 'NW State',
  'oklahoma state': 'Oklahoma St',
  'oregon state': 'Oregon St',
  'penn state': 'Penn St',
  'pennsylvania': 'Penn',
  'portland state': 'Portland St',
  'prairie view a and m': 'Prairie View',
  'purdue fort wayne': 'Purdue FW',
  'queens university': 'Queens',
  'sacramento state': 'Sac State',
  'saint josephs': "St. Joseph's",
  'saint louis': 'Saint Louis',
  'saint marys': "St. Mary's",
  'san diego': 'San Diego',
  'san diego state': 'San Diego St',
  'san francisco': 'San Fran',
  'san jose state': 'San Jose St',
  'santa clara': 'Santa Clara',
  'seattle u': 'Seattle U',
  'siu edwardsville': 'SIUE',
  'south carolina': 'S. Carolina',
  'south carolina state': 'SC State',
  'south carolina upstate': 'USC Upstate',
  'south dakota state': 'S. Dakota St',
  'south florida': 'South Florida',
  'southeastern louisiana': 'SE Louisiana',
  'southern illinois': 'S. Illinois',
  'southern mississippi': 'Southern Miss',
  'southern utah': 'S. Utah',
  'st thomas minnesota': 'St. Thomas',
  'stephen f austin': 'SFA',
  'tarleton state': 'Tarleton St',
  'tennessee tech': 'Tenn Tech',
  'texas a and m': 'Texas A&M',
  'texas a and m corpus christi': 'TAMU-CC',
  'texas southern': 'TX Southern',
  'texas state': 'Texas St',
  'texas tech': 'Texas Tech',
  'uc santa barbara': 'UCSB',
  'uc san diego': 'UC San Diego',
  'uc riverside': 'UC Riverside',
  'umass lowell': 'UMass Lowell',
  'unc asheville': 'UNC Asheville',
  'ut martin': 'UT Martin',
  'ut rio grande valley': 'UTRGV',
  'utah state': 'Utah St',
  'utah tech': 'Utah Tech',
  'virginia tech': 'Virginia Tech',
  'washington state': 'Wash State',
  'west florida': 'W. Florida',
  'west georgia': 'W. Georgia',
  'west virginia': 'W. Virginia',
  'western carolina': 'W. Carolina',
  'western kentucky': 'W. Kentucky',
  'western michigan': 'W. Michigan',
  'wichita state': 'Wichita St',
  'william and mary': 'Wm & Mary',
  'wright state': 'Wright St',
};

const PRO_ABBRS: Record<string, string> = {
  // NBA
  'atlanta hawks': 'ATL',
  'boston celtics': 'BOS',
  'brooklyn nets': 'BKN',
  'charlotte hornets': 'CHA',
  'chicago bulls': 'CHI',
  'cleveland cavaliers': 'CLE',
  'dallas mavericks': 'DAL',
  'denver nuggets': 'DEN',
  'detroit pistons': 'DET',
  'golden state warriors': 'GSW',
  'houston rockets': 'HOU',
  'indiana pacers': 'IND',
  'los angeles clippers': 'LAC',
  'los angeles lakers': 'LAL',
  'memphis grizzlies': 'MEM',
  'miami heat': 'MIA',
  'milwaukee bucks': 'MIL',
  'minnesota timberwolves': 'MIN',
  'new orleans pelicans': 'NOP',
  'new york knicks': 'NYK',
  'oklahoma city thunder': 'OKC',
  'orlando magic': 'ORL',
  'philadelphia 76ers': 'PHI',
  'phoenix suns': 'PHX',
  'portland trail blazers': 'POR',
  'sacramento kings': 'SAC',
  'san antonio spurs': 'SAS',
  'toronto raptors': 'TOR',
  'utah jazz': 'UTA',
  'washington wizards': 'WAS',
  // NHL
  'anaheim ducks': 'ANA',
  'boston bruins': 'BOS',
  'buffalo sabres': 'BUF',
  'calgary flames': 'CGY',
  'carolina hurricanes': 'CAR',
  'chicago blackhawks': 'CHI',
  'colorado avalanche': 'COL',
  'columbus blue jackets': 'CBJ',
  'dallas stars': 'DAL',
  'detroit red wings': 'DET',
  'edmonton oilers': 'EDM',
  'florida panthers': 'FLA',
  'los angeles kings': 'LAK',
  'minnesota wild': 'MIN',
  'montreal canadiens': 'MTL',
  'nashville predators': 'NSH',
  'new jersey devils': 'NJD',
  'new york islanders': 'NYI',
  'new york rangers': 'NYR',
  'ottawa senators': 'OTT',
  'philadelphia flyers': 'PHI',
  'pittsburgh penguins': 'PIT',
  'san jose sharks': 'SJS',
  'seattle kraken': 'SEA',
  'st louis blues': 'STL',
  'tampa bay lightning': 'TBL',
  'toronto maple leafs': 'TOR',
  'utah mammoth': 'UTA',
  'utah hockey club': 'UTA',
  'vancouver canucks': 'VAN',
  'vegas golden knights': 'VGK',
  'washington capitals': 'WSH',
  'winnipeg jets': 'WPG',
  // NFL
  'arizona cardinals': 'ARI',
  'atlanta falcons': 'ATL',
  'baltimore ravens': 'BAL',
  'buffalo bills': 'BUF',
  'carolina panthers': 'CAR',
  'chicago bears': 'CHI',
  'cincinnati bengals': 'CIN',
  'cleveland browns': 'CLE',
  'dallas cowboys': 'DAL',
  'denver broncos': 'DEN',
  'detroit lions': 'DET',
  'green bay packers': 'GB',
  'houston texans': 'HOU',
  'indianapolis colts': 'IND',
  'jacksonville jaguars': 'JAX',
  'kansas city chiefs': 'KC',
  'las vegas raiders': 'LV',
  'los angeles chargers': 'LAC',
  'los angeles rams': 'LAR',
  'miami dolphins': 'MIA',
  'minnesota vikings': 'MIN',
  'new england patriots': 'NE',
  'new orleans saints': 'NO',
  'new york giants': 'NYG',
  'new york jets': 'NYJ',
  'philadelphia eagles': 'PHI',
  'pittsburgh steelers': 'PIT',
  'san francisco 49ers': 'SF',
  'seattle seahawks': 'SEA',
  'tampa bay buccaneers': 'TB',
  'tennessee titans': 'TEN',
  'washington commanders': 'WAS',
  // MLB
  'arizona diamondbacks': 'ARI',
  'atlanta braves': 'ATL',
  'baltimore orioles': 'BAL',
  'boston red sox': 'BOS',
  'chicago cubs': 'CHC',
  'chicago white sox': 'CWS',
  'cincinnati reds': 'CIN',
  'cleveland guardians': 'CLE',
  'colorado rockies': 'COL',
  'detroit tigers': 'DET',
  'houston astros': 'HOU',
  'kansas city royals': 'KC',
  'los angeles angels': 'LAA',
  'los angeles dodgers': 'LAD',
  'miami marlins': 'MIA',
  'milwaukee brewers': 'MIL',
  'minnesota twins': 'MIN',
  'new york mets': 'NYM',
  'new york yankees': 'NYY',
  'oakland athletics': 'ATH',
  'sacramento athletics': 'ATH',
  'philadelphia phillies': 'PHI',
  'pittsburgh pirates': 'PIT',
  'san diego padres': 'SD',
  'san francisco giants': 'SF',
  'seattle mariners': 'SEA',
  'st louis cardinals': 'STL',
  'tampa bay rays': 'TB',
  'texas rangers': 'TEX',
  'toronto blue jays': 'TOR',
  'washington nationals': 'WAS',
};

const COLLEGE_ABBRS: Record<string, string> = {
  'appalachian state': 'APP',
  'arizona state': 'ASU',
  'alabama state': 'ALST',
  'alcorn state': 'ALCN',
  'boise state': 'BSU',
  'boston college': 'BC',
  'boston university': 'BU',
  'byu': 'BYU',
  'cal state bakersfield': 'CSUB',
  'cal state fullerton': 'CSUF',
  'cal state northridge': 'CSUN',
  'chicago state': 'CHST',
  'cleveland state': 'CSU',
  'coastal carolina': 'CCU',
  'colorado state': 'CSU',
  'connecticut': 'CONN',
  'coppin state': 'COPP',
  'east tennessee state': 'ETSU',
  'east texas a and m': 'ETAM',
  'florida atlantic': 'FAU',
  'florida gulf coast': 'FGCU',
  'florida international': 'FIU',
  'florida state': 'FSU',
  'fresno state': 'FRES',
  'george washington': 'GW',
  'georgia southern': 'GASO',
  'georgia tech': 'GT',
  'idaho state': 'IDST',
  'illinois state': 'ILST',
  'incarnate word': 'UIW',
  'iowa state': 'ISU',
  'jackson state': 'JKST',
  'jacksonville state': 'JVST',
  'james madison': 'JMU',
  'kansas state': 'KSU',
  'kent state': 'KENT',
  'long beach state': 'LBSU',
  'long island university': 'LIU',
  'louisiana tech': 'LT',
  'loyola marymount': 'LMU',
  'miami florida': 'MIA',
  'miami ohio': 'M-OH',
  'michigan state': 'MSU',
  'middle tennessee': 'MTSU',
  'mississippi state': 'MSST',
  'missouri state': 'MOST',
  'montana state': 'MTST',
  'new mexico': 'UNM',
  'new orleans': 'UNO',
  'norfolk state': 'NORF',
  'north carolina': 'UNC',
  'north carolina a and t': 'NCAT',
  'north carolina central': 'NCCU',
  'north carolina state': 'NCST',
  'north dakota state': 'NDSU',
  'northern illinois': 'NIU',
  'northwestern state': 'NWST',
  'notre dame': 'ND',
  'oklahoma state': 'OKST',
  'oregon state': 'ORST',
  'penn state': 'PSU',
  'portland state': 'PRST',
  'sacramento state': 'SAC',
  'san diego state': 'SDSU',
  'san jose state': 'SJSU',
  'siu edwardsville': 'SIUE',
  'south carolina': 'SC',
  'south carolina state': 'SCST',
  'south carolina upstate': 'UPST',
  'south dakota state': 'SDST',
  'south florida': 'USF',
  'southern mississippi': 'USM',
  'st thomas minnesota': 'STMN',
  'stephen f austin': 'SFA',
  'tarleton state': 'TAR',
  'texas a and m': 'TAMU',
  'texas a and m corpus christi': 'AMCC',
  'texas state': 'TXST',
  'texas tech': 'TTU',
  'uc santa barbara': 'UCSB',
  'ut rio grande valley': 'UTRG',
  'utah state': 'USU',
  'virginia tech': 'VT',
  'vmi': 'VMI',
  'washington state': 'WSU',
  'west virginia': 'WVU',
  'western kentucky': 'WKU',
  'western michigan': 'WMU',
  'wichita state': 'WICH',
  'william and mary': 'W&M',
  'wright state': 'WRST',
};

export function deriveShortTeamName(fullName: string, league?: League): string {
  const trimmed = (fullName || '').trim();
  if (!trimmed) return 'TBD';

  const key = normalizeKey(trimmed);

  // 1. Preserve multi-word pro nicknames (e.g. Blue Jackets, Red Wings, Maple Leafs)
  if (PRO_MULTI_WORD_NICKNAMES[key]) {
    return PRO_MULTI_WORD_NICKNAMES[key];
  }

  // 2. Explicit college short names (e.g. App State, Texas St, Miami (OH))
  const isCollege = league === 'NCAAB' || league === 'NCAAF';
  if (isCollege || !PRO_LEAGUES.has(league as League)) {
    if (COLLEGE_SHORT_NAMES[key]) {
      return COLLEGE_SHORT_NAMES[key];
    }
  }

  // 3. Pro leagues: strip city/location prefix and keep the mascot
  if (league && PRO_LEAGUES.has(league)) {
    const parts = trimmed.split(/\s+/);
    return parts.length > 1 ? parts[parts.length - 1] : trimmed;
  }

  // 4. College fallback: never collapse a school name down to just "State" / last word
  if (isCollege) {
    let cleaned = trimmed.replace(/\s+University$/i, '').trim();
    if (cleaned.length > 12) {
      cleaned = cleaned.replace(/\s+State$/i, ' St');
    }
    return cleaned;
  }

  // 5. Unknown league (e.g. UFC fighter name): keep last word
  const parts = trimmed.split(/\s+/);
  return parts.length > 1 ? parts[parts.length - 1] : trimmed;
}

export function deriveTeamAbbr(
  fullName: string,
  providedAbbr?: string | null,
  league?: League
): string {
  if (providedAbbr && providedAbbr.trim().length > 0) {
    return providedAbbr.trim().toUpperCase().slice(0, 4);
  }

  const trimmed = (fullName || '').trim();
  if (!trimmed) return 'TBD';

  const key = normalizeKey(trimmed);
  if (PRO_ABBRS[key]) {
    return PRO_ABBRS[key];
  }
  if (COLLEGE_ABBRS[key]) {
    return COLLEGE_ABBRS[key];
  }

  const isCollege = league === 'NCAAB' || league === 'NCAAF';
  if (isCollege) {
    const cleaned = trimmed.replace(/[^A-Za-z0-9\s]/g, '').trim();
    const parts = cleaned.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      if (parts[parts.length - 1].toLowerCase() === 'state') {
        return `${parts[0].slice(0, 2)}${parts.length > 2 ? parts[1][0] : ''}S`
          .toUpperCase()
          .slice(0, 4);
      }
      return parts
        .map((p) => p[0])
        .join('')
        .toUpperCase()
        .slice(0, 4);
    }
    return cleaned.toUpperCase().slice(0, 4) || 'TBD';
  }

  const short = deriveShortTeamName(fullName, league);
  return short.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3) || 'TBD';
}
