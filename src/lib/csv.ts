import type { AppState, AttendanceStatus, DayRecord, Employee, Shift } from '../types'
import { STATUS_LABEL } from '../types'
import { parseFlexibleDate } from './dates'
import { uid } from './ids'
import { isValidTime, normalizeTimeInput, suggestStatus } from './time'
import { todayISO } from './dates'

export type CsvKind = 'schedule' | 'employees'

export type ParsedCsv = {
  headers: string[]
  rows: string[][]
}

export type ImportIssue = {
  row: number
  message: string
}

export type ScheduleImportRow = {
  date: string
  employeeId: string
  fullName: string
  position: string
  phone: string
  shiftCode: string
  shiftName: string
  shiftStart: string
  shiftEnd: string
  checkIn: string
  checkOut: string
  status: AttendanceStatus | ''
  note: string
}

export type EmployeeImportRow = {
  employeeId: string
  fullName: string
  position: string
  phone: string
}

export type ImportPreview =
  | {
      kind: 'employees'
      rows: EmployeeImportRow[]
      issues: ImportIssue[]
    }
  | {
      kind: 'schedule'
      rows: ScheduleImportRow[]
      issues: ImportIssue[]
    }

const EMPLOYEE_HEADERS = ['employeeId', 'fullName', 'position', 'phone']
const SCHEDULE_HEADERS = [
  'date',
  'employeeId',
  'fullName',
  'position',
  'phone',
  'shiftCode',
  'shiftName',
  'shiftStart',
  'shiftEnd',
  'checkIn',
  'checkOut',
  'status',
  'note',
]

const STATUS_ALIASES: Record<string, AttendanceStatus> = {
  normal: 'normal',
  late: 'late',
  absent: 'absent',
  leave: 'leave',
  dayoff: 'dayoff',
  ปกติ: 'normal',
  มาสาย: 'late',
  ขาดงาน: 'absent',
  ลางาน: 'leave',
  วันหยุด: 'dayoff',
}

export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

export function parseCsv(text: string): ParsedCsv {
  const source = stripBom(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i]
    if (inQuotes) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        field += char
      }
      continue
    }
    if (char === '"') {
      inQuotes = true
      continue
    }
    if (char === ',') {
      row.push(field)
      field = ''
      continue
    }
    if (char === '\n') {
      row.push(field)
      rows.push(row)
      row = []
      field = ''
      continue
    }
    field += char
  }

  if (inQuotes) {
    throw new Error('ไฟล์ CSV มีเครื่องหมายคำพูดที่ไม่ปิด')
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field)
    rows.push(row)
  }

  const cleaned = rows.filter((item) => item.some((cell) => cell.trim() !== ''))
  if (cleaned.length === 0) {
    throw new Error('ไฟล์ว่างหรือไม่มีข้อมูล')
  }

  const headers = cleaned[0].map((header) => header.trim())
  return { headers, rows: cleaned.slice(1) }
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

export function toCsv(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows].map((row) => row.map((cell) => escapeCsv(cell ?? '')).join(','))
  return `${lines.join('\r\n')}\r\n`
}

export function withBom(csv: string): string {
  return `\uFEFF${csv}`
}

function headerIndex(headers: string[], name: string): number {
  return headers.findIndex((header) => header.toLowerCase() === name.toLowerCase())
}

export function detectCsvKind(headers: string[]): CsvKind | null {
  const lower = headers.map((header) => header.toLowerCase())
  const hasDate = lower.includes('date')
  const hasEmployee = lower.includes('employeeid')
  const hasName = lower.includes('fullname')
  if (hasDate && hasEmployee) return 'schedule'
  if (hasEmployee && hasName && !hasDate) return 'employees'
  return null
}

function cell(row: string[], headers: string[], name: string): string {
  const index = headerIndex(headers, name)
  if (index < 0) return ''
  return (row[index] ?? '').trim()
}

function parseStatus(value: string): AttendanceStatus | '' | null {
  if (!value) return ''
  return STATUS_ALIASES[value] ?? STATUS_ALIASES[value.toLowerCase()] ?? null
}

export function previewImport(text: string, forcedKind?: CsvKind | 'auto'): ImportPreview {
  const parsed = parseCsv(text)
  const detected = detectCsvKind(parsed.headers)
  const kind = !forcedKind || forcedKind === 'auto' ? detected : forcedKind
  if (!kind) {
    throw new Error('ไม่สามารถระบุประเภทไฟล์ได้ กรุณาเลือกชนิดไฟล์เป็นรายชื่อพนักงานหรือตารางงาน')
  }

  if (kind === 'employees') {
    const missing = EMPLOYEE_HEADERS.filter((header) => headerIndex(parsed.headers, header) < 0)
    if (missing.length > 0) {
      throw new Error(`ไฟล์รายชื่อพนักงานขาดคอลัมน์: ${missing.join(', ')}`)
    }
    const issues: ImportIssue[] = []
    const rows: EmployeeImportRow[] = []
    const seen = new Set<string>()
    parsed.rows.forEach((row, index) => {
      const employeeId = cell(row, parsed.headers, 'employeeId')
      const fullName = cell(row, parsed.headers, 'fullName')
      const position = cell(row, parsed.headers, 'position')
      const phone = cell(row, parsed.headers, 'phone')
      const rowNumber = index + 2
      if (!employeeId) issues.push({ row: rowNumber, message: 'ไม่มีรหัสพนักงาน' })
      if (!fullName) issues.push({ row: rowNumber, message: 'ไม่มีชื่อ-สกุล' })
      if (employeeId && seen.has(employeeId)) {
        issues.push({ row: rowNumber, message: `รหัสพนักงานซ้ำในไฟล์: ${employeeId}` })
      }
      if (employeeId) seen.add(employeeId)
      if (employeeId && fullName) {
        rows.push({ employeeId, fullName, position, phone })
      }
    })
    return { kind, rows, issues }
  }

  const required = ['date', 'employeeId']
  const missing = required.filter((header) => headerIndex(parsed.headers, header) < 0)
  if (missing.length > 0) {
    throw new Error(`ไฟล์ตารางงานขาดคอลัมน์: ${missing.join(', ')}`)
  }

  const issues: ImportIssue[] = []
  const rows: ScheduleImportRow[] = []
  parsed.rows.forEach((row, index) => {
    const rowNumber = index + 2
    const dateRaw = cell(row, parsed.headers, 'date')
    const date = parseFlexibleDate(dateRaw)
    const employeeId = cell(row, parsed.headers, 'employeeId')
    const checkIn = normalizeTimeInput(cell(row, parsed.headers, 'checkIn'))
    const checkOut = normalizeTimeInput(cell(row, parsed.headers, 'checkOut'))
    const shiftStart = normalizeTimeInput(cell(row, parsed.headers, 'shiftStart'))
    const shiftEnd = normalizeTimeInput(cell(row, parsed.headers, 'shiftEnd'))
    const status = parseStatus(cell(row, parsed.headers, 'status'))

    if (!date) issues.push({ row: rowNumber, message: `วันที่ไม่ถูกต้อง: ${dateRaw || '(ว่าง)'}` })
    if (!employeeId) issues.push({ row: rowNumber, message: 'ไม่มีรหัสพนักงาน' })
    if (checkIn && !isValidTime(checkIn)) issues.push({ row: rowNumber, message: `เวลาเข้างานไม่ถูกต้อง: ${checkIn}` })
    if (checkOut && !isValidTime(checkOut)) issues.push({ row: rowNumber, message: `เวลาออกงานไม่ถูกต้อง: ${checkOut}` })
    if (shiftStart && !isValidTime(shiftStart)) issues.push({ row: rowNumber, message: `เวลาเริ่มผลัดไม่ถูกต้อง: ${shiftStart}` })
    if (shiftEnd && !isValidTime(shiftEnd)) issues.push({ row: rowNumber, message: `เวลาสิ้นสุดผลัดไม่ถูกต้อง: ${shiftEnd}` })
    if (status === null) issues.push({ row: rowNumber, message: `สถานะไม่ถูกต้อง: ${cell(row, parsed.headers, 'status')}` })

    if (date && employeeId && status !== null && (!checkIn || isValidTime(checkIn)) && (!checkOut || isValidTime(checkOut))) {
      rows.push({
        date,
        employeeId,
        fullName: cell(row, parsed.headers, 'fullName'),
        position: cell(row, parsed.headers, 'position'),
        phone: cell(row, parsed.headers, 'phone'),
        shiftCode: cell(row, parsed.headers, 'shiftCode'),
        shiftName: cell(row, parsed.headers, 'shiftName'),
        shiftStart: shiftStart && isValidTime(shiftStart) ? shiftStart : '',
        shiftEnd: shiftEnd && isValidTime(shiftEnd) ? shiftEnd : '',
        checkIn: checkIn && isValidTime(checkIn) ? checkIn : '',
        checkOut: checkOut && isValidTime(checkOut) ? checkOut : '',
        status,
        note: cell(row, parsed.headers, 'note'),
      })
    }
  })

  return { kind: 'schedule', rows, issues }
}

function findShift(shifts: Shift[], code: string, name: string): Shift | undefined {
  const codeKey = code.trim().toLowerCase()
  const nameKey = name.trim().toLowerCase()
  return (
    shifts.find((shift) => shift.code.toLowerCase() === codeKey && codeKey) ||
    shifts.find((shift) => shift.name.toLowerCase() === nameKey && nameKey)
  )
}

function ensureShift(shifts: Shift[], row: ScheduleImportRow): { shifts: Shift[]; shift: Shift | undefined } {
  if (!row.shiftCode && !row.shiftName) return { shifts, shift: undefined }
  const existing = findShift(shifts, row.shiftCode, row.shiftName)
  if (existing) return { shifts, shift: existing }
  const isDayOff = /หยุด|off/i.test(`${row.shiftCode} ${row.shiftName}`) || (!row.shiftStart && !row.shiftEnd)
  const created: Shift = {
    id: uid('shift'),
    name: row.shiftName || row.shiftCode || 'ผลัดใหม่',
    code: row.shiftCode || row.shiftName.slice(0, 2) || 'N',
    start: row.shiftStart || (isDayOff ? '00:00' : '09:00'),
    end: row.shiftEnd || (isDayOff ? '00:00' : '18:00'),
    color: isDayOff ? '#64748B' : '#0F766E',
    isDayOff,
  }
  return { shifts: [...shifts, created], shift: created }
}

function upsertEmployee(employees: Employee[], row: { employeeId: string; fullName: string; position: string; phone: string }): Employee[] {
  const index = employees.findIndex((employee) => employee.employeeId === row.employeeId)
  if (index >= 0) {
    const current = employees[index]
    const next = [...employees]
    next[index] = {
      ...current,
      fullName: row.fullName || current.fullName,
      position: row.position || current.position,
      phone: row.phone || current.phone,
    }
    return next
  }
  return [
    ...employees,
    {
      id: uid('emp'),
      employeeId: row.employeeId,
      fullName: row.fullName || row.employeeId,
      position: row.position,
      phone: row.phone,
    },
  ]
}

export function applyImport(state: AppState, preview: ImportPreview, mode: 'merge' | 'replace'): AppState {
  if (preview.kind === 'employees') {
    if (mode === 'replace') {
      const previous = new Map(state.employees.map((employee) => [employee.employeeId, employee]))
      const employees = preview.rows.map((row) => {
        const old = previous.get(row.employeeId)
        return {
          id: old?.id ?? uid('emp'),
          employeeId: row.employeeId,
          fullName: row.fullName,
          position: row.position,
          phone: row.phone,
        }
      })
      const keptKeys = new Set(employees.map((employee) => employee.id))
      return {
        ...state,
        employees,
        records: state.records.filter((record) => keptKeys.has(record.employeeKey)),
      }
    }

    let employees = [...state.employees]
    for (const row of preview.rows) employees = upsertEmployee(employees, row)
    return { ...state, employees }
  }

  let employees = mode === 'replace' ? [...state.employees] : [...state.employees]
  let shifts = [...state.shifts]
  const importedRecords: DayRecord[] = []

  for (const row of preview.rows) {
    employees = upsertEmployee(employees, {
      employeeId: row.employeeId,
      fullName: row.fullName,
      position: row.position,
      phone: row.phone,
    })
    const ensured = ensureShift(shifts, row)
    shifts = ensured.shifts
    const employee = employees.find((item) => item.employeeId === row.employeeId)
    if (!employee) continue
    importedRecords.push({
      employeeKey: employee.id,
      date: row.date,
      shiftId: ensured.shift?.id ?? null,
      checkIn: row.checkIn,
      checkOut: row.checkOut,
      status: row.status,
      note: row.note,
    })
  }

  if (mode === 'replace') {
    return { employees, shifts, records: importedRecords }
  }

  const map = new Map(state.records.map((record) => [`${record.employeeKey}|${record.date}`, record]))
  for (const record of importedRecords) {
    map.set(`${record.employeeKey}|${record.date}`, record)
  }
  return { employees, shifts, records: [...map.values()] }
}

export function exportEmployeesCsv(state: AppState): string {
  const rows = [...state.employees]
    .sort((a, b) => a.employeeId.localeCompare(b.employeeId, 'th'))
    .map((employee) => [employee.employeeId, employee.fullName, employee.position, employee.phone])
  return toCsv(EMPLOYEE_HEADERS, rows)
}

export function exportScheduleCsv(state: AppState, dates?: string[]): string {
  const today = todayISO()
  const employeeById = new Map(state.employees.map((employee) => [employee.id, employee]))
  const shiftById = new Map(state.shifts.map((shift) => [shift.id, shift]))
  const dateSet = dates ? new Set(dates) : null

  const records = state.records
    .filter((record) => employeeById.has(record.employeeKey))
    .filter((record) => (dateSet ? dateSet.has(record.date) : true))
    .sort((a, b) => a.date.localeCompare(b.date) || a.employeeKey.localeCompare(b.employeeKey))

  const rows = records.map((record) => {
    const employee = employeeById.get(record.employeeKey)
    const shift = record.shiftId ? shiftById.get(record.shiftId) : undefined
    const status = suggestStatus(record, shift, record.date, today)
    return [
      record.date,
      employee?.employeeId ?? '',
      employee?.fullName ?? '',
      employee?.position ?? '',
      employee?.phone ?? '',
      shift?.code ?? '',
      shift?.name ?? '',
      shift?.isDayOff ? '' : (shift?.start ?? ''),
      shift?.isDayOff ? '' : (shift?.end ?? ''),
      record.checkIn,
      record.checkOut,
      status ? STATUS_LABEL[status] : '',
      record.note,
    ]
  })

  return toCsv(SCHEDULE_HEADERS, rows)
}

export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
