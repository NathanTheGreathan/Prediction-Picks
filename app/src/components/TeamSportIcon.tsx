import React, { useEffect, useState } from 'react';
import { Game, League, PlacedPick } from '../types/wager';
import { getTeamColors } from '../utils/teamColors';
import { deriveTeamAbbr } from '../utils/teamNames';

type SportIconLeague = League | 'MLB' | 'NCAAF' | 'NCAAB' | 'UFC';
type ProLogoLeague = 'NBA' | 'NFL' | 'NHL' | 'MLB';

export interface TeamSportIconProps {
  league: SportIconLeague;
  teamName: string;
  abbr?: string;
  primaryColor?: string;
  secondaryColor?: string;
  size?: number;
  className?: string;
}

function normalizeLookupKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[.'’`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Maps full team names, mascot names, and standard abbreviations from app_games_board
 * to ESPN's exact public CDN logo slugs:
 * https://a.espncdn.com/i/teamlogos/{league}/500/{slug}.png
 */
export const TEAM_ABBR_MAP: Record<ProLogoLeague, Record<string, string>> = {
  NBA: {
    'atlanta hawks': 'atl', hawks: 'atl', atl: 'atl',
    'boston celtics': 'bos', celtics: 'bos', bos: 'bos',
    'brooklyn nets': 'bkn', nets: 'bkn', bkn: 'bkn', brk: 'bkn',
    'charlotte hornets': 'cha', hornets: 'cha', cha: 'cha', cho: 'cha',
    'chicago bulls': 'chi', bulls: 'chi', chi: 'chi',
    'cleveland cavaliers': 'cle', cavaliers: 'cle', cavs: 'cle', cle: 'cle',
    'dallas mavericks': 'dal', mavericks: 'dal', mavs: 'dal', dal: 'dal',
    'denver nuggets': 'den', nuggets: 'den', den: 'den',
    'detroit pistons': 'det', pistons: 'det', det: 'det',
    'golden state warriors': 'gs', warriors: 'gs', gsw: 'gs', gs: 'gs',
    'houston rockets': 'hou', rockets: 'hou', hou: 'hou',
    'indiana pacers': 'ind', pacers: 'ind', ind: 'ind',
    'los angeles clippers': 'lac', 'la clippers': 'lac', clippers: 'lac', lac: 'lac',
    'los angeles lakers': 'lal', 'la lakers': 'lal', lakers: 'lal', lal: 'lal',
    'memphis grizzlies': 'mem', grizzlies: 'mem', mem: 'mem',
    'miami heat': 'mia', heat: 'mia', mia: 'mia',
    'milwaukee bucks': 'mil', bucks: 'mil', mil: 'mil',
    'minnesota timberwolves': 'min', timberwolves: 'min', wolves: 'min', min: 'min',
    'new orleans pelicans': 'no', pelicans: 'no', nop: 'no', no: 'no',
    'new york knicks': 'ny', 'ny knicks': 'ny', knicks: 'ny', nyk: 'ny', ny: 'ny',
    'oklahoma city thunder': 'okc', thunder: 'okc', okc: 'okc',
    'orlando magic': 'orl', magic: 'orl', orl: 'orl',
    'philadelphia 76ers': 'phi', '76ers': 'phi', sixers: 'phi', phi: 'phi',
    'phoenix suns': 'phx', suns: 'phx', phx: 'phx', pho: 'phx',
    'portland trail blazers': 'por', 'trail blazers': 'por', blazers: 'por', por: 'por',
    'sacramento kings': 'sac', kings: 'sac', sac: 'sac',
    'san antonio spurs': 'sa', spurs: 'sa', sas: 'sa', sa: 'sa',
    'toronto raptors': 'tor', raptors: 'tor', tor: 'tor',
    'utah jazz': 'utah', jazz: 'utah', uta: 'utah', utah: 'utah',
    'washington wizards': 'wsh', wizards: 'wsh', was: 'wsh', wsh: 'wsh',
  },
  NFL: {
    'arizona cardinals': 'ari', cardinals: 'ari', ari: 'ari', az: 'ari',
    'atlanta falcons': 'atl', falcons: 'atl', atl: 'atl',
    'baltimore ravens': 'bal', ravens: 'bal', bal: 'bal',
    'buffalo bills': 'buf', bills: 'buf', buf: 'buf',
    'carolina panthers': 'car', panthers: 'car', car: 'car',
    'chicago bears': 'chi', bears: 'chi', chi: 'chi',
    'cincinnati bengals': 'cin', bengals: 'cin', cin: 'cin',
    'cleveland browns': 'cle', browns: 'cle', cle: 'cle',
    'dallas cowboys': 'dal', cowboys: 'dal', dal: 'dal',
    'denver broncos': 'den', broncos: 'den', den: 'den',
    'detroit lions': 'det', lions: 'det', det: 'det',
    'green bay packers': 'gb', packers: 'gb', gb: 'gb', gbp: 'gb',
    'houston texans': 'hou', texans: 'hou', hou: 'hou',
    'indianapolis colts': 'ind', colts: 'ind', ind: 'ind',
    'jacksonville jaguars': 'jax', jaguars: 'jax', jax: 'jax', jac: 'jax',
    'kansas city chiefs': 'kc', chiefs: 'kc', kc: 'kc', kcc: 'kc',
    'las vegas raiders': 'lv', 'oakland raiders': 'lv', raiders: 'lv', lv: 'lv', lvr: 'lv', oak: 'lv',
    'los angeles chargers': 'lac', 'la chargers': 'lac', chargers: 'lac', lac: 'lac',
    'los angeles rams': 'lar', 'la rams': 'lar', rams: 'lar', lar: 'lar', la: 'lar',
    'miami dolphins': 'mia', dolphins: 'mia', mia: 'mia',
    'minnesota vikings': 'min', vikings: 'min', min: 'min',
    'new england patriots': 'ne', patriots: 'ne', ne: 'ne', nep: 'ne',
    'new orleans saints': 'no', saints: 'no', no: 'no', nos: 'no',
    'new york giants': 'nyg', 'ny giants': 'nyg', giants: 'nyg', nyg: 'nyg',
    'new york jets': 'nyj', 'ny jets': 'nyj', jets: 'nyj', nyj: 'nyj',
    'philadelphia eagles': 'phi', eagles: 'phi', phi: 'phi',
    'pittsburgh steelers': 'pit', steelers: 'pit', pit: 'pit',
    'san francisco 49ers': 'sf', '49ers': 'sf', niners: 'sf', sf: 'sf', sfo: 'sf',
    'seattle seahawks': 'sea', seahawks: 'sea', sea: 'sea',
    'tampa bay buccaneers': 'tb', buccaneers: 'tb', bucs: 'tb', tb: 'tb', tbb: 'tb',
    'tennessee titans': 'ten', titans: 'ten', ten: 'ten',
    'washington commanders': 'wsh', commanders: 'wsh', was: 'wsh', wsh: 'wsh',
  },
  NHL: {
    'anaheim ducks': 'ana', ducks: 'ana', ana: 'ana',
    'boston bruins': 'bos', bruins: 'bos', bos: 'bos',
    'buffalo sabres': 'buf', sabres: 'buf', buf: 'buf',
    'calgary flames': 'cgy', flames: 'cgy', cgy: 'cgy',
    'carolina hurricanes': 'car', hurricanes: 'car', canes: 'car', car: 'car',
    'chicago blackhawks': 'chi', blackhawks: 'chi', chi: 'chi',
    'colorado avalanche': 'col', avalanche: 'col', avs: 'col', col: 'col',
    'columbus blue jackets': 'cbj', 'blue jackets': 'cbj', cbj: 'cbj',
    'dallas stars': 'dal', stars: 'dal', dal: 'dal',
    'detroit red wings': 'det', 'red wings': 'det', det: 'det',
    'edmonton oilers': 'edm', oilers: 'edm', edm: 'edm',
    'florida panthers': 'fla', panthers: 'fla', fla: 'fla',
    'los angeles kings': 'la', 'la kings': 'la', kings: 'la', lak: 'la', la: 'la',
    'minnesota wild': 'min', wild: 'min', min: 'min',
    'montreal canadiens': 'mtl', canadiens: 'mtl', habs: 'mtl', mtl: 'mtl',
    'nashville predators': 'nsh', predators: 'nsh', preds: 'nsh', nsh: 'nsh',
    'new jersey devils': 'nj', devils: 'nj', njd: 'nj', nj: 'nj',
    'new york islanders': 'nyi', 'ny islanders': 'nyi', islanders: 'nyi', nyi: 'nyi',
    'new york rangers': 'nyr', 'ny rangers': 'nyr', rangers: 'nyr', nyr: 'nyr',
    'ottawa senators': 'ott', senators: 'ott', sens: 'ott', ott: 'ott',
    'philadelphia flyers': 'phi', flyers: 'phi', phi: 'phi',
    'pittsburgh penguins': 'pit', penguins: 'pit', pens: 'pit', pit: 'pit',
    'san jose sharks': 'sj', sharks: 'sj', sjs: 'sj', sj: 'sj',
    'seattle kraken': 'sea', kraken: 'sea', sea: 'sea',
    'st louis blues': 'stl', 'saint louis blues': 'stl', blues: 'stl', stl: 'stl',
    'tampa bay lightning': 'tb', lightning: 'tb', bolts: 'tb', tbl: 'tb', tb: 'tb',
    'toronto maple leafs': 'tor', 'maple leafs': 'tor', leafs: 'tor', tor: 'tor',
    'utah hockey club': 'utah', 'utah mammoth': 'utah', 'utah hc': 'utah', utah: 'utah', uta: 'utah',
    'vancouver canucks': 'van', canucks: 'van', van: 'van',
    'vegas golden knights': 'vgk', 'golden knights': 'vgk', vgk: 'vgk',
    'washington capitals': 'wsh', capitals: 'wsh', caps: 'wsh', wsh: 'wsh', was: 'wsh',
    'winnipeg jets': 'wpg', jets: 'wpg', wpg: 'wpg',
  },
  MLB: {
    'arizona diamondbacks': 'ari', diamondbacks: 'ari', 'd backs': 'ari', ari: 'ari', az: 'ari',
    'atlanta braves': 'atl', braves: 'atl', atl: 'atl',
    'baltimore orioles': 'bal', orioles: 'bal', bal: 'bal',
    'boston red sox': 'bos', 'red sox': 'bos', bos: 'bos',
    'chicago cubs': 'chc', cubs: 'chc', chc: 'chc',
    'chicago white sox': 'chw', 'white sox': 'chw', cws: 'chw', chw: 'chw',
    'cincinnati reds': 'cin', reds: 'cin', cin: 'cin',
    'cleveland guardians': 'cle', guardians: 'cle', cle: 'cle',
    'colorado rockies': 'col', rockies: 'col', col: 'col',
    'detroit tigers': 'det', tigers: 'det', det: 'det',
    'houston astros': 'hou', astros: 'hou', hou: 'hou',
    'kansas city royals': 'kc', royals: 'kc', kc: 'kc', kcr: 'kc',
    'los angeles angels': 'laa', 'la angels': 'laa', angels: 'laa', laa: 'laa',
    'los angeles dodgers': 'lad', 'la dodgers': 'lad', dodgers: 'lad', lad: 'lad',
    'miami marlins': 'mia', marlins: 'mia', mia: 'mia',
    'milwaukee brewers': 'mil', brewers: 'mil', mil: 'mil',
    'minnesota twins': 'min', twins: 'min', min: 'min',
    'new york mets': 'nym', 'ny mets': 'nym', mets: 'nym', nym: 'nym',
    'new york yankees': 'nyy', 'ny yankees': 'nyy', yankees: 'nyy', nyy: 'nyy',
    'oakland athletics': 'ath', 'sacramento athletics': 'ath', athletics: 'ath', ath: 'ath', oak: 'ath',
    'philadelphia phillies': 'phi', phillies: 'phi', phi: 'phi',
    'pittsburgh pirates': 'pit', pirates: 'pit', pit: 'pit',
    'san diego padres': 'sd', padres: 'sd', sd: 'sd', sdp: 'sd',
    'san francisco giants': 'sf', 'sf giants': 'sf', giants: 'sf', sf: 'sf', sfg: 'sf',
    'seattle mariners': 'sea', mariners: 'sea', sea: 'sea',
    'st louis cardinals': 'stl', 'saint louis cardinals': 'stl', cardinals: 'stl', stl: 'stl',
    'tampa bay rays': 'tb', rays: 'tb', tb: 'tb', tbr: 'tb',
    'texas rangers': 'tex', rangers: 'tex', tex: 'tex',
    'toronto blue jays': 'tor', 'blue jays': 'tor', tor: 'tor',
    'washington nationals': 'wsh', nationals: 'wsh', nats: 'wsh', was: 'wsh', wsh: 'wsh',
  },
};

function isProLogoLeague(league: SportIconLeague): league is ProLogoLeague {
  return league === 'NBA' || league === 'NFL' || league === 'NHL' || league === 'MLB';
}

export function resolveEspnLogoUrl(
  league: SportIconLeague,
  teamName: string,
  abbr?: string
): string | null {
  if (!isProLogoLeague(league)) return null;
  const leagueMap = TEAM_ABBR_MAP[league];

  const normName = normalizeLookupKey(teamName || '');
  const normAbbr = normalizeLookupKey(abbr || '');

  let slug = (normName && leagueMap[normName]) || (normAbbr && leagueMap[normAbbr]);

  // Fallback substring lookup for full names or partial labels
  if (!slug && normName) {
    const padded = ` ${normName} `;
    for (const [key, mappedSlug] of Object.entries(leagueMap)) {
      if (key.length >= 4 && padded.includes(` ${key} `)) {
        slug = mappedSlug;
        break;
      }
    }
  }

  if (!slug) return null;
  return `https://a.espncdn.com/i/teamlogos/${league.toLowerCase()}/500/${slug}.png`;
}

function getMonogramText(teamName: string, abbr?: string, league?: SportIconLeague): string {
  const derived = (abbr && abbr.trim()) || deriveTeamAbbr(teamName, null, league as League);
  return derived.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 3) || 'TM';
}

export const TeamSportIcon: React.FC<TeamSportIconProps> = ({
  league,
  teamName,
  abbr,
  primaryColor,
  size = 22,
  className = '',
}) => {
  const logoUrl = resolveEspnLogoUrl(league, teamName, abbr);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  if (logoUrl && !imgFailed) {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex items-center justify-center shrink-0 select-none ${className}`.trim()}
      >
        <img
          src={logoUrl}
          alt={teamName}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </span>
    );
  }

  const monogram = getMonogramText(teamName, abbr, league);
  const [resolvedPrimary] = primaryColor
    ? [primaryColor]
    : getTeamColors(league as League, teamName, abbr);
  const fontSize = size <= 18 ? 8 : size <= 22 ? 9 : 10;

  return (
    <span
      role="img"
      aria-label={`${teamName} (${league})`}
      title={teamName}
      style={{
        width: size,
        height: size,
        fontSize,
        borderTopColor: resolvedPrimary,
      }}
      className={`inline-flex items-center justify-center shrink-0 rounded-[4px] bg-[#1C1E24] border border-[#272932] border-t-2 font-bold tracking-tight text-[#F5F6F8] leading-none select-none ${className}`.trim()}
    >
      {monogram}
    </span>
  );
};

function stripPickSelectionToTeamName(selectionLabel: string): string {
  return selectionLabel
    .replace(/\s+(ML|PK)$/i, '')
    .replace(/\s+[+-]?\d+(?:\.\d+)?$/, '')
    .trim();
}

export const PickSportIcons: React.FC<{
  pick: PlacedPick;
  game?: Game;
  size?: number;
}> = ({ pick, game, size = 20 }) => {
  const parts = pick.matchupLabel.split(/\s*@\s*|\s+v\s+/i).map((s) => s.trim());
  const awayAbbr = game?.away.abbr ?? parts[0] ?? '';
  const homeAbbr = game?.home.abbr ?? parts[1] ?? '';
  const awayName = game ? game.away.fullName || game.away.name : awayAbbr || pick.matchupLabel;
  const homeName = game ? game.home.fullName || game.home.name : homeAbbr || pick.matchupLabel;

  if (pick.market === 'TOTAL') {
    const [awayPrimary, awaySecondary] = getTeamColors(pick.league, awayName, awayAbbr);
    const [homePrimary, homeSecondary] = getTeamColors(pick.league, homeName, homeAbbr);
    const pairSize = Math.max(16, size - 2);
    return (
      <span className="inline-flex items-center gap-0.5 shrink-0">
        <TeamSportIcon
          league={pick.league}
          teamName={awayName}
          abbr={awayAbbr}
          primaryColor={awayPrimary}
          secondaryColor={awaySecondary}
          size={pairSize}
        />
        <TeamSportIcon
          league={pick.league}
          teamName={homeName}
          abbr={homeAbbr}
          primaryColor={homePrimary}
          secondaryColor={homeSecondary}
          size={pairSize}
        />
      </span>
    );
  }

  const pickedTeamName =
    pick.side === 'AWAY'
      ? game
        ? game.away.fullName || game.away.name
        : stripPickSelectionToTeamName(pick.selectionLabel) || awayName
      : game
      ? game.home.fullName || game.home.name
      : stripPickSelectionToTeamName(pick.selectionLabel) || homeName;
  const pickedTeamAbbr = pick.side === 'AWAY' ? awayAbbr : homeAbbr;
  const [primary, secondary] = getTeamColors(pick.league, pickedTeamName, pickedTeamAbbr);

  return (
    <TeamSportIcon
      league={pick.league}
      teamName={pickedTeamName}
      abbr={pickedTeamAbbr}
      primaryColor={primary}
      secondaryColor={secondary}
      size={size}
    />
  );
};
