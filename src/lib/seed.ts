import type { AppState, AttendanceStatus, DayRecord, Employee, Shift } from '../types'
import { addDays, monthDates, startOfWeekMonday, toISODate } from './dates'
import { isLate } from './time'

export function emptyState(): AppState {
  return {
    employees: [],
    shifts: defaultShifts(),
    records: [],
  }
}

export function defaultShifts(): Shift[] {
  return [
    { id: 'shift-morning', name: 'กะเช้า', code: 'ช', start: '07:00', end: '15:00', color: '#C9842A', isDayOff: false },
    { id: 'shift-afternoon', name: 'กะบ่าย', code: 'บ', start: '15:00', end: '23:00', color: '#2F6FED', isDayOff: false },
    { id: 'shift-night', name: 'กะดึก', code: 'ด', start: '23:00', end: '07:00', color: '#5B4B8A', isDayOff: false },
    { id: 'shift-off', name: 'วันหยุด', code: 'ห', start: '00:00', end: '00:00', color: '#6B7280', isDayOff: true },
  ]
}

const SAMPLE_EMPLOYEES: Employee[] = [
  { id: 'emp-001', employeeId: 'EMP-001', fullName: 'สมชาย วงศ์สุวรรณ', position: 'หัวหน้ากะ', phone: '081-234-5601' },
  { id: 'emp-002', employeeId: 'EMP-002', fullName: 'ศิริพร แสงทอง', position: 'พยาบาล', phone: '089-111-2202' },
  { id: 'emp-003', employeeId: 'EMP-003', fullName: 'อนุชา พรหมมา', position: 'เจ้าหน้าที่รักษาความปลอดภัย', phone: '086-555-3303' },
  { id: 'emp-004', employeeId: 'EMP-004', fullName: 'นภาพร จันทร์เพ็ญ', position: 'พนักงานต้อนรับ', phone: '092-444-4404' },
  { id: 'emp-005', employeeId: 'EMP-005', fullName: 'วิชัย รัตนชัย', position: 'ช่างเทคนิค', phone: '081-777-5505' },
  { id: 'emp-006', employeeId: 'EMP-006', fullName: 'กมลชนก บุญมี', position: 'พนักงานคลังสินค้า', phone: '095-888-6606' },
  { id: 'emp-007', employeeId: 'EMP-007', fullName: 'ธนกร ศรีสุข', position: 'พนักงานขาย', phone: '083-999-7707' },
  { id: 'emp-008', employeeId: 'EMP-008', fullName: 'ปิยะดา มณีรัตน์', position: 'พนักงานบัญชี', phone: '091-222-8808' },
]

function shiftFor(employeeIndex: number, dayIndex: number, shifts: Shift[]): Shift {
  const cycle = [shifts[0], shifts[1], shifts[2], shifts[3]]
  return cycle[(employeeIndex + dayIndex) % cycle.length]
}

function sampleTimes(shift: Shift, employeeIndex: number, date: string, today: string): Pick<DayRecord, 'checkIn' | 'checkOut' | 'status' | 'note'> {
  if (shift.isDayOff) {
    return { checkIn: '', checkOut: '', status: 'dayoff', note: '' }
  }
  if (date > today) {
    return { checkIn: '', checkOut: '', status: '', note: '' }
  }
  if (date === today) {
    if (employeeIndex % 3 === 0) {
      const late = employeeIndex === 0
      const checkIn = late ? addMinutes(shift.start, 12) : shift.start
      return {
        checkIn,
        checkOut: '',
        status: late ? 'late' : 'normal',
        note: late ? 'รถติด' : '',
      }
    }
    return { checkIn: '', checkOut: '', status: '', note: '' }
  }

  if (employeeIndex === 5 && date.endsWith('-03')) {
    return { checkIn: '', checkOut: '', status: 'leave', note: 'ลากิจ' }
  }
  if (employeeIndex === 2 && date.endsWith('-05')) {
    return { checkIn: '', checkOut: '', status: 'absent', note: '' }
  }

  const late = (employeeIndex + Number(date.slice(-2))) % 7 === 0
  const checkIn = late ? addMinutes(shift.start, 18) : addMinutes(shift.start, employeeIndex % 2 === 0 ? -4 : 0)
  const checkOut = addMinutes(shift.end, employeeIndex % 3 === 0 ? 6 : 0)
  const status: AttendanceStatus = late || isLate(checkIn, shift) ? 'late' : 'normal'
  return { checkIn, checkOut, status, note: late ? 'มาสายเล็กน้อย' : '' }
}

function addMinutes(time: string, amount: number): string {
  const [hours, minutes] = time.split(':').map(Number)
  let total = hours * 60 + minutes + amount
  total = ((total % (24 * 60)) + 24 * 60) % (24 * 60)
  const nextHours = Math.floor(total / 60)
  const nextMinutes = total % 60
  return `${String(nextHours).padStart(2, '0')}:${String(nextMinutes).padStart(2, '0')}`
}

export function createSeedState(now = new Date()): AppState {
  const today = toISODate(now)
  const shifts = defaultShifts()
  const employees = SAMPLE_EMPLOYEES.map((employee) => ({ ...employee }))
  const year = now.getFullYear()
  const month = now.getMonth()
  const dates = monthDates(year, month)
  const records: DayRecord[] = []

  employees.forEach((employee, employeeIndex) => {
    dates.forEach((date, dayIndex) => {
      const shift = shiftFor(employeeIndex, dayIndex, shifts)
      const times = sampleTimes(shift, employeeIndex, date, today)
      records.push({
        employeeKey: employee.id,
        date,
        shiftId: shift.id,
        ...times,
      })
    })
  })

  const seededDates = new Set(dates)
  const weekStart = startOfWeekMonday(today)
  for (let offset = -7; offset <= 14; offset += 1) {
    const date = addDays(weekStart, offset)
    if (seededDates.has(date)) continue
    seededDates.add(date)
    employees.forEach((employee, employeeIndex) => {
      const shift = shiftFor(employeeIndex, offset + 7, shifts)
      records.push({
        employeeKey: employee.id,
        date,
        shiftId: shift.id,
        ...sampleTimes(shift, employeeIndex, date, today),
      })
    })
  }

  return { employees, shifts, records }
}
