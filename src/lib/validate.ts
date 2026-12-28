import type { Employee, Shift } from '../types'
import { isValidTime } from './time'

export function validateEmployee(
  draft: Pick<Employee, 'employeeId' | 'fullName' | 'position' | 'phone'>,
  employees: Employee[],
  editingId?: string,
): string | null {
  if (!draft.employeeId.trim()) return 'กรุณากรอกรหัสพนักงาน'
  if (!draft.fullName.trim()) return 'กรุณากรอกชื่อ-สกุล'
  if (!draft.position.trim()) return 'กรุณากรอกตำแหน่ง'
  if (!draft.phone.trim()) return 'กรุณากรอกเบอร์โทรศัพท์'
  const digits = draft.phone.replace(/\D/g, '')
  if (digits.length < 9 || digits.length > 15) return 'เบอร์โทรศัพท์ไม่ถูกต้อง'
  const duplicate = employees.some(
    (employee) => employee.employeeId.trim() === draft.employeeId.trim() && employee.id !== editingId,
  )
  if (duplicate) return 'รหัสพนักงานนี้มีอยู่แล้ว'
  return null
}

export function validateShift(
  draft: Pick<Shift, 'name' | 'code' | 'start' | 'end' | 'isDayOff'>,
  shifts: Shift[],
  editingId?: string,
): string | null {
  if (!draft.name.trim()) return 'กรุณากรอกชื่อผลัด'
  if (!draft.code.trim()) return 'กรุณากรอกรหัสผลัด'
  const duplicate = shifts.some(
    (shift) => shift.code.trim().toLowerCase() === draft.code.trim().toLowerCase() && shift.id !== editingId,
  )
  if (duplicate) return 'รหัสผลัดนี้มีอยู่แล้ว'
  if (!draft.isDayOff) {
    if (!isValidTime(draft.start) || !isValidTime(draft.end)) return 'กรุณาระบุเวลาเริ่มและสิ้นสุดเป็น HH:MM'
  }
  return null
}
