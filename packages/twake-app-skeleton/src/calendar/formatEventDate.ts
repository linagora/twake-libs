// The date of the event as Twake Calendar writes it in its form
// (DateTimeSummary): "Tuesday, 15 December 2026", "16:00 - 17:00",
// "(UTC+1) Europe/Paris". Calendar formats with dayjs; the same texts come
// here from Intl, in the languages of Calendar (English for the others).

type Language = 'en' | 'fr' | 'es' | 'de' | 'it' | 'ru' | 'vi'

interface DateParts {
  weekday: string
  day: string
  month: string
  year: string
}

// The long date formats of Calendar (getLongDateFormat)
const LONG_DATES: Record<Language, (parts: DateParts) => string> = {
  en: p => `${p.weekday}, ${p.day} ${p.month} ${p.year}`,
  fr: p => `${p.weekday} ${p.day} ${p.month} ${p.year}`,
  es: p => `${p.weekday}, ${p.day} de ${p.month} de ${p.year}`,
  de: p => `${p.weekday}, ${p.day}. ${p.month} ${p.year}`,
  it: p => `${p.weekday} ${p.day} ${p.month} ${p.year}`,
  ru: p => `${p.weekday}, ${p.day} ${p.month} ${p.year}`,
  vi: p => `${p.weekday}, ${p.day} ${p.month}, ${p.year}`
}

// Calendar writes these with a capital, dayjs leaving them lowercase
const CAPITALIZED: readonly Language[] = ['fr', 'es', 'it', 'ru', 'vi']

function getLanguage(locale: string): Language {
  const language = locale.split('-')[0].toLowerCase()
  return language in LONG_DATES ? (language as Language) : 'en'
}

function getPart(parts: Intl.DateTimeFormatPart[], type: string): string {
  return parts.find(part => part.type === type)?.value ?? ''
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** The day: "Tuesday, 15 December 2026" */
export function formatLongDate(
  date: Date,
  locale: string,
  timeZone: string
): string {
  const language = getLanguage(locale)
  const parts = new Intl.DateTimeFormat(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone
  }).formatToParts(date)
  const text = LONG_DATES[language]({
    // The weekdays of dayjs in Vietnamese are lowercase, those of Intl not
    weekday:
      language === 'vi'
        ? getPart(parts, 'weekday').toLowerCase()
        : getPart(parts, 'weekday'),
    day: getPart(parts, 'day'),
    month: getPart(parts, 'month'),
    year: getPart(parts, 'year')
  })
  return CAPITALIZED.includes(language) ? capitalize(text) : text
}

/** The hours, on 24 hours: "08:30" */
function formatTime(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone
  }).formatToParts(date)
  return `${getPart(parts, 'hour')}:${getPart(parts, 'minute')}`
}

/** "08:30 - 09:00" */
export function formatTimeRange(
  start: Date,
  end: Date,
  timeZone: string
): string {
  return `${formatTime(start, timeZone)} - ${formatTime(end, timeZone)}`
}

/** "(UTC+1) Europe/Paris", its offset on the day of the event */
export function formatTimeZone(timeZone: string, date: Date): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'shortOffset'
  }).formatToParts(date)
  const offset = getPart(parts, 'timeZoneName').replace('GMT', 'UTC')
  return `(${offset}) ${timeZone.replace(/_/g, ' ')}`
}

/** Whether both dates are on the same day, in the time zone */
export function isSameDay(start: Date, end: Date, timeZone: string): boolean {
  const day = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone
  })
  return day.format(start) === day.format(end)
}
