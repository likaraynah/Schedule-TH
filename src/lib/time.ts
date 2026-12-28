import type { AttendanceStatus, DayRecord, Shift } from '../types'

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/

export function isValidTime(value: string): boolean {
  return TIME_RE.test(value)
}

export function nowHHMM(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function timeToMinutes(value: string): number | null {
  if (!isValidTime(value)) return null
  const [hours, minutes] = value.split(':').map(Number)
  return hours * 60 + minutes
}

export const LATE_GRACE_MINUTES = 10

export function minutesBetween(start: string, end: string): number | null {
  const startMinutes = timeToMinutes(start)
  const endMinutes = timeToMinutes(end)
  if (startMinutes === null || endMinutes === null) return null
  let diff = endMinutes - startMinutes
  if (diff < 0) diff += 24 * 60
  return diff
}

export function formatDuration(totalMinutes: number | null): string {
  if (totalMinutes === null || Number.isNaN(totalMinutes)) return '—'
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (minutes === 0) return `${hours} ชม.`
  return `${hours} ชม. ${minutes} น.`
}

export function formatHoursDecimal(totalMinutes: number): string {
  return (totalMinutes / 60).toFixed(1)
}

export function scheduledMinutes(shift: Shift | undefined): number | null {
  if (!shift || shift.isDayOff) return 0
  return minutesBetween(shift.start, shift.end)
}

export function workedMinutes(record: Pick<DayRecord, 'checkIn' | 'checkOut'>): number | null {
  if (!record.checkIn || !record.checkOut) return null
  return minutesBetween(record.checkIn, record.checkOut)
}

export function isOvernight(shift: Shift | undefined): boolean {
  if (!shift || shift.isDayOff) return false
  const start = timeToMinutes(shift.start)
  const end = timeToMinutes(shift.end)
  if (start === null || end === null) return false
  return end <= start
}

export function isLate(checkIn: string, shift: Shift | undefined): boolean {
  if (!shift || shift.isDayOff || !isValidTime(checkIn) || !isValidTime(shift.start)) return false
  const check = timeToMinutes(checkIn)
  const start = timeToMinutes(shift.start)
  if (check === null || start === null) return false
  let minutesAfterStart = check - start
  if (minutesAfterStart < -12 * 60) minutesAfterStart += 24 * 60
  return minutesAfterStart > LATE_GRACE_MINUTES
}

export function suggestStatus(
  record: Pick<DayRecord, 'checkIn' | 'checkOut' | 'status'>,
  shift: Shift | undefined,
  date: string,
  today: string,
): AttendanceStatus | '' {
  if (record.status === 'dayoff' && shift && !shift.isDayOff) {
    // Ignore a leftover day-off status after the shift was changed to a working shift.
  } else if (record.status) {
    return record.status
  }
  if (shift?.isDayOff) return 'dayoff'
  if (record.checkIn) return isLate(record.checkIn, shift) ? 'late' : 'normal'
  if (date < today && shift && !shift.isDayOff) return 'absent'
  return ''
}

export function normalizeTimeInput(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/)
  if (!match) return trimmed
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return trimmed
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}
