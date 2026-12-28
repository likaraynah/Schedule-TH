import { useState } from 'react'
import type { AppState } from '../types'
import { formatThaiDate, formatThaiMonth, monthDates, todayISO, WEEKDAY_SHORT, weekdayIndexMonday } from '../lib/dates'
import { employeeMatches, getRecord, shiftById } from '../lib/records'
import { formatDuration, formatHoursDecimal, suggestStatus, workedMinutes } from '../lib/time'
import { EmptyState } from '../ui/bits'

type Props = {
  state: AppState
  date: string
  query: string
  onDate: (date: string) => void
  onQuery: (value: string) => void
  onEdit: (employeeKey: string, date: string) => void
  onOpenDay: (date: string) => void
}

export function MonthlyView({ state, date, query, onDate, onQuery, onEdit, onOpenDay }: Props) {
  const today = todayISO()
  const current = new Date(`${date}T00:00:00`)
  const year = current.getFullYear()
  const month = current.getMonth()
  const days = monthDates(year, month)
  const [employeeFilter, setEmployeeFilter] = useState('')

  const employees = state.employees.filter((employee) => {
    if (!employeeMatches(employee, query)) return false
    if (employeeFilter && employee.id !== employeeFilter) return false
    return true
  })

  const leading = weekdayIndexMonday(days[0])
  const cells = [...Array.from({ length: leading }, () => ''), ...days]

  const summary = employees.map((employee) => {
    const counts = new Map<string, number>()
    let minutes = 0
    let late = 0
    for (const day of days) {
      const record = getRecord(state, employee.id, day)
      const shift = shiftById(state, record.shiftId)
      if (shift) counts.set(shift.name, (counts.get(shift.name) ?? 0) + 1)
      minutes += workedMinutes(record) ?? 0
      if (suggestStatus(record, shift, day, today) === 'late') late += 1
    }
    return { employee, counts, minutes, late }
  })

  function changeMonth(delta: number) {
    const next = new Date(year, month + delta, 1)
    onDate(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-01`)
  }

  return (
    <section>
      <div className="spread">
        <div>
          <h2>มุมมองรายเดือน</h2>
          <p className="emp-meta">ภาพรวมทั้งเดือน และสรุปชั่วโมงของแต่ละคน</p>
        </div>
        <div className="date-nav">
          <button className="icon-btn" type="button" onClick={() => changeMonth(-1)} aria-label="เดือนก่อน">‹</button>
          <strong>{formatThaiMonth(year, month)}</strong>
          <button className="icon-btn" type="button" onClick={() => changeMonth(1)} aria-label="เดือนถัดไป">›</button>
        </div>
      </div>

      <div className="filters">
        <input className="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="ค้นหาพนักงาน" />
        <select className="select" value={employeeFilter} onChange={(event) => setEmployeeFilter(event.target.value)}>
          <option value="">พนักงานทุกคน</option>
          {state.employees.map((employee) => (
            <option key={employee.id} value={employee.id}>{employee.fullName}</option>
          ))}
        </select>
        <button className="btn secondary" type="button" onClick={() => onDate(today)}>เดือนนี้</button>
      </div>

      <div className="panel panel-pad" style={{ marginBottom: 12 }}>
        <div className="month-grid" style={{ marginBottom: 6 }}>
          {WEEKDAY_SHORT.map((label) => (
            <div key={label} className="tiny" style={{ textAlign: 'center' }}>{label}</div>
          ))}
        </div>
        <div className="month-grid">
          {cells.map((day, index) => {
            if (!day) return <div key={`empty-${index}`} className="month-cell muted" />
            const counts = state.shifts.map((shift) => ({
              shift,
              count: employees.filter((employee) => getRecord(state, employee.id, day).shiftId === shift.id).length,
            })).filter((item) => item.count > 0)
            return (
              <button
                key={day}
                type="button"
                className={`month-cell ${day === today ? 'today' : ''}`}
                onClick={() => onOpenDay(day)}
              >
                <strong className="tabular">{formatThaiDate(day, 'day')}</strong>
                <div className="dot-row">
                  {counts.map((item) => (
                    <span key={item.shift.id} className="dot" style={{ background: item.shift.color }} title={`${item.shift.name} ${item.count}`} />
                  ))}
                </div>
                <div className="tiny month-counts">{counts.map((item) => `${item.shift.code}${item.count}`).join(' ')}</div>
              </button>
            )
          })}
        </div>
      </div>

      {employees.length === 0 ? (
        <EmptyState title="ยังไม่มีข้อมูลรายเดือน" detail="เพิ่มพนักงาน หรือเปลี่ยนตัวกรองเพื่อดูตาราง" />
      ) : (
        <>
          <div className="matrix-wrap" style={{ marginBottom: 12 }}>
            <table className="matrix">
              <thead>
                <tr>
                  <th className="sticky-col">พนักงาน</th>
                  {days.map((day) => (
                    <th key={day} className={day === today ? 'today-col' : ''}>{formatThaiDate(day, 'day')}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {employees.map((employee) => (
                  <tr key={employee.id}>
                    <td className="sticky-col">
                      <div className="emp-name">{employee.fullName}</div>
                      <div className="tiny">{employee.position}</div>
                    </td>
                    {days.map((day) => {
                      const record = getRecord(state, employee.id, day)
                      const shift = shiftById(state, record.shiftId)
                      return (
                        <td key={day} className={day === today ? 'today-col' : ''}>
                          <button className="cell-btn" type="button" onClick={() => onEdit(employee.id, day)}>
                            {shift ? <span className="shift-pill" style={{ background: shift.color }}>{shift.code}</span> : <span className="tiny">—</span>}
                            <span className="tiny tabular">{record.checkIn || ''}</span>
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cards">
            {summary.map(({ employee, counts, minutes, late }) => (
              <article className="emp-card" key={employee.id}>
                <div className="emp-name">{employee.fullName}</div>
                <div className="emp-meta">{employee.employeeId} · {employee.position}</div>
                <div className="row">
                  {[...counts.entries()].map(([name, count]) => (
                    <span className="badge pending" key={name}>{name} {count} วัน</span>
                  ))}
                </div>
                <div className="times">
                  <div className="time-box"><span>ชั่วโมงทำงาน</span><strong className="tabular">{formatDuration(minutes)}</strong></div>
                  <div className="time-box"><span>ชั่วโมงทศนิยม</span><strong className="tabular">{formatHoursDecimal(minutes)}</strong></div>
                  <div className="time-box"><span>มาสาย</span><strong className="tabular">{late} วัน</strong></div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
