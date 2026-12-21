const ET_TIMEZONE = 'America/New_York';
const PT_TIMEZONE = 'America/Los_Angeles';

function formatDateInTimeZone(dateInput: Date | number | string, timeZone: string): string {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(date);
}

export function getEtDateString(dateInput: Date | number | string = Date.now()): string {
  return formatDateInTimeZone(dateInput, ET_TIMEZONE);
}

export function getPtDateString(dateInput: Date | number | string = Date.now()): string {
  return formatDateInTimeZone(dateInput, PT_TIMEZONE);
}

export function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, (month || 1) - 1, (day || 1) + deltaDays));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const MONTH_ABBR = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatDateBadge(dateStr: string): string {
  const [, monthStr, dayStr] = dateStr.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(monthStr) - 1));
  const dayNum = Number(dayStr);
  if (!monthStr || Number.isNaN(dayNum)) return dateStr;
  return `${MONTH_ABBR[monthIdx]} ${dayNum}`;
}

export function getRelativeDateLabel(dateStr: string, todayEt: string): string {
  const badge = formatDateBadge(dateStr);
  if (dateStr === todayEt) return `Today · ${badge}`;
  if (dateStr === addDaysToDateStr(todayEt, -1)) return `Yesterday · ${badge}`;
  if (dateStr === addDaysToDateStr(todayEt, 1)) return `Tomorrow · ${badge}`;
  return badge;
}

export function formatEtTimeLabel(isoDate: string): string {
  const ms = Date.parse(isoDate);
  if (Number.isNaN(ms)) return 'TBD ET';
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: ET_TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(ms));
  return `${formatted} ET`;
}

export function getEtTimeParts(dateInput: Date | number | string = Date.now()): {
  dateStr: string;
  hour: number;
  minute: number;
  totalMinutes: number;
} {
  const date =
    typeof dateInput === 'string' || typeof dateInput === 'number'
      ? new Date(dateInput)
      : dateInput;

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: ET_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  const rawHour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

  return {
    dateStr: `${year}-${month}-${day}`,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
  };
}

export function isWithinActiveSyncWindowEt(
  dateInput: Date | number | string = Date.now()
): boolean {
  const { totalMinutes } = getEtTimeParts(dateInput);
  // Prime pre-game window: 10:00 AM (600) to 10:00 PM (1320) Eastern Time
  return totalMinutes >= 10 * 60 && totalMinutes < 22 * 60;
}
