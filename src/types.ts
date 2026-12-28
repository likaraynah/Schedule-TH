export type AttendanceStatus = 'normal' | 'late' | 'absent' | 'leave' | 'dayoff'

export type Shift = {
  id: string
  name: string
  code: string
  start: string
  end: string
  color: string
  isDayOff: boolean
}

export type Employee = {
  id: string
  employeeId: string
  fullName: string
  position: string
  phone: string
}

export type DayRecord = {
  employeeKey: string
  date: string
  shiftId: string | null
  checkIn: string
  checkOut: string
  status: AttendanceStatus | ''
  note: string
}

export type AppState = {
  employees: Employee[]
  shifts: Shift[]
  records: DayRecord[]
}

export type ViewId = 'daily' | 'weekly' | 'monthly' | 'overview' | 'manage'

export type ManageTab = 'employees' | 'shifts' | 'data'

export const STATUS_LABEL: Record<AttendanceStatus, string> = {
  normal: 'ปกติ',
  late: 'มาสาย',
  absent: 'ขาดงาน',
  leave: 'ลางาน',
  dayoff: 'วันหยุด',
}

export const STATUS_OPTIONS: AttendanceStatus[] = ['normal', 'late', 'absent', 'leave', 'dayoff']
