import type { AppState } from '../types'
import { addDays, formatThaiDate, formatWeekRange, todayISO, WEEKDAY_SHORT, weekDates } from '../lib/dates'
import { employeeMatches, getRecord, shiftById } from '../lib/records'
import { suggestStatus } from '../lib/time'
import { EmptyState } from '../ui/bits'

type Props = {
  state: AppState
  date: string
  query: string
  shiftFilter: string
  onDate: (date: string) => void
  onQuery: (value: string) => void
  onShiftFilter: (value: string) => void
  onEdit: (employeeKey: string, date: string) => void
}

export function WeeklyView({ state, date, query, shiftFilter, onDate, onQuery, onShiftFilter, onEdit }: Props) {
  const days = weekDates(date)
  const today = todayISO()
  const employees = state.employees.filter((employee) => employeeMatches(employee, query))

  function visible(employeeId: string, day: string) {
    if (!shiftFilter) return true
    return getRecord(state, employeeId, day).shiftId === shiftFilter
  }

  return (
    <section>
      <div className="spread">
        <div>
          <h2>มุมมองรายสัปดาห์</h2>
          <p className="emp-meta">ตารางพนักงานทั้งสัปดาห์ จันทร์ถึงอาทิตย์</p>
        </div>
        <div className="date-nav">
          <button className="icon-btn" type="button" onClick={() => onDate(addDays(date, -7))} aria-label="สัปดาห์ก่อน">
            ‹
          </button>
          <strong>{formatWeekRange(date)}</strong>
          <button className="icon-btn" type="button" onClick={() => onDate(addDays(date, 7))} aria-label="สัปดาห์ถัดไป">
            ›
          </button>
        </div>
      </div>

      <div className="filters">
        <input className="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="ค้นหาชื่อ รหัส หรือตำแหน่ง" />
        <select className="select" value={shiftFilter} onChange={(event) => onShiftFilter(event.target.value)}>
          <option value="">ทุกผลัด</option>
          {state.shifts.map((shift) => (
            <option key={shift.id} value={shift.id}>{shift.name}</option>
          ))}
        </select>
        <button className="btn secondary" type="button" onClick={() => onDate(today)}>สัปดาห์นี้</button>
      </div>

      <div className="headcount">
        {days.map((day) => {
          const counts = state.shifts.map((shift) => ({
            shift,
            count: state.employees.filter((employee) => getRecord(state, employee.id, day).shiftId === shift.id).length,
          }))
          return (
            <div className="metric" key={day}>
              <span>{formatThaiDate(day, 'short')}</span>
              <div className="count-pills">
                {counts.filter((item) => item.count > 0).length === 0 ? (
                  <strong className="tiny">ยังไม่มีตาราง</strong>
                ) : (
                  counts
                    .filter((item) => item.count > 0)
                    .map((item) => (
                      <span key={item.shift.id} className="count-pill" style={{ background: item.shift.color }}>
                        {item.shift.code} {item.count}
                      </span>
                    ))
                )}
              </div>
            </div>
          )
        })}
      </div>

      {employees.length === 0 ? (
        <EmptyState title="ยังไม่มีพนักงาน" detail="เพิ่มพนักงานเพื่อดูตารางรายสัปดาห์" />
      ) : (
        <div className="matrix-wrap">
          <table className="matrix">
            <thead>
              <tr>
                <th className="sticky-col">พนักงาน</th>
                {days.map((day, index) => (
                  <th key={day} className={day === today ? 'today-col' : ''}>
                    {WEEKDAY_SHORT[index]}
                    <div className="tabular">{formatThaiDate(day, 'day')}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => (
                <tr key={employee.id}>
                  <td className="sticky-col">
                    <div className="emp-name">{employee.fullName}</div>
                    <div className="tiny">{employee.employeeId}</div>
                  </td>
                  {days.map((day) => {
                    const record = getRecord(state, employee.id, day)
                    const shift = shiftById(state, record.shiftId)
                    const status = suggestStatus(record, shift, day, today)
                    const dim = !visible(employee.id, day)
                    return (
                      <td key={day} className={day === today ? 'today-col' : ''} style={{ opacity: dim ? 0.28 : 1 }}>
                        <button className="cell-btn" type="button" onClick={() => onEdit(employee.id, day)}>
                          {shift ? (
                            <span className="shift-pill" style={{ background: shift.color }}>{shift.code}</span>
                          ) : (
                            <span className="tiny">—</span>
                          )}
                          <span className="tiny tabular">
                            {record.checkIn || '·'}–{record.checkOut || '·'}
                          </span>
                          {status ? <span className={`badge ${status}`}>{status === 'normal' ? 'ปกติ' : status === 'late' ? 'สาย' : status === 'absent' ? 'ขาด' : status === 'leave' ? 'ลา' : 'หยุด'}</span> : null}
                        </button>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
