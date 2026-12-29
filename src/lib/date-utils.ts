/**
 * Date utility functions for handling UTC and local timezone conversions
 * All dates are stored in UTC in the database and converted to/from user's local timezone
 */

const dateFormatter = new Intl.DateTimeFormat('en-US', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/** mm/dd/yyyy, in local time. */
export function formatDate(date: Date | string): string {
  return dateFormatter.format(new Date(date));
}

const dateTimeFormatter = new Intl.DateTimeFormat('en-US', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** mm/dd/yyyy hh:mm AM, in local time. */
export function formatDateTime(date: Date | string): string {
  // en-US renders "mm/dd/yyyy, hh:mm AM". Newer ICU versions put a narrow no-break space before AM/PM,
  // which jsPDF's built-in fonts can't draw, so normalize every separator to a plain space.
  return dateTimeFormatter.format(new Date(date)).replace(/,?\s+/g, ' ');
}

/** Start of a local day (YYYY-MM-DD), as a UTC ISO string. */
export function localDateToUTCISO(date: string): string {
  return new Date(`${date}T00:00:00`).toISOString();
}

/** End of a local day (YYYY-MM-DD), as a UTC ISO string. */
export function localDateToUTCISOEndOfDay(date: string): string {
  return new Date(`${date}T23:59:59.999`).toISOString();
}

/** Converts a datetime-local value to a UTC ISO string. An emptied input means now. */
export function localToUTC(localDateTime: string): string {
  return (localDateTime ? new Date(localDateTime) : new Date()).toISOString();
}

/** Formats a date as a datetime-local value (YYYY-MM-DDTHH:mm), in local time. */
export function utcToLocal(utcDate: Date | string): string {
  const date = new Date(utcDate);
  const pad = (n: number) => String(n).padStart(2, '0');
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${day}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function getCurrentLocalDateTime(): string {
  return utcToLocal(new Date());
}

export type LocalClock = (date: Date) => { day: string; minuteOfDay: number };

/**
 * Returns a function giving the calendar day and time of day in a time zone (default: the runtime's).
 * `day` has no UTC offset on purpose: browsers parse it as local midnight, so it can't shift a day.
 * @throws RangeError if the time zone is invalid
 */
export function createLocalClock(timeZone?: string): LocalClock {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  return (date) => {
    const p = Object.fromEntries(formatter.formatToParts(date).map((x) => [x.type, x.value]));
    return {
      day: `${p.year}-${p.month}-${p.day}T00:00:00`,
      minuteOfDay: Number(p.hour) * 60 + Number(p.minute),
    };
  };
}
