import { League } from '../types/wager';

export type TeamColorPair = [string, string];

interface TeamColorEntry {
  colors: TeamColorPair;
  aliases: string[];
  abbrs?: string[];
}

function normalizeTeamToken(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[.'’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const NFL_TEAMS: TeamColorEntry[] = [
  { colors: ['#97233F', '#FFB612'], aliases: ['arizona cardinals', 'cardinals', 'arizona'], abbrs: ['ARI'] },
  { colors: ['#A71930', '#000000'], aliases: ['atlanta falcons', 'falcons', 'atlanta'], abbrs: ['ATL'] },
  { colors: ['#241773', '#9E7C0C'], aliases: ['baltimore ravens', 'ravens', 'baltimore'], abbrs: ['BAL'] },
  { colors: ['#00338D', '#C60C30'], aliases: ['buffalo bills', 'bills', 'buffalo'], abbrs: ['BUF'] },
  { colors: ['#0085CA', '#101820'], aliases: ['carolina panthers', 'panthers', 'carolina'], abbrs: ['CAR'] },
  { colors: ['#0B162A', '#C83803'], aliases: ['chicago bears', 'bears', 'chicago'], abbrs: ['CHI'] },
  { colors: ['#FB4F14', '#000000'], aliases: ['cincinnati bengals', 'bengals', 'cincinnati'], abbrs: ['CIN'] },
  { colors: ['#311D00', '#FF3C00'], aliases: ['cleveland browns', 'browns', 'cleveland'], abbrs: ['CLE'] },
  { colors: ['#003594', '#869397'], aliases: ['dallas cowboys', 'cowboys', 'dallas'], abbrs: ['DAL'] },
  { colors: ['#FB4F14', '#002244'], aliases: ['denver broncos', 'broncos', 'denver'], abbrs: ['DEN'] },
  { colors: ['#0076B6', '#B0B7BC'], aliases: ['detroit lions', 'lions', 'detroit'], abbrs: ['DET'] },
  { colors: ['#203731', '#FFB612'], aliases: ['green bay packers', 'packers', 'green bay'], abbrs: ['GB'] },
  { colors: ['#03202F', '#A71930'], aliases: ['houston texans', 'texans', 'houston'], abbrs: ['HOU'] },
  { colors: ['#002C5F', '#A2AAAD'], aliases: ['indianapolis colts', 'colts', 'indianapolis'], abbrs: ['IND'] },
  { colors: ['#006778', '#D7A22A'], aliases: ['jacksonville jaguars', 'jaguars', 'jacksonville'], abbrs: ['JAX', 'JAC'] },
  { colors: ['#E31837', '#FFB81C'], aliases: ['kansas city chiefs', 'chiefs', 'kansas city'], abbrs: ['KC'] },
  { colors: ['#000000', '#A5ACAF'], aliases: ['las vegas raiders', 'oakland raiders', 'raiders', 'las vegas'], abbrs: ['LV', 'OAK'] },
  { colors: ['#0080C6', '#FFC20E'], aliases: ['los angeles chargers', 'la chargers', 'chargers'], abbrs: ['LAC'] },
  { colors: ['#003594', '#FFA300'], aliases: ['los angeles rams', 'la rams', 'rams'], abbrs: ['LAR', 'LA'] },
  { colors: ['#008E97', '#FC4C02'], aliases: ['miami dolphins', 'dolphins', 'miami'], abbrs: ['MIA'] },
  { colors: ['#4F2683', '#FFC62F'], aliases: ['minnesota vikings', 'vikings', 'minnesota'], abbrs: ['MIN'] },
  { colors: ['#002244', '#C60C30'], aliases: ['new england patriots', 'patriots', 'new england'], abbrs: ['NE'] },
  { colors: ['#D3BC8D', '#101820'], aliases: ['new orleans saints', 'saints', 'new orleans'], abbrs: ['NO'] },
  { colors: ['#0B2265', '#A71930'], aliases: ['new york giants', 'ny giants', 'giants'], abbrs: ['NYG'] },
  { colors: ['#125740', '#FFFFFF'], aliases: ['new york jets', 'ny jets', 'jets'], abbrs: ['NYJ'] },
  { colors: ['#004C54', '#A5ACAF'], aliases: ['philadelphia eagles', 'eagles', 'philadelphia'], abbrs: ['PHI'] },
  { colors: ['#FFB612', '#101820'], aliases: ['pittsburgh steelers', 'steelers', 'pittsburgh'], abbrs: ['PIT'] },
  { colors: ['#AA0000', '#B3995D'], aliases: ['san francisco 49ers', '49ers', 'niners', 'san francisco'], abbrs: ['SF'] },
  { colors: ['#002244', '#69BE28'], aliases: ['seattle seahawks', 'seahawks', 'seattle'], abbrs: ['SEA'] },
  { colors: ['#D50A0A', '#34302B'], aliases: ['tampa bay buccaneers', 'buccaneers', 'bucs', 'tampa bay'], abbrs: ['TB'] },
  { colors: ['#0C2340', '#4B92DB'], aliases: ['tennessee titans', 'titans', 'tennessee'], abbrs: ['TEN'] },
  { colors: ['#5A1414', '#FFB612'], aliases: ['washington commanders', 'commanders', 'washington'], abbrs: ['WAS', 'WSH'] },
];

const NBA_TEAMS: TeamColorEntry[] = [
  { colors: ['#E03A3E', '#C1D32F'], aliases: ['atlanta hawks', 'hawks', 'atlanta'], abbrs: ['ATL'] },
  { colors: ['#007A33', '#BA9653'], aliases: ['boston celtics', 'celtics', 'boston'], abbrs: ['BOS'] },
  { colors: ['#000000', '#FFFFFF'], aliases: ['brooklyn nets', 'nets', 'brooklyn'], abbrs: ['BKN', 'BRK'] },
  { colors: ['#1D1160', '#00788C'], aliases: ['charlotte hornets', 'hornets', 'charlotte'], abbrs: ['CHA'] },
  { colors: ['#CE1141', '#000000'], aliases: ['chicago bulls', 'bulls', 'chicago'], abbrs: ['CHI'] },
  { colors: ['#860038', '#FDBB30'], aliases: ['cleveland cavaliers', 'cavaliers', 'cavs', 'cleveland'], abbrs: ['CLE'] },
  { colors: ['#00538C', '#B8C4CA'], aliases: ['dallas mavericks', 'mavericks', 'mavs', 'dallas'], abbrs: ['DAL'] },
  { colors: ['#0E2240', '#FEC524'], aliases: ['denver nuggets', 'nuggets', 'denver'], abbrs: ['DEN'] },
  { colors: ['#C8102E', '#1D42BA'], aliases: ['detroit pistons', 'pistons', 'detroit'], abbrs: ['DET'] },
  { colors: ['#1D428A', '#FFC72C'], aliases: ['golden state warriors', 'warriors', 'golden state'], abbrs: ['GSW', 'GS'] },
  { colors: ['#CE1141', '#C4CED4'], aliases: ['houston rockets', 'rockets', 'houston'], abbrs: ['HOU'] },
  { colors: ['#002D62', '#FDBB30'], aliases: ['indiana pacers', 'pacers', 'indiana'], abbrs: ['IND'] },
  { colors: ['#C8102E', '#1D428A'], aliases: ['los angeles clippers', 'la clippers', 'clippers'], abbrs: ['LAC'] },
  { colors: ['#552583', '#FDB927'], aliases: ['los angeles lakers', 'la lakers', 'lakers'], abbrs: ['LAL'] },
  { colors: ['#5D76A9', '#12173F'], aliases: ['memphis grizzlies', 'grizzlies', 'memphis'], abbrs: ['MEM'] },
  { colors: ['#98002E', '#F9A01B'], aliases: ['miami heat', 'heat', 'miami'], abbrs: ['MIA'] },
  { colors: ['#00471B', '#EEE1C6'], aliases: ['milwaukee bucks', 'bucks', 'milwaukee'], abbrs: ['MIL'] },
  { colors: ['#0C2340', '#78BE20'], aliases: ['minnesota timberwolves', 'timberwolves', 't wolves', 'wolves', 'minnesota'], abbrs: ['MIN'] },
  { colors: ['#0C2340', '#C8102E'], aliases: ['new orleans pelicans', 'pelicans', 'new orleans'], abbrs: ['NOP', 'NO'] },
  { colors: ['#006BB6', '#F58426'], aliases: ['new york knicks', 'ny knicks', 'knicks'], abbrs: ['NYK', 'NY'] },
  { colors: ['#007AC1', '#EF3B24'], aliases: ['oklahoma city thunder', 'okc thunder', 'thunder', 'oklahoma city'], abbrs: ['OKC'] },
  { colors: ['#0077C0', '#C4CED4'], aliases: ['orlando magic', 'magic', 'orlando'], abbrs: ['ORL'] },
  { colors: ['#006BB6', '#ED174C'], aliases: ['philadelphia 76ers', '76ers', 'sixers', 'philadelphia'], abbrs: ['PHI'] },
  { colors: ['#1D1160', '#E56020'], aliases: ['phoenix suns', 'suns', 'phoenix'], abbrs: ['PHX', 'PHO'] },
  { colors: ['#E03A3E', '#000000'], aliases: ['portland trail blazers', 'trail blazers', 'blazers', 'portland'], abbrs: ['POR'] },
  { colors: ['#5A2D81', '#63727A'], aliases: ['sacramento kings', 'kings', 'sacramento'], abbrs: ['SAC'] },
  { colors: ['#C4CED4', '#000000'], aliases: ['san antonio spurs', 'spurs', 'san antonio'], abbrs: ['SAS', 'SA'] },
  { colors: ['#CE1141', '#000000'], aliases: ['toronto raptors', 'raptors', 'toronto'], abbrs: ['TOR'] },
  { colors: ['#002B5C', '#F9A01B'], aliases: ['utah jazz', 'jazz', 'utah'], abbrs: ['UTA'] },
  { colors: ['#002B5C', '#E31837'], aliases: ['washington wizards', 'wizards', 'washington'], abbrs: ['WAS', 'WSH'] },
];

const NHL_TEAMS: TeamColorEntry[] = [
  { colors: ['#F47A38', '#B9975B'], aliases: ['anaheim ducks', 'ducks', 'anaheim'], abbrs: ['ANA'] },
  { colors: ['#FFB81C', '#000000'], aliases: ['boston bruins', 'bruins', 'boston'], abbrs: ['BOS'] },
  { colors: ['#003087', '#FFB81C'], aliases: ['buffalo sabres', 'sabres', 'buffalo'], abbrs: ['BUF'] },
  { colors: ['#D2001C', '#F1BE48'], aliases: ['calgary flames', 'flames', 'calgary'], abbrs: ['CGY'] },
  { colors: ['#CE1126', '#000000'], aliases: ['carolina hurricanes', 'hurricanes', 'canes', 'carolina'], abbrs: ['CAR'] },
  { colors: ['#CF0A2C', '#000000'], aliases: ['chicago blackhawks', 'blackhawks', 'chicago'], abbrs: ['CHI'] },
  { colors: ['#6F263D', '#236192'], aliases: ['colorado avalanche', 'avalanche', 'avs', 'colorado'], abbrs: ['COL'] },
  { colors: ['#002654', '#CE1126'], aliases: ['columbus blue jackets', 'blue jackets', 'columbus'], abbrs: ['CBJ'] },
  { colors: ['#006847', '#8F8F8C'], aliases: ['dallas stars', 'stars', 'dallas'], abbrs: ['DAL'] },
  { colors: ['#CE1126', '#FFFFFF'], aliases: ['detroit red wings', 'red wings', 'detroit'], abbrs: ['DET'] },
  { colors: ['#041E42', '#FF4C00'], aliases: ['edmonton oilers', 'oilers', 'edmonton'], abbrs: ['EDM'] },
  { colors: ['#041E42', '#C8102E'], aliases: ['florida panthers', 'panthers', 'florida'], abbrs: ['FLA'] },
  { colors: ['#111111', '#A2AAAD'], aliases: ['los angeles kings', 'la kings', 'kings'], abbrs: ['LAK', 'LA'] },
  { colors: ['#154734', '#A6192E'], aliases: ['minnesota wild', 'wild', 'minnesota'], abbrs: ['MIN'] },
  { colors: ['#AF1E2D', '#192168'], aliases: ['montreal canadiens', 'canadiens', 'habs', 'montreal'], abbrs: ['MTL'] },
  { colors: ['#FFB81C', '#041E42'], aliases: ['nashville predators', 'predators', 'preds', 'nashville'], abbrs: ['NSH'] },
  { colors: ['#CE1126', '#000000'], aliases: ['new jersey devils', 'devils', 'new jersey'], abbrs: ['NJD', 'NJ'] },
  { colors: ['#00539B', '#F47D30'], aliases: ['new york islanders', 'ny islanders', 'islanders'], abbrs: ['NYI'] },
  { colors: ['#0038A8', '#CE1126'], aliases: ['new york rangers', 'ny rangers', 'rangers'], abbrs: ['NYR'] },
  { colors: ['#DA1A32', '#B79257'], aliases: ['ottawa senators', 'senators', 'sens', 'ottawa'], abbrs: ['OTT'] },
  { colors: ['#F74902', '#000000'], aliases: ['philadelphia flyers', 'flyers', 'philadelphia'], abbrs: ['PHI'] },
  { colors: ['#FCB514', '#000000'], aliases: ['pittsburgh penguins', 'penguins', 'pens', 'pittsburgh'], abbrs: ['PIT'] },
  { colors: ['#006D75', '#EA7200'], aliases: ['san jose sharks', 'sharks', 'san jose'], abbrs: ['SJS', 'SJ'] },
  { colors: ['#001628', '#99D9D9'], aliases: ['seattle kraken', 'kraken', 'seattle'], abbrs: ['SEA'] },
  { colors: ['#002F87', '#FCB514'], aliases: ['st louis blues', 'saint louis blues', 'blues', 'st louis'], abbrs: ['STL'] },
  { colors: ['#002868', '#FFFFFF'], aliases: ['tampa bay lightning', 'lightning', 'bolts', 'tampa bay'], abbrs: ['TBL', 'TB'] },
  { colors: ['#00205B', '#FFFFFF'], aliases: ['toronto maple leafs', 'maple leafs', 'leafs', 'toronto'], abbrs: ['TOR'] },
  { colors: ['#69B3E7', '#010101'], aliases: ['utah hockey club', 'utah mammoth', 'utah hc', 'utah'], abbrs: ['UTA'] },
  { colors: ['#00205B', '#00843D'], aliases: ['vancouver canucks', 'canucks', 'vancouver'], abbrs: ['VAN'] },
  { colors: ['#B4975A', '#333F42'], aliases: ['vegas golden knights', 'golden knights', 'vegas'], abbrs: ['VGK'] },
  { colors: ['#C8102E', '#041E42'], aliases: ['washington capitals', 'capitals', 'caps', 'washington'], abbrs: ['WSH', 'WAS'] },
  { colors: ['#041E42', '#004C97'], aliases: ['winnipeg jets', 'jets', 'winnipeg'], abbrs: ['WPG'] },
];

const MLB_TEAMS: TeamColorEntry[] = [
  { colors: ['#A71930', '#E3D4AD'], aliases: ['arizona diamondbacks', 'diamondbacks', 'd backs', 'arizona'], abbrs: ['ARI', 'AZ'] },
  { colors: ['#CE1141', '#13274F'], aliases: ['atlanta braves', 'braves', 'atlanta'], abbrs: ['ATL'] },
  { colors: ['#DF4601', '#000000'], aliases: ['baltimore orioles', 'orioles', 'baltimore'], abbrs: ['BAL'] },
  { colors: ['#BD3039', '#0C2340'], aliases: ['boston red sox', 'red sox', 'boston'], abbrs: ['BOS'] },
  { colors: ['#0E3386', '#CC3433'], aliases: ['chicago cubs', 'cubs'], abbrs: ['CHC'] },
  { colors: ['#27251F', '#C4CED4'], aliases: ['chicago white sox', 'white sox'], abbrs: ['CWS', 'CHW'] },
  { colors: ['#C6011F', '#000000'], aliases: ['cincinnati reds', 'reds', 'cincinnati'], abbrs: ['CIN'] },
  { colors: ['#00385D', '#E50022'], aliases: ['cleveland guardians', 'guardians', 'cleveland'], abbrs: ['CLE'] },
  { colors: ['#33006F', '#C4CED4'], aliases: ['colorado rockies', 'rockies', 'colorado'], abbrs: ['COL'] },
  { colors: ['#0C2340', '#FA4616'], aliases: ['detroit tigers', 'tigers', 'detroit'], abbrs: ['DET'] },
  { colors: ['#002D62', '#EB6E1F'], aliases: ['houston astros', 'astros', 'houston'], abbrs: ['HOU'] },
  { colors: ['#004687', '#BD9B60'], aliases: ['kansas city royals', 'royals', 'kansas city'], abbrs: ['KC'] },
  { colors: ['#BA0021', '#003263'], aliases: ['los angeles angels', 'la angels', 'angels'], abbrs: ['LAA'] },
  { colors: ['#005A9C', '#EF3E42'], aliases: ['los angeles dodgers', 'la dodgers', 'dodgers'], abbrs: ['LAD'] },
  { colors: ['#00A3E0', '#EF3340'], aliases: ['miami marlins', 'marlins', 'miami'], abbrs: ['MIA'] },
  { colors: ['#12284B', '#FFC52F'], aliases: ['milwaukee brewers', 'brewers', 'milwaukee'], abbrs: ['MIL'] },
  { colors: ['#002B5C', '#D31145'], aliases: ['minnesota twins', 'twins', 'minnesota'], abbrs: ['MIN'] },
  { colors: ['#002D72', '#FF5910'], aliases: ['new york mets', 'ny mets', 'mets'], abbrs: ['NYM'] },
  { colors: ['#0C2340', '#FFFFFF'], aliases: ['new york yankees', 'ny yankees', 'yankees'], abbrs: ['NYY'] },
  { colors: ['#003831', '#EFB21E'], aliases: ['oakland athletics', 'sacramento athletics', 'athletics', 'oakland a s', 'a s'], abbrs: ['ATH', 'OAK'] },
  { colors: ['#E81828', '#002D72'], aliases: ['philadelphia phillies', 'phillies', 'philadelphia'], abbrs: ['PHI'] },
  { colors: ['#27251F', '#FDB827'], aliases: ['pittsburgh pirates', 'pirates', 'pittsburgh'], abbrs: ['PIT'] },
  { colors: ['#2F241D', '#FFC425'], aliases: ['san diego padres', 'padres', 'san diego'], abbrs: ['SD'] },
  { colors: ['#FD5A1E', '#27251F'], aliases: ['san francisco giants', 'sf giants', 'giants'], abbrs: ['SF'] },
  { colors: ['#0C2C56', '#005C5C'], aliases: ['seattle mariners', 'mariners', 'seattle'], abbrs: ['SEA'] },
  { colors: ['#C41E3A', '#0C2340'], aliases: ['st louis cardinals', 'saint louis cardinals', 'cardinals'], abbrs: ['STL'] },
  { colors: ['#092C5C', '#8FBCE6'], aliases: ['tampa bay rays', 'rays', 'tampa bay'], abbrs: ['TB'] },
  { colors: ['#003278', '#C0111F'], aliases: ['texas rangers', 'rangers', 'texas'], abbrs: ['TEX'] },
  { colors: ['#134A8E', '#E8291C'], aliases: ['toronto blue jays', 'blue jays', 'toronto'], abbrs: ['TOR'] },
  { colors: ['#AB0003', '#14225A'], aliases: ['washington nationals', 'nationals', 'nats', 'washington'], abbrs: ['WAS', 'WSH'] },
];

const NCAA_TEAMS: TeamColorEntry[] = [
  { colors: ['#9E1B32', '#FFFFFF'], aliases: ['alabama crimson tide', 'alabama', 'crimson tide'], abbrs: ['ALA', 'BAMA'] },
  { colors: ['#CC0033', '#0C2340'], aliases: ['arizona wildcats', 'arizona'], abbrs: ['ARIZ'] },
  { colors: ['#8C1D40', '#FFC627'], aliases: ['arizona state sun devils', 'arizona state', 'sun devils'], abbrs: ['ASU'] },
  { colors: ['#9D2235', '#FFFFFF'], aliases: ['arkansas razorbacks', 'arkansas', 'razorbacks'], abbrs: ['ARK'] },
  { colors: ['#0C2340', '#E87722'], aliases: ['auburn tigers', 'auburn'], abbrs: ['AUB'] },
  { colors: ['#154734', '#FFB81C'], aliases: ['baylor bears', 'baylor'], abbrs: ['BAY'] },
  { colors: ['#0033A0', '#D64309'], aliases: ['boise state broncos', 'boise state'], abbrs: ['BSU', 'BOISE'] },
  { colors: ['#002E5D', '#FFFFFF'], aliases: ['byu cougars', 'byu', 'brigham young'], abbrs: ['BYU'] },
  { colors: ['#003262', '#FDB515'], aliases: ['california golden bears', 'cal golden bears', 'cal'], abbrs: ['CAL'] },
  { colors: ['#E00122', '#000000'], aliases: ['cincinnati bearcats', 'cincinnati', 'bearcats'], abbrs: ['CIN'] },
  { colors: ['#F56600', '#522D80'], aliases: ['clemson tigers', 'clemson'], abbrs: ['CLEM'] },
  { colors: ['#CFB87C', '#000000'], aliases: ['colorado buffaloes', 'colorado', 'buffaloes'], abbrs: ['COLO'] },
  { colors: ['#000E2F', '#FFFFFF'], aliases: ['uconn huskies', 'connecticut huskies', 'uconn', 'connecticut'], abbrs: ['CONN', 'UCONN'] },
  { colors: ['#005CA9', '#FFFFFF'], aliases: ['creighton bluejays', 'creighton', 'bluejays'], abbrs: ['CREI'] },
  { colors: ['#004B8D', '#CE1141'], aliases: ['dayton flyers', 'dayton'], abbrs: ['DAY'] },
  { colors: ['#003087', '#FFFFFF'], aliases: ['duke blue devils', 'duke', 'blue devils'], abbrs: ['DUKE'] },
  { colors: ['#0021A5', '#FA4616'], aliases: ['florida gators', 'florida', 'gators'], abbrs: ['FLA', 'UF'] },
  { colors: ['#782F40', '#CEB888'], aliases: ['florida state seminoles', 'florida state', 'seminoles'], abbrs: ['FSU'] },
  { colors: ['#BA0C2F', '#000000'], aliases: ['georgia bulldogs', 'georgia', 'bulldogs'], abbrs: ['UGA'] },
  { colors: ['#041E42', '#C8102E'], aliases: ['gonzaga bulldogs', 'gonzaga', 'zags'], abbrs: ['GONZ'] },
  { colors: ['#C8102E', '#FFFFFF'], aliases: ['houston cougars', 'houston'], abbrs: ['HOU'] },
  { colors: ['#E84A27', '#13294B'], aliases: ['illinois fighting illini', 'illinois', 'fighting illini'], abbrs: ['ILL'] },
  { colors: ['#990000', '#EEEDEB'], aliases: ['indiana hoosiers', 'indiana', 'hoosiers'], abbrs: ['IND', 'IU'] },
  { colors: ['#FFCD00', '#000000'], aliases: ['iowa hawkeyes', 'iowa', 'hawkeyes'], abbrs: ['IOWA'] },
  { colors: ['#C8102E', '#F1BE48'], aliases: ['iowa state cyclones', 'iowa state', 'cyclones'], abbrs: ['ISU'] },
  { colors: ['#0051BA', '#E8000D'], aliases: ['kansas jayhawks', 'kansas', 'jayhawks'], abbrs: ['KU', 'KAN'] },
  { colors: ['#512888', '#D1D1D1'], aliases: ['kansas state wildcats', 'kansas state', 'k state'], abbrs: ['KSU'] },
  { colors: ['#0033A0', '#FFFFFF'], aliases: ['kentucky wildcats', 'kentucky'], abbrs: ['UK', 'KEN'] },
  { colors: ['#AD0000', '#000000'], aliases: ['louisville cardinals', 'louisville'], abbrs: ['LOU'] },
  { colors: ['#461D7C', '#FDD023'], aliases: ['lsu tigers', 'lsu'], abbrs: ['LSU'] },
  { colors: ['#003366', '#FFCC00'], aliases: ['marquette golden eagles', 'marquette', 'golden eagles'], abbrs: ['MARQ'] },
  { colors: ['#E03A3E', '#FFD520'], aliases: ['maryland terrapins', 'maryland', 'terrapins', 'terps'], abbrs: ['MD'] },
  { colors: ['#003087', '#898D8D'], aliases: ['memphis tigers', 'memphis'], abbrs: ['MEM'] },
  { colors: ['#F47321', '#005030'], aliases: ['miami hurricanes', 'miami fl', 'miami'], abbrs: ['MIA'] },
  { colors: ['#00274C', '#FFCB05'], aliases: ['michigan wolverines', 'michigan', 'wolverines'], abbrs: ['MICH'] },
  { colors: ['#18453B', '#FFFFFF'], aliases: ['michigan state spartans', 'michigan state', 'spartans'], abbrs: ['MSU'] },
  { colors: ['#660000', '#FFFFFF'], aliases: ['mississippi state bulldogs', 'mississippi state'], abbrs: ['MSST'] },
  { colors: ['#F1B82D', '#000000'], aliases: ['missouri tigers', 'missouri', 'mizzou'], abbrs: ['MIZ', 'MIZZ'] },
  { colors: ['#CC0000', '#FFFFFF'], aliases: ['nc state wolfpack', 'north carolina state', 'nc state', 'wolfpack'], abbrs: ['NCST'] },
  { colors: ['#E41C38', '#FFFFFF'], aliases: ['nebraska cornhuskers', 'nebraska', 'cornhuskers'], abbrs: ['NEB'] },
  { colors: ['#7BAFD4', '#13294B'], aliases: ['north carolina tar heels', 'north carolina', 'unc tar heels', 'unc', 'tar heels'], abbrs: ['UNC'] },
  { colors: ['#4E2A84', '#FFFFFF'], aliases: ['northwestern wildcats', 'northwestern'], abbrs: ['NU', 'NW'] },
  { colors: ['#0C2340', '#C99700'], aliases: ['notre dame fighting irish', 'notre dame', 'fighting irish'], abbrs: ['ND'] },
  { colors: ['#BB0000', '#666666'], aliases: ['ohio state buckeyes', 'ohio state', 'buckeyes'], abbrs: ['OSU'] },
  { colors: ['#841617', '#FDF9D8'], aliases: ['oklahoma sooners', 'oklahoma', 'sooners'], abbrs: ['OU', 'OKLA'] },
  { colors: ['#FF7300', '#000000'], aliases: ['oklahoma state cowboys', 'oklahoma state'], abbrs: ['OKST'] },
  { colors: ['#CE1126', '#14213D'], aliases: ['ole miss rebels', 'ole miss', 'mississippi rebels'], abbrs: ['MISS'] },
  { colors: ['#154733', '#FEE123'], aliases: ['oregon ducks', 'oregon'], abbrs: ['ORE'] },
  { colors: ['#041E42', '#FFFFFF'], aliases: ['penn state nittany lions', 'penn state', 'nittany lions'], abbrs: ['PSU'] },
  { colors: ['#003594', '#FFB81C'], aliases: ['pittsburgh panthers', 'pitt panthers', 'pitt'], abbrs: ['PITT'] },
  { colors: ['#000000', '#C4BFC0'], aliases: ['providence friars', 'providence', 'friars'], abbrs: ['PROV'] },
  { colors: ['#CEB888', '#000000'], aliases: ['purdue boilermakers', 'purdue', 'boilermakers'], abbrs: ['PUR'] },
  { colors: ['#CC0033', '#5F6A72'], aliases: ['rutgers scarlet knights', 'rutgers'], abbrs: ['RUTG'] },
  { colors: ['#BA0C2F', '#FFFFFF'], aliases: ['st johns red storm', 'saint johns', 'st johns', 'red storm'], abbrs: ['SJU'] },
  { colors: ['#002D72', '#D22630'], aliases: ['saint marys gaels', 'st marys gaels', 'saint marys', 'st marys'], abbrs: ['SMC'] },
  { colors: ['#A6192E', '#000000'], aliases: ['san diego state aztecs', 'san diego state', 'sdsu'], abbrs: ['SDSU'] },
  { colors: ['#004488', '#FFFFFF'], aliases: ['seton hall pirates', 'seton hall'], abbrs: ['HALL'] },
  { colors: ['#0033A0', '#C8102E'], aliases: ['smu mustangs', 'smu'], abbrs: ['SMU'] },
  { colors: ['#73000A', '#000000'], aliases: ['south carolina gamecocks', 'south carolina'], abbrs: ['SC', 'SCAR'] },
  { colors: ['#8C1515', '#FFFFFF'], aliases: ['stanford cardinal', 'stanford'], abbrs: ['STAN'] },
  { colors: ['#F76900', '#000E54'], aliases: ['syracuse orange', 'syracuse'], abbrs: ['SYR'] },
  { colors: ['#4D1979', '#FFFFFF'], aliases: ['tcu horned frogs', 'tcu'], abbrs: ['TCU'] },
  { colors: ['#FF8200', '#FFFFFF'], aliases: ['tennessee volunteers', 'tennessee', 'vols'], abbrs: ['TENN'] },
  { colors: ['#BF5700', '#FFFFFF'], aliases: ['texas longhorns', 'texas', 'longhorns'], abbrs: ['TEX'] },
  { colors: ['#500000', '#FFFFFF'], aliases: ['texas a and m aggies', 'texas a and m', 'texas am', 'aggies'], abbrs: ['TAMU'] },
  { colors: ['#CC0000', '#000000'], aliases: ['texas tech red raiders', 'texas tech'], abbrs: ['TTU'] },
  { colors: ['#2774AE', '#FFD100'], aliases: ['ucla bruins', 'ucla'], abbrs: ['UCLA'] },
  { colors: ['#990000', '#FFC72C'], aliases: ['usc trojans', 'usc', 'southern cal'], abbrs: ['USC'] },
  { colors: ['#CC0000', '#FFFFFF'], aliases: ['utah utes', 'utah'], abbrs: ['UTAH'] },
  { colors: ['#00205B', '#13B5EA'], aliases: ['villanova wildcats', 'villanova', 'nova'], abbrs: ['VILL', 'NOVA'] },
  { colors: ['#232D4B', '#F84C1E'], aliases: ['virginia cavaliers', 'virginia', 'uva'], abbrs: ['UVA'] },
  { colors: ['#630031', '#CF4420'], aliases: ['virginia tech hokies', 'virginia tech', 'hokies'], abbrs: ['VT'] },
  { colors: ['#9E7E38', '#000000'], aliases: ['wake forest demon deacons', 'wake forest'], abbrs: ['WAKE'] },
  { colors: ['#4B2E83', '#B7A57A'], aliases: ['washington huskies', 'washington'], abbrs: ['WASH'] },
  { colors: ['#002855', '#EAAA00'], aliases: ['west virginia mountaineers', 'west virginia'], abbrs: ['WVU'] },
  { colors: ['#C5050C', '#FFFFFF'], aliases: ['wisconsin badgers', 'wisconsin', 'badgers'], abbrs: ['WISC'] },
  { colors: ['#0C2340', '#9EA2A2'], aliases: ['xavier musketeers', 'xavier'], abbrs: ['XAV'] },
  { colors: ['#BA9B37', '#000000'], aliases: ['ucf knights', 'ucf'], abbrs: ['UCF'] },
  { colors: ['#FFCD00', '#000000'], aliases: ['wichita state shockers', 'wichita state'], abbrs: ['WICH'] },
];

const UFC_FIGHTERS: TeamColorEntry[] = [
  { colors: ['#C8102E', '#D4AF37'], aliases: ['alex pereira', 'pereira', 'poatan'], abbrs: ['PER'] },
  { colors: ['#15803D', '#FFFFFF'], aliases: ['islam makhachev', 'makhachev'], abbrs: ['MAK'] },
  { colors: ['#B91C1C', '#FACC15'], aliases: ['ilia topuria', 'topuria', 'el matador'], abbrs: ['TOP'] },
  { colors: ['#111827', '#D4AF37'], aliases: ['jon jones', 'jones', 'bones'], abbrs: ['JON'] },
  { colors: ['#1D4ED8', '#FFFFFF'], aliases: ['tom aspinall', 'aspinall'], abbrs: ['ASP'] },
  { colors: ['#007A4D', '#FFB612'], aliases: ['dricus du plessis', 'du plessis', 'ddp'], abbrs: ['DDP'] },
  { colors: ['#DC2626', '#111827'], aliases: ['max holloway', 'holloway', 'blessed'], abbrs: ['HOL'] },
  { colors: ['#7C3AED', '#F472B6'], aliases: ['sean omalley', 'omalley', 'suga'], abbrs: ['OMA'] },
  { colors: ['#047857', '#FACC15'], aliases: ['charles oliveira', 'oliveira', 'do bronx'], abbrs: ['OLI'] },
  { colors: ['#0F172A', '#38BDF8'], aliases: ['arman tsarukyan', 'tsarukyan'], abbrs: ['TSA'] },
  { colors: ['#991B1B', '#E2E8F0'], aliases: ['khamzat chimaev', 'chimaev', 'borz'], abbrs: ['CHI'] },
  { colors: ['#0369A1', '#F8FAFC'], aliases: ['dustin poirier', 'poirier', 'diamond'], abbrs: ['POI'] },
  { colors: ['#EA580C', '#111827'], aliases: ['justin gaethje', 'gaethje', 'highlight'], abbrs: ['GAE'] },
  { colors: ['#1E3A8A', '#EAB308'], aliases: ['merab dvalishvili', 'dvalishvili'], abbrs: ['DVA'] },
];

type SupportedColorLeague = League | 'MLB' | 'NCAAF' | 'NCAAB' | 'UFC';

const LEAGUE_MAP: Record<SupportedColorLeague, TeamColorEntry[]> = {
  NFL: NFL_TEAMS,
  NBA: NBA_TEAMS,
  NHL: NHL_TEAMS,
  MLB: MLB_TEAMS,
  NCAAF: NCAA_TEAMS,
  NCAAB: NCAA_TEAMS,
  UFC: UFC_FIGHTERS,
};

const COLLEGIATE_FALLBACK_PALETTES: TeamColorPair[] = [
  ['#B91C1C', '#FFFFFF'],
  ['#1D4ED8', '#FACC15'],
  ['#15803D', '#F8FAFC'],
  ['#7C3AED', '#FDE047'],
  ['#C2410C', '#0F172A'],
  ['#0F766E', '#E2E8F0'],
  ['#9F1239', '#F59E0B'],
  ['#1E3A8A', '#F97316'],
  ['#854D0E', '#FEF08A'],
  ['#0369A1', '#F8FAFC'],
  ['#6D28D9', '#E2E8F0'],
  ['#BE123C', '#111827'],
  ['#047857', '#FDE68A'],
  ['#334155', '#38BDF8'],
  ['#A16207', '#0F172A'],
  ['#9333EA', '#FFFFFF'],
  ['#DC2626', '#FCD34D'],
  ['#2563EB', '#E0F2FE'],
];

function hashTeamString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function findEntryByNameOrAbbr(
  entries: TeamColorEntry[],
  normName: string,
  normAbbr: string
): TeamColorEntry | undefined {
  if (normName) {
    // 1. Exact alias match
    const exact = entries.find((entry) =>
      entry.aliases.some((alias) => alias === normName)
    );
    if (exact) return exact;
  }

  if (normAbbr) {
    // 2. Exact league-scoped abbreviation match
    const byAbbr = entries.find((entry) =>
      entry.abbrs?.some((a) => normalizeTeamToken(a) === normAbbr)
    );
    if (byAbbr) return byAbbr;
  }

  if (normName) {
    // 3. Token/substring match (prefer longest alias match so "New York Yankees" beats "New York")
    let bestMatch: TeamColorEntry | undefined;
    let bestLen = 0;
    const paddedName = ` ${normName} `;

    for (const entry of entries) {
      for (const alias of entry.aliases) {
        if (alias.length < 3) continue;
        const paddedAlias = ` ${alias} `;
        const matches =
          paddedName.includes(paddedAlias) ||
          (normName.length >= 4 && paddedAlias.includes(paddedName));
        if (matches && alias.length > bestLen) {
          bestMatch = entry;
          bestLen = alias.length;
        }
      }
    }
    if (bestMatch) return bestMatch;
  }

  return undefined;
}

export function getTeamColors(
  league: League,
  teamName: string,
  abbr?: string
): TeamColorPair {
  const normName = normalizeTeamToken(teamName || '');
  const normAbbr = normalizeTeamToken(abbr || '');

  const entries = LEAGUE_MAP[league] ?? [];
  const matched = findEntryByNameOrAbbr(entries, normName, normAbbr);
  if (matched) {
    return matched.colors;
  }

  // Deterministic two-color fallback for any unmapped college or expansion team
  const seedKey = normName || normAbbr || `${league}-team`;
  return COLLEGIATE_FALLBACK_PALETTES[
    hashTeamString(seedKey) % COLLEGIATE_FALLBACK_PALETTES.length
  ];
}
