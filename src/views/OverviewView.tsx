import { useState } from 'react'
import type { AppState } from '../types'
import { formatThaiDate, formatThaiMonth, formatWeekRange, monthDates, todayISO, weekDates } from '../lib/dates'
import { employeeMatches, getRecord, shiftById } from '../lib/records'
import { EmptyState, ShiftPill, StatusBadge } from '../ui/bits'
import { suggestStatus } from '../lib/time'

type Period = 'day' | 'week' | 'month'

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

export function OverviewView({ state, date, query, shiftFilter, onDate, onQuery, onShiftFilter, onEdit }: Props) {
  const [period, setPeriod] = useState<Period>('day')
  const today = todayISO()
  const current = new Date(`${date}T00:00:00`)
  const days = period === 'day' ? [date] : period === 'week' ? weekDates(date) : monthDates(current.getFullYear(), current.getMonth())
  const employees = state.employees.filter((employee) => employeeMatches(employee, query))

  const focusDay = period === 'day' ? date : days.includes(today) ? today : days[0]

  return (
    <section>
      <div className="spread">
        <div>
          <h2>ภาพรวมทุกคน</h2>
          <p className="emp-meta">ดูทันทีว่าใครเข้าผลัดไหนในวัน สัปดาห์ หรือเดือนนี้</p>
        </div>
        <input className="field tabular" type="date" value={date} onChange={(event) => onDate(event.target.value)} />
      </div>

      <div className="chip-row" style={{ marginTop: 12 }}>
        {([
          ['day', 'รายวัน'],
          ['week', 'รายสัปดาห์'],
          ['month', 'รายเดือน'],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" className={`chip ${period === id ? 'active' : ''}`} onClick={() => setPeriod(id)}>
            {label}
          </button>
        ))}
      </div>

      <p className="emp-meta" style={{ marginTop: 8 }}>
        {period === 'day' ? formatThaiDate(date) : period === 'week' ? formatWeekRange(date) : formatThaiMonth(current.getFullYear(), current.getMonth())}
      </p>

      <div className="filters">
        <input className="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="ค้นหาชื่อ รหัส ตำแหน่ง" />
        <select className="select" value={shiftFilter} onChange={(event) => onShiftFilter(event.target.value)}>
          <option value="">ทุกผลัด</option>
          {state.shifts.map((shift) => (
            <option key={shift.id} value={shift.id}>{shift.name}</option>
          ))}
        </select>
      </div>

      <div className="headcount">
        {state.shifts.map((shift) => {
          const count = employees.filter((employee) => getRecord(state, employee.id, focusDay).shiftId === shift.id).length
          return (
            <div className="metric" key={shift.id}>
              <span>{shift.name}</span>
              <strong className="tabular">{count} คน</strong>
            </div>
          )
        })}
        <div className="metric">
          <span>ยังไม่กำหนด</span>
          <strong className="tabular">
            {employees.filter((employee) => !getRecord(state, employee.id, focusDay).shiftId).length} คน
          </strong>
        </div>
      </div>
      <p className="tiny">จำนวนด้านบนนับจากวันที่ {formatThaiDate(focusDay, 'short')}</p>

      {employees.length === 0 ? (
        <EmptyState title="ไม่พบพนักงาน" detail="ลองค้นหาด้วยชื่อ รหัส หรือตำแหน่งอื่น" />
      ) : (
        <div className="stack" style={{ marginTop: 12 }}>
          {state.shifts
            .filter((shift) => !shiftFilter || shift.id === shiftFilter)
            .map((shift) => {
              const people = employees.filter((employee) =>
                days.some((day) => getRecord(state, employee.id, day).shiftId === shift.id),
              )
              return (
                <section className="panel panel-pad" key={shift.id}>
                  <div className="spread">
                    <ShiftPill shift={shift} />
                    <span className="emp-meta">{people.length} คนในช่วงนี้</span>
                  </div>
                  {people.length === 0 ? (
                    <p className="emp-meta" style={{ marginTop: 8 }}>ยังไม่มีใครอยู่ในผลัดนี้</p>
                  ) : (
                    <div className="cards" style={{ marginTop: 10 }}>
                      {people.map((employee) => {
                        const record = getRecord(state, employee.id, focusDay)
                        const dayShift = shiftById(state, record.shiftId)
                        return (
                          <button
                            key={employee.id}
                            type="button"
                            className="emp-card"
                            style={{ textAlign: 'left' }}
                            onClick={() => onEdit(employee.id, focusDay)}
                          >
                            <div className="emp-head">
                              <div>
                                <div className="emp-name">{employee.fullName}</div>
                                <div className="emp-meta">{employee.employeeId} · {employee.position}</div>
                              </div>
                              <StatusBadge status={suggestStatus(record, dayShift, focusDay, today)} />
                            </div>
                            <div className="tiny">
                              {days
                                .filter((day) => getRecord(state, employee.id, day).shiftId === shift.id)
                                .map((day) => formatThaiDate(day, 'short'))
                                .join(' · ')}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </section>
              )
            })}
        </div>
      )}
    </section>
  )
}
