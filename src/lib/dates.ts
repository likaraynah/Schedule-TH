const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
]

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
]

export const WEEKDAY_SHORT = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.']
export const WEEKDAY_FULL = ['จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์', 'อาทิตย์']

export function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function parseISODate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, (month ?? 1) - 1, day ?? 1)
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function addDays(iso: string, amount: number): string {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + amount)
  return toISODate(date)
}

export function startOfWeekMonday(iso: string): string {
  const date = parseISODate(iso)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  return toISODate(date)
}

export function weekDates(iso: string): string[] {
  const start = startOfWeekMonday(iso)
  return Array.from({ length: 7 }, (_, index) => addDays(start, index))
}

export function monthDates(year: number, monthIndex: number): string[] {
  const last = new Date(year, monthIndex + 1, 0).getDate()
  return Array.from({ length: last }, (_, index) => toISODate(new Date(year, monthIndex, index + 1)))
}

export function weekdayIndexMonday(iso: string): number {
  const day = parseISODate(iso).getDay()
  return day === 0 ? 6 : day - 1
}

export function formatThaiDate(iso: string, style: 'full' | 'short' | 'day' = 'full'): string {
  const date = parseISODate(iso)
  const weekday = WEEKDAY_FULL[weekdayIndexMonday(iso)]
  const day = date.getDate()
  const month = style === 'short' ? THAI_MONTHS_SHORT[date.getMonth()] : THAI_MONTHS[date.getMonth()]
  const year = date.getFullYear() + 543
  if (style === 'day') return `${day}`
  if (style === 'short') return `${day} ${month}`
  return `${weekday}ที่ ${day} ${month} ${year}`
}

export function formatThaiMonth(year: number, monthIndex: number): string {
  return `${THAI_MONTHS[monthIndex]} ${year + 543}`
}

export function formatWeekRange(iso: string): string {
  const days = weekDates(iso)
  const start = parseISODate(days[0])
  const end = parseISODate(days[6])
  const startText = `${start.getDate()} ${THAI_MONTHS_SHORT[start.getMonth()]}`
  const endText = `${end.getDate()} ${THAI_MONTHS_SHORT[end.getMonth()]} ${end.getFullYear() + 543}`
  return `${startText} – ${endText}`
}

export function compareISO(a: string, b: string): number {
  return a.localeCompare(b)
}

export function isValidISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = parseISODate(value)
  return toISODate(date) === value
}

export function parseFlexibleDate(value: string): string | null {
  const trimmed = value.trim()
  if (isValidISODate(trimmed)) return trimmed
  const slash = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/)
  if (!slash) return null
  const day = Number(slash[1])
  const month = Number(slash[2])
  let year = Number(slash[3])
  if (year > 2400) year -= 543
  const iso = `${year}-${pad2(month)}-${pad2(day)}`
  return isValidISODate(iso) ? iso : null
}
