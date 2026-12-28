import { useRef, useState } from 'react'
import type { AppState, Employee, ManageTab, Shift } from '../types'
import {
  applyImport,
  downloadTextFile,
  exportEmployeesCsv,
  exportScheduleCsv,
  previewImport,
  withBom,
  type CsvKind,
  type ImportPreview,
} from '../lib/csv'
import { monthDates, todayISO } from '../lib/dates'
import { employeeMatches, nextEmployeeCode, phoneHref } from '../lib/records'
import { uid } from '../lib/ids'
import { validateEmployee, validateShift } from '../lib/validate'
import { EmptyState } from '../ui/bits'
import { Modal } from '../ui/Modal'

type Props = {
  state: AppState
  tab: ManageTab
  query: string
  onTab: (tab: ManageTab) => void
  onQuery: (value: string) => void
  onChange: (next: AppState) => void
  onClear: () => void
  onRestore: () => void
  onToast: (message: string) => void
}

const SHIFT_COLORS = ['#C9842A', '#2F6FED', '#5B4B8A', '#0F766E', '#B42318', '#6B7280']

export function ManageView({ state, tab, query, onTab, onQuery, onChange, onClear, onRestore, onToast }: Props) {
  return (
    <section>
      <div className="spread">
        <div>
          <h2>จัดการระบบ</h2>
          <p className="emp-meta">พนักงาน ผลัด และการนำเข้าหรือส่งออกไฟล์</p>
        </div>
      </div>
      <div className="manage-tabs">
        <button className={`chip ${tab === 'employees' ? 'active' : ''}`} type="button" onClick={() => onTab('employees')}>พนักงาน</button>
        <button className={`chip ${tab === 'shifts' ? 'active' : ''}`} type="button" onClick={() => onTab('shifts')}>ผลัด</button>
        <button className={`chip ${tab === 'data' ? 'active' : ''}`} type="button" onClick={() => onTab('data')}>นำเข้า / ส่งออก</button>
      </div>
      {tab === 'employees' ? (
        <EmployeesPanel state={state} query={query} onQuery={onQuery} onChange={onChange} onToast={onToast} />
      ) : null}
      {tab === 'shifts' ? <ShiftsPanel state={state} onChange={onChange} onToast={onToast} /> : null}
      {tab === 'data' ? (
        <DataPanel state={state} onChange={onChange} onClear={onClear} onRestore={onRestore} onToast={onToast} />
      ) : null}
    </section>
  )
}

function EmployeesPanel({
  state,
  query,
  onQuery,
  onChange,
  onToast,
}: {
  state: AppState
  query: string
  onQuery: (value: string) => void
  onChange: (next: AppState) => void
  onToast: (message: string) => void
}) {
  const [editing, setEditing] = useState<Employee | null>(null)
  const [creating, setCreating] = useState(false)
  const employees = state.employees.filter((employee) => employeeMatches(employee, query))

  function remove(employee: Employee) {
    if (!window.confirm(`ลบ ${employee.fullName} และข้อมูลตารางงานของคนนี้หรือไม่`)) return
    onChange({
      ...state,
      employees: state.employees.filter((item) => item.id !== employee.id),
      records: state.records.filter((record) => record.employeeKey !== employee.id),
    })
    onToast('ลบพนักงานแล้ว')
  }

  return (
    <>
      <div className="filters">
        <input className="search" value={query} onChange={(event) => onQuery(event.target.value)} placeholder="ค้นหารหัส ชื่อ ตำแหน่ง หรือเบอร์โทร" />
        <button className="btn" type="button" onClick={() => setCreating(true)}>เพิ่มพนักงาน</button>
      </div>
      {employees.length === 0 ? (
        <EmptyState
          title="ยังไม่มีพนักงาน"
          detail="เพิ่มรหัสพนักงาน ชื่อ-สกุล ตำแหน่ง และเบอร์โทรศัพท์"
          action={<button className="btn" type="button" onClick={() => setCreating(true)}>เพิ่มพนักงาน</button>}
        />
      ) : (
        <div className="cards">
          {employees.map((employee) => (
            <article className="emp-card" key={employee.id}>
              <div className="emp-name">{employee.fullName}</div>
              <div className="emp-meta">{employee.employeeId} · {employee.position}</div>
              {phoneHref(employee.phone) ? (
                <a className="phone-link" href={phoneHref(employee.phone)}>{employee.phone}</a>
              ) : (
                <span className="emp-meta">ไม่มีเบอร์โทร</span>
              )}
              <div className="actions">
                <button className="btn secondary" type="button" onClick={() => setEditing(employee)}>แก้ไข</button>
                <button className="btn danger" type="button" onClick={() => remove(employee)}>ลบ</button>
              </div>
            </article>
          ))}
        </div>
      )}
      {creating || editing ? (
        <EmployeeForm
          state={state}
          employee={editing}
          onClose={() => {
            setCreating(false)
            setEditing(null)
          }}
          onSave={(employee) => {
            const exists = state.employees.some((item) => item.id === employee.id)
            onChange({
              ...state,
              employees: exists
                ? state.employees.map((item) => (item.id === employee.id ? employee : item))
                : [...state.employees, employee],
            })
            setCreating(false)
            setEditing(null)
            onToast(exists ? 'บันทึกข้อมูลพนักงานแล้ว' : 'เพิ่มพนักงานแล้ว')
          }}
        />
      ) : null}
    </>
  )
}

function EmployeeForm({
  state,
  employee,
  onClose,
  onSave,
}: {
  state: AppState
  employee: Employee | null
  onClose: () => void
  onSave: (employee: Employee) => void
}) {
  const [employeeId, setEmployeeId] = useState(employee?.employeeId ?? nextEmployeeCode(state.employees))
  const [fullName, setFullName] = useState(employee?.fullName ?? '')
  const [position, setPosition] = useState(employee?.position ?? '')
  const [phone, setPhone] = useState(employee?.phone ?? '')
  const [error, setError] = useState('')

  function save() {
    const draft = { employeeId: employeeId.trim(), fullName: fullName.trim(), position: position.trim(), phone: phone.trim() }
    const message = validateEmployee(draft, state.employees, employee?.id)
    if (message) {
      setError(message)
      return
    }
    onSave({ id: employee?.id ?? uid('emp'), ...draft })
  }

  return (
    <Modal title={employee ? 'แก้ไขพนักงาน' : 'เพิ่มพนักงาน'} onClose={onClose}>
      <div className="form-grid">
        <label className="lbl">รหัสพนักงาน<input className="field" value={employeeId} onChange={(event) => setEmployeeId(event.target.value)} placeholder="EMP-001" /></label>
        <label className="lbl">ชื่อ-สกุล<input className="field" value={fullName} onChange={(event) => setFullName(event.target.value)} /></label>
        <label className="lbl">ตำแหน่ง<input className="field" value={position} onChange={(event) => setPosition(event.target.value)} /></label>
        <label className="lbl">เบอร์โทรศัพท์<input className="field" value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="tel" placeholder="081-234-5678" /></label>
        {error ? <p className="issue">{error}</p> : null}
        <div className="actions">
          <button className="btn secondary" type="button" onClick={onClose}>ยกเลิก</button>
          <button className="btn" type="button" onClick={save}>บันทึก</button>
        </div>
      </div>
    </Modal>
  )
}

function ShiftsPanel({
  state,
  onChange,
  onToast,
}: {
  state: AppState
  onChange: (next: AppState) => void
  onToast: (message: string) => void
}) {
  const [editing, setEditing] = useState<Shift | null>(null)
  const [creating, setCreating] = useState(false)

  function remove(shift: Shift) {
    const used = state.records.some((record) => record.shiftId === shift.id)
    const message = used
      ? `ผลัด ${shift.name} ถูกใช้ในตารางงานอยู่ ต้องการลบและล้างผลัดในวันเหล่านั้นหรือไม่`
      : `ลบผลัด ${shift.name} หรือไม่`
    if (!window.confirm(message)) return
    onChange({
      ...state,
      shifts: state.shifts.filter((item) => item.id !== shift.id),
      records: state.records.map((record) => (record.shiftId === shift.id ? { ...record, shiftId: null } : record)),
    })
    onToast('ลบผลัดแล้ว')
  }

  return (
    <>
      <div className="spread" style={{ marginBottom: 12 }}>
        <p className="emp-meta">เพิ่ม แก้ไข หรือลบผลัดได้ตามตารางงานจริง</p>
        <button className="btn" type="button" onClick={() => setCreating(true)}>เพิ่มผลัด</button>
      </div>
      <div className="cards">
        {state.shifts.map((shift) => (
          <article className="emp-card" key={shift.id}>
            <div className="row">
              <span className="shift-pill" style={{ background: shift.color }}>{shift.code}</span>
              <strong>{shift.name}</strong>
            </div>
            <div className="emp-meta tabular">
              {shift.isDayOff ? 'วันหยุด ไม่นับชั่วโมงทำงาน' : `${shift.start}–${shift.end}`}
            </div>
            <div className="actions">
              <button className="btn secondary" type="button" onClick={() => setEditing(shift)}>แก้ไข</button>
              <button className="btn danger" type="button" onClick={() => remove(shift)}>ลบ</button>
            </div>
          </article>
        ))}
      </div>
      {creating || editing ? (
        <ShiftForm
          state={state}
          shift={editing}
          onClose={() => {
            setCreating(false)
            setEditing(null)
          }}
          onSave={(shift) => {
            const exists = state.shifts.some((item) => item.id === shift.id)
            onChange({
              ...state,
              shifts: exists ? state.shifts.map((item) => (item.id === shift.id ? shift : item)) : [...state.shifts, shift],
            })
            setCreating(false)
            setEditing(null)
            onToast(exists ? 'บันทึกผลัดแล้ว' : 'เพิ่มผลัดแล้ว')
          }}
        />
      ) : null}
    </>
  )
}

function ShiftForm({
  state,
  shift,
  onClose,
  onSave,
}: {
  state: AppState
  shift: Shift | null
  onClose: () => void
  onSave: (shift: Shift) => void
}) {
  const [name, setName] = useState(shift?.name ?? '')
  const [code, setCode] = useState(shift?.code ?? '')
  const [start, setStart] = useState(shift?.start ?? '07:00')
  const [end, setEnd] = useState(shift?.end ?? '15:00')
  const [color, setColor] = useState(shift?.color ?? SHIFT_COLORS[0])
  const [isDayOff, setIsDayOff] = useState(shift?.isDayOff ?? false)
  const [error, setError] = useState('')

  function save() {
    const draft = { name: name.trim(), code: code.trim(), start, end, isDayOff }
    const message = validateShift(draft, state.shifts, shift?.id)
    if (message) {
      setError(message)
      return
    }
    onSave({
      id: shift?.id ?? uid('shift'),
      name: draft.name,
      code: draft.code,
      start: isDayOff ? '00:00' : start,
      end: isDayOff ? '00:00' : end,
      color,
      isDayOff,
    })
  }

  return (
    <Modal title={shift ? 'แก้ไขผลัด' : 'เพิ่มผลัด'} onClose={onClose}>
      <div className="form-grid">
        <label className="lbl">ชื่อผลัด<input className="field" value={name} onChange={(event) => setName(event.target.value)} placeholder="กะเช้า" /></label>
        <label className="lbl">รหัสผลัด<input className="field" value={code} onChange={(event) => setCode(event.target.value)} placeholder="ช" /></label>
        <label className="switch">
          <input type="checkbox" checked={isDayOff} onChange={(event) => setIsDayOff(event.target.checked)} />
          เป็นวันหยุด
        </label>
        {!isDayOff ? (
          <>
            <label className="lbl">เวลาเริ่ม<input className="field tabular" value={start} onChange={(event) => setStart(event.target.value)} placeholder="HH:MM" /></label>
            <label className="lbl">เวลาสิ้นสุด<input className="field tabular" value={end} onChange={(event) => setEnd(event.target.value)} placeholder="HH:MM" /></label>
          </>
        ) : null}
        <label className="lbl">
          สี
          <div className="row">
            <input className="color-input" type="color" value={color} onChange={(event) => setColor(event.target.value)} />
            {SHIFT_COLORS.map((item) => (
              <button key={item} type="button" className="icon-btn" style={{ background: item }} onClick={() => setColor(item)} aria-label={`เลือกสี ${item}`} />
            ))}
          </div>
        </label>
        {error ? <p className="issue">{error}</p> : null}
        <div className="actions">
          <button className="btn secondary" type="button" onClick={onClose}>ยกเลิก</button>
          <button className="btn" type="button" onClick={save}>บันทึก</button>
        </div>
      </div>
    </Modal>
  )
}

function DataPanel({
  state,
  onChange,
  onClear,
  onRestore,
  onToast,
}: {
  state: AppState
  onChange: (next: AppState) => void
  onClear: () => void
  onRestore: () => void
  onToast: (message: string) => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState<CsvKind | 'auto'>('auto')
  const [preview, setPreview] = useState<ImportPreview | null>(null)
  const [fileError, setFileError] = useState('')
  const [mode, setMode] = useState<'merge' | 'replace'>('merge')

  function exportSchedule() {
    const today = todayISO()
    const date = new Date(`${today}T00:00:00`)
    const dates = monthDates(date.getFullYear(), date.getMonth())
    downloadTextFile(`ตารางงาน-${today}.csv`, withBom(exportScheduleCsv(state, dates)))
    onToast('ส่งออกตารางงานเดือนนี้แล้ว')
  }

  function exportAllSchedule() {
    downloadTextFile(`ตารางงาน-ทั้งหมด.csv`, withBom(exportScheduleCsv(state)))
    onToast('ส่งออกตารางงานทั้งหมดแล้ว')
  }

  function exportEmployees() {
    downloadTextFile('รายชื่อพนักงาน.csv', withBom(exportEmployeesCsv(state)))
    onToast('ส่งออกรายชื่อพนักงานแล้ว')
  }

  async function onFile(file: File) {
    setFileError('')
    setPreview(null)
    try {
      const text = await file.text()
      const next = previewImport(text, kind)
      setPreview(next)
    } catch (error) {
      setFileError(error instanceof Error ? error.message : 'อ่านไฟล์ไม่สำเร็จ')
    }
  }

  function confirmImport() {
    if (!preview) return
    if (preview.rows.length === 0) {
      setFileError('ไม่มีแถวที่นำเข้าได้')
      return
    }
    onChange(applyImport(state, preview, mode))
    setPreview(null)
    onToast(mode === 'merge' ? 'นำเข้าและรวมกับข้อมูลเดิมแล้ว' : 'นำเข้าและแทนที่ข้อมูลเดิมแล้ว')
  }

  return (
    <div className="stack">
      <section className="panel panel-pad stack">
        <h3>ส่งออกไฟล์ .csv</h3>
        <p className="emp-meta">ไฟล์ใช้ UTF-8 พร้อม BOM เพื่อเปิดภาษาไทยใน Excel และ Google Sheets ได้ถูกต้อง</p>
        <div className="actions">
          <button className="btn" type="button" onClick={exportSchedule}>ส่งออกตารางงานเดือนนี้</button>
          <button className="btn secondary" type="button" onClick={exportAllSchedule}>ส่งออกตารางงานทั้งหมด</button>
          <button className="btn secondary" type="button" onClick={exportEmployees}>ส่งออกรายชื่อพนักงาน</button>
        </div>
      </section>

      <section className="panel panel-pad stack">
        <h3>นำเข้าไฟล์ .csv</h3>
        <label className="lbl">
          ประเภทไฟล์
          <select className="select" value={kind} onChange={(event) => setKind(event.target.value as CsvKind | 'auto')}>
            <option value="auto">ตรวจจับอัตโนมัติ</option>
            <option value="schedule">ตารางงานและเวลาเข้า-ออก</option>
            <option value="employees">รายชื่อพนักงาน</option>
          </select>
        </label>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void onFile(file)
            event.target.value = ''
          }}
        />
        {fileError ? <p className="issue">{fileError}</p> : null}
        {preview ? (
          <div className="stack">
            <p className="ok-text">
              อ่านได้ {preview.rows.length} แถว
              {preview.issues.length ? ` · พบปัญหา ${preview.issues.length} รายการ` : ' · ไม่พบปัญหา'}
            </p>
            {preview.issues.slice(0, 8).map((issue) => (
              <p className="issue" key={`${issue.row}-${issue.message}`}>แถว {issue.row}: {issue.message}</p>
            ))}
            <div style={{ overflow: 'auto' }}>
              <table className="preview-table">
                <thead>
                  <tr>
                    {preview.kind === 'employees' ? (
                      <>
                        <th>รหัส</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>เบอร์โทร</th>
                      </>
                    ) : (
                      <>
                        <th>วันที่</th><th>รหัส</th><th>ชื่อ</th><th>ผลัด</th><th>เข้า</th><th>ออก</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {preview.kind === 'employees'
                    ? preview.rows.slice(0, 6).map((row) => (
                        <tr key={row.employeeId}>
                          <td>{row.employeeId}</td>
                          <td>{row.fullName}</td>
                          <td>{row.position}</td>
                          <td>{row.phone}</td>
                        </tr>
                      ))
                    : preview.rows.slice(0, 6).map((row) => (
                        <tr key={`${row.date}-${row.employeeId}`}>
                          <td>{row.date}</td>
                          <td>{row.employeeId}</td>
                          <td>{row.fullName}</td>
                          <td>{row.shiftCode || row.shiftName}</td>
                          <td>{row.checkIn}</td>
                          <td>{row.checkOut}</td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
            <div className="chip-row">
              <button className={`chip ${mode === 'merge' ? 'active' : ''}`} type="button" onClick={() => setMode('merge')}>รวมกับข้อมูลเดิม</button>
              <button className={`chip ${mode === 'replace' ? 'active' : ''}`} type="button" onClick={() => setMode('replace')}>แทนที่ข้อมูลเดิม</button>
            </div>
            <button className="btn" type="button" onClick={confirmImport}>ยืนยันการนำเข้า</button>
          </div>
        ) : null}
      </section>

      <section className="panel panel-pad stack">
        <h3>ข้อมูลในเครื่องนี้</h3>
        <p className="emp-meta">ข้อมูลถูกเก็บในเบราว์เซอร์ของเครื่องนี้ หากล้างข้อมูลแล้ว ระบบจะไม่ใส่ข้อมูลตัวอย่างกลับมาเอง</p>
        <div className="actions">
          <button className="btn secondary" type="button" onClick={onRestore}>ใส่ข้อมูลตัวอย่างอีกครั้ง</button>
          <button
            className="btn danger"
            type="button"
            onClick={() => {
              if (window.confirm('ล้างพนักงาน ตารางงาน และเวลาเข้า-ออกทั้งหมดหรือไม่')) onClear()
            }}
          >
            ล้างข้อมูลทั้งหมด
          </button>
        </div>
      </section>
    </div>
  )
}
