import type { ReactNode } from 'react'
import type { AttendanceStatus, Shift } from '../types'
import { STATUS_LABEL } from '../types'

export function ShiftPill({ shift }: { shift?: Shift }) {
  if (!shift) return <span className="badge pending">ยังไม่กำหนดผลัด</span>
  return (
    <span className="shift-pill" style={{ background: shift.color }}>
      {shift.code} · {shift.name}
    </span>
  )
}

export function StatusBadge({ status }: { status: AttendanceStatus | '' }) {
  if (!status) return <span className="badge pending">ยังไม่บันทึก</span>
  return <span className={`badge ${status}`}>{STATUS_LABEL[status]}</span>
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="empty panel">
      <h3>{title}</h3>
      <p>{detail}</p>
      {action ? <div style={{ marginTop: 14 }}>{action}</div> : null}
    </div>
  )
}
