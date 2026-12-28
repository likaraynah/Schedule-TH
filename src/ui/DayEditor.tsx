import { useState } from 'react'
import type { AppState, AttendanceStatus, DayRecord } from '../types'
import { STATUS_LABEL, STATUS_OPTIONS } from '../types'
import { formatThaiDate } from '../lib/dates'
import { getRecord, shiftById } from '../lib/records'
import { formatDuration, isLate, isValidTime, normalizeTimeInput, nowHHMM, scheduledMinutes, suggestStatus, workedMinutes } from '../lib/time'
import { todayISO } from '../lib/dates'
import { Modal } from './Modal'
import { ShiftPill, StatusBadge } from './bits'

type Props = {
  state: AppState
  employeeKey: string
  date: string
  onClose: () => void
  onSave: (record: DayRecord) => void
}

export function DayEditor({ state, employeeKey, date, onClose, onSave }: Props) {
  const employee = state.employees.find((item) => item.id === employeeKey)
  const existing = getRecord(state, employeeKey, date)
  const [shiftId, setShiftId] = useState(existing.shiftId ?? '')
  const [checkIn, setCheckIn] = useState(existing.checkIn)
  const [checkOut, setCheckOut] = useState(existing.checkOut)
  const [status, setStatus] = useState<AttendanceStatus | ''>(existing.status)
  const [note, setNote] = useState(existing.note)
  const [error, setError] = useState('')

  const shift = shiftById(state, shiftId || null)
  const draft: DayRecord = {
    employeeKey,
    date,
    shiftId: shiftId || null,
    checkIn: normalizeTimeInput(checkIn),
    checkOut: normalizeTimeInput(checkOut),
    status,
    note: note.trim(),
  }
  const shownStatus = suggestStatus(draft, shift, date, todayISO())
  const hours = workedMinutes(draft)
  const planned = scheduledMinutes(shift)

  const overnightHint =
    draft.checkIn && draft.checkOut && draft.checkOut < draft.checkIn
      ? 'ระบบนับชั่วโมงข้ามคืนให้อัตโนมัติ'
      : ''

  function applyNow(kind: 'in' | 'out') {
    const now = nowHHMM()
    if (kind === 'in') {
      setCheckIn(now)
      if (!status && shift && !shift.isDayOff) {
        setStatus(isLate(now, shift) ? 'late' : 'normal')
      }
    } else {
      setCheckOut(now)
    }
  }

  function save() {
    const nextIn = normalizeTimeInput(checkIn)
    const nextOut = normalizeTimeInput(checkOut)
    if (nextIn && !isValidTime(nextIn)) {
      setError('เวลาเข้างานต้องเป็นรูปแบบ HH:MM')
      return
    }
    if (nextOut && !isValidTime(nextOut)) {
      setError('เวลาออกงานต้องเป็นรูปแบบ HH:MM')
      return
    }
    if (nextOut && !nextIn) {
      setError('กรุณาระบุเวลาเข้างานก่อนเวลาออกงาน')
      return
    }
    const nextShift = shiftById(state, shiftId || null)
    let nextStatus = status || shownStatus
    if (nextShift?.isDayOff) nextStatus = 'dayoff'
    else if (nextStatus === 'dayoff') nextStatus = shownStatus === 'dayoff' ? '' : shownStatus
    onSave({
      ...draft,
      checkIn: nextIn,
      checkOut: nextOut,
      status: nextStatus,
    })
  }

  if (!employee) return null

  return (
    <Modal title={employee.fullName} subtitle={`${employee.employeeId} · ${formatThaiDate(date)}`} onClose={onClose}>
      <div className="row" style={{ marginTop: 10 }}>
        <ShiftPill shift={shift} />
        <StatusBadge status={shownStatus} />
      </div>
      <div className="form-grid">
        <label className="lbl">
          ผลัดของวันนี้
          <select
            className="select"
            value={shiftId}
            onChange={(event) => {
              const nextId = event.target.value
              setShiftId(nextId)
              const nextShift = state.shifts.find((item) => item.id === nextId)
              if (nextShift?.isDayOff) setStatus('dayoff')
              else if (status === 'dayoff') setStatus('')
            }}
          >
            <option value="">ยังไม่กำหนดผลัด</option>
            {state.shifts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} ({item.code}) {item.isDayOff ? '' : `${item.start}–${item.end}`}
              </option>
            ))}
          </select>
        </label>
        <div className="times">
          <div className="time-box">
            <span>เวลาตามผลัด</span>
            <strong className="tabular">{shift && !shift.isDayOff ? `${shift.start}–${shift.end}` : '—'}</strong>
          </div>
          <div className="time-box">
            <span>ชั่วโมงตามตาราง</span>
            <strong className="tabular">{formatDuration(planned)}</strong>
          </div>
          <div className="time-box">
            <span>ชั่วโมงทำงานจริง</span>
            <strong className="tabular">{formatDuration(hours)}</strong>
          </div>
        </div>
        <div className="actions">
          <button className="btn" type="button" onClick={() => applyNow('in')}>
            เช็กอินตอนนี้
          </button>
          <button className="btn gold" type="button" onClick={() => applyNow('out')}>
            เช็กเอาต์ตอนนี้
          </button>
        </div>
        <label className="lbl">
          เวลาเข้างาน
          <input className="field tabular" value={checkIn} onChange={(event) => setCheckIn(event.target.value)} placeholder="HH:MM" inputMode="numeric" />
        </label>
        <label className="lbl">
          เวลาออกงาน
          <input className="field tabular" value={checkOut} onChange={(event) => setCheckOut(event.target.value)} placeholder="HH:MM" inputMode="numeric" />
        </label>
        {overnightHint ? <p className="emp-meta">{overnightHint}</p> : null}
        <label className="lbl">
          สถานะ
          <select className="select" value={status} onChange={(event) => setStatus(event.target.value as AttendanceStatus | '')}>
            <option value="">คำนวณอัตโนมัติ</option>
            {STATUS_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {STATUS_LABEL[item]}
              </option>
            ))}
          </select>
        </label>
        <label className="lbl">
          หมายเหตุ
          <textarea className="field" value={note} onChange={(event) => setNote(event.target.value)} placeholder="เช่น ลากิจ หรือมาสายเพราะรถติด" />
        </label>
        {error ? <p className="issue">{error}</p> : null}
        <div className="actions">
          <button className="btn secondary" type="button" onClick={onClose}>
            ยกเลิก
          </button>
          <button className="btn" type="button" onClick={save}>
            บันทึก
          </button>
        </div>
      </div>
    </Modal>
  )
}
