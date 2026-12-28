import type { AppState } from '../types'
import { addDays, formatThaiDate, todayISO } from '../lib/dates'
import { employeeMatches, getRecord, shiftById } from '../lib/records'
import { formatDuration, scheduledMinutes, suggestStatus, workedMinutes } from '../lib/time'
import { EmptyState, ShiftPill, StatusBadge } from '../ui/bits'

type Props = {
  state: AppState
  date: string
  query: string
  shiftFilter: string
  onDate: (date: string) => void
  onQuery: (value: string) => void
  onShiftFilter: (value: string) => void
  onEdit: (employeeKey: string, date: string) => void
  onQuick: (employeeKey: string, date: string, kind: 'in' | 'out') => void
}

export function DailyView({
  state,
  date,
  query,
  shiftFilter,
  onDate,
  onQuery,
  onShiftFilter,
  onEdit,
  onQuick,
}: Props) {
  const today = todayISO()
  const employees = state.employees.filter((employee) => {
    if (!employeeMatches(employee, query)) return false
    if (!shiftFilter) return true
    return getRecord(state, employee.id, date).shiftId === shiftFilter
  })

  const rows = employees.map((employee) => {
    const record = getRecord(state, employee.id, date)
    const shift = shiftById(state, record.shiftId)
    const status = suggestStatus(record, shift, date, today)
    return { employee, record, shift, status, hours: workedMinutes(record) }
  })

  const checkedIn = rows.filter((row) => row.record.checkIn).length
  const late = rows.filter((row) => row.status === 'late').length
  const absent = rows.filter((row) => row.status === 'absent' || row.status === 'leave').length
  const totalMinutes = rows.reduce((sum, row) => sum + (row.hours ?? 0), 0)

  return (
    <section>
      <div className="spread">
        <div>
          <h2>มุมมองรายวัน</h2>
          <p className="emp-meta">เช็กเวลาเข้า-ออก และดูผลัดของทุกคนในวันที่เลือก</p>
        </div>
        <div className="date-nav">
          <button className="icon-btn" type="button" onClick={() => onDate(addDays(date, -1))} aria-label="วันก่อนหน้า">
            ‹
          </button>
          <input className="field tabular" type="date" value={date} onChange={(event) => onDate(event.target.value)} />
          <button className="icon-btn" type="button" onClick={() => onDate(addDays(date, 1))} aria-label="วันถัดไป">
            ›
          </button>
        </div>
      </div>
      <p className="emp-meta" style={{ marginTop: 8 }}>
        {formatThaiDate(date)}
        {date === today ? ' · วันนี้' : ''}
      </p>

      <div className="metrics">
        <div className="metric"><span>พนักงานที่แสดง</span><strong className="tabular">{rows.length}</strong></div>
        <div className="metric"><span>เช็กอินแล้ว</span><strong className="tabular">{checkedIn}</strong></div>
        <div className="metric"><span>มาสาย</span><strong className="tabular">{late}</strong></div>
        <div className="metric"><span>ชั่วโมงรวม</span><strong className="tabular">{formatDuration(totalMinutes)}</strong></div>
      </div>
      <p className="emp-meta">ขาด/ลา {absent} คน</p>

      <div className="filters">
        <input className="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="ค้นหาชื่อ รหัส ตำแหน่ง หรือเบอร์โทร" />
        <select className="select" value={shiftFilter} onChange={(event) => onShiftFilter(event.target.value)}>
          <option value="">ทุกผลัด</option>
          {state.shifts.map((shift) => (
            <option key={shift.id} value={shift.id}>
              {shift.name}
            </option>
          ))}
        </select>
        <button className="btn secondary" type="button" onClick={() => onDate(today)}>
          ไปที่วันนี้
        </button>
      </div>

      {state.employees.length === 0 ? (
        <EmptyState title="ยังไม่มีพนักงาน" detail="เพิ่มรายชื่อพนักงานก่อน จึงจะบันทึกเวลาเข้า-ออกได้" />
      ) : rows.length === 0 ? (
        <EmptyState title="ไม่พบรายการ" detail="ลองเปลี่ยนคำค้นหา หรือเลือกผลัดอื่น" />
      ) : (
        <div className="cards">
          {rows.map(({ employee, record, shift, status, hours }) => (
            <article className="emp-card" key={employee.id}>
              <div className="emp-head">
                <div>
                  <div className="emp-name">{employee.fullName}</div>
                  <div className="emp-meta">
                    {employee.employeeId} · {employee.position}
                  </div>
                </div>
                <StatusBadge status={status} />
              </div>
              <div className="row">
                <ShiftPill shift={shift} />
                <span className="tiny tabular">
                  ตามตาราง {shift && !shift.isDayOff ? `${shift.start}–${shift.end}` : '—'} · {formatDuration(scheduledMinutes(shift))}
                </span>
              </div>
              <div className="times">
                <div className="time-box"><span>เข้างาน</span><strong className="tabular">{record.checkIn || '—'}</strong></div>
                <div className="time-box"><span>ออกงาน</span><strong className="tabular">{record.checkOut || '—'}</strong></div>
                <div className="time-box"><span>ชั่วโมงจริง</span><strong className="tabular">{formatDuration(hours)}</strong></div>
              </div>
              {record.note ? <p className="emp-meta">หมายเหตุ: {record.note}</p> : null}
              <div className="actions">
                <button className="btn" type="button" onClick={() => onQuick(employee.id, date, 'in')}>
                  เช็กอินตอนนี้
                </button>
                <button className="btn gold" type="button" onClick={() => onQuick(employee.id, date, 'out')}>
                  เช็กเอาต์ตอนนี้
                </button>
                <button className="btn secondary" type="button" onClick={() => onEdit(employee.id, date)}>
                  แก้ไข
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
