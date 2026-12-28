import type { AppState, DayRecord, Employee, Shift } from '../types'
import { uid } from './ids'

export function recordKey(employeeKey: string, date: string): string {
  return `${employeeKey}|${date}`
}

export function getRecord(state: AppState, employeeKey: string, date: string): DayRecord {
  return (
    state.records.find((record) => record.employeeKey === employeeKey && record.date === date) ?? {
      employeeKey,
      date,
      shiftId: null,
      checkIn: '',
      checkOut: '',
      status: '',
      note: '',
    }
  )
}

export function upsertRecord(state: AppState, next: DayRecord): AppState {
  const index = state.records.findIndex(
    (record) => record.employeeKey === next.employeeKey && record.date === next.date,
  )
  const records = [...state.records]
  if (index >= 0) records[index] = next
  else records.push(next)
  return { ...state, records }
}

export function shiftById(state: AppState, shiftId: string | null): Shift | undefined {
  if (!shiftId) return undefined
  return state.shifts.find((shift) => shift.id === shiftId)
}

export function employeeMatches(employee: Employee, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [employee.employeeId, employee.fullName, employee.position, employee.phone]
    .join(' ')
    .toLowerCase()
    .includes(needle)
}

export function phoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, '')
  return digits ? `tel:${digits}` : ''
}

export function nextEmployeeCode(employees: Employee[]): string {
  const numbers = employees
    .map((employee) => employee.employeeId.match(/(\d+)$/)?.[1])
    .filter((value): value is string => Boolean(value))
    .map(Number)
  const next = (numbers.length ? Math.max(...numbers) : 0) + 1
  return `EMP-${String(next).padStart(3, '0')}`
}

export function createEmployeeId(): string {
  return uid('emp')
}
