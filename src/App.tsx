import { useMemo, useState } from 'react'
import type { AppState, DayRecord, ManageTab, ViewId } from './types'
import { todayISO } from './lib/dates'
import { getRecord, shiftById, upsertRecord } from './lib/records'
import { clearAllData, loadState, restoreSampleData, saveState } from './lib/storage'
import { isLate, nowHHMM } from './lib/time'
import { DayEditor } from './ui/DayEditor'
import { DailyView } from './views/DailyView'
import { ManageView } from './views/ManageView'
import { MonthlyView } from './views/MonthlyView'
import { OverviewView } from './views/OverviewView'
import { WeeklyView } from './views/WeeklyView'

const NAV: { id: ViewId; label: string; short: string }[] = [
  { id: 'daily', label: 'รายวัน', short: 'รายวัน' },
  { id: 'weekly', label: 'รายสัปดาห์', short: 'สัปดาห์' },
  { id: 'monthly', label: 'รายเดือน', short: 'เดือน' },
  { id: 'overview', label: 'ภาพรวม', short: 'ภาพรวม' },
  { id: 'manage', label: 'จัดการ', short: 'จัดการ' },
]

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState())
  const [view, setView] = useState<ViewId>('daily')
  const [manageTab, setManageTab] = useState<ManageTab>('employees')
  const [date, setDate] = useState(todayISO())
  const [query, setQuery] = useState('')
  const [shiftFilter, setShiftFilter] = useState('')
  const [editor, setEditor] = useState<{ employeeKey: string; date: string } | null>(null)
  const [toast, setToast] = useState('')

  const todayLabel = useMemo(() => todayISO(), [])

  function commit(next: AppState) {
    saveState(next)
    setState(next)
  }

  function showToast(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(''), 2200)
  }

  function saveRecord(record: DayRecord) {
    commit(upsertRecord(state, record))
    setEditor(null)
    showToast('บันทึกเวลาและผลัดแล้ว')
  }

  function quickClock(employeeKey: string, day: string, kind: 'in' | 'out') {
    const current = getRecord(state, employeeKey, day)
    const shift = shiftById(state, current.shiftId)
    const now = nowHHMM()
    if (kind === 'out' && !current.checkIn) {
      showToast('กรุณาเช็กอินก่อนเช็กเอาต์')
      return
    }
    const next: DayRecord = {
      ...current,
      checkIn: kind === 'in' ? now : current.checkIn,
      checkOut: kind === 'out' ? now : current.checkOut,
    }
    if (kind === 'in' && shift && !shift.isDayOff) {
      next.status = isLate(now, shift) ? 'late' : 'normal'
    }
    if (shift?.isDayOff) next.status = 'dayoff'
    commit(upsertRecord(state, next))
    showToast(kind === 'in' ? `เช็กอินเวลา ${now}` : `เช็กเอาต์เวลา ${now}`)
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">ต</div>
          <div>
            <h1>ตารางเวลาทำงาน</h1>
            <p>เช็กเวลาและผลัดของทีม</p>
          </div>
        </div>
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`side-link ${view === item.id ? 'active' : ''}`}
            onClick={() => setView(item.id)}
          >
            {item.label}
          </button>
        ))}
      </aside>

      <div className="content-col">
        <header className="topbar">
          <div className="brand">
            <div className="brand-mark">ต</div>
            <div>
              <h1>ตารางเวลาทำงาน</h1>
              <p>เช็กเวลาเข้า-ออก และตารางผลัดของทีม</p>
            </div>
          </div>
          <button className="btn secondary" type="button" onClick={() => setDate(todayLabel)}>
            วันนี้
          </button>
        </header>

        <main className="main">
          {view === 'daily' ? (
            <DailyView
              state={state}
              date={date}
              query={query}
              shiftFilter={shiftFilter}
              onDate={setDate}
              onQuery={setQuery}
              onShiftFilter={setShiftFilter}
              onEdit={(employeeKey, day) => setEditor({ employeeKey, date: day })}
              onQuick={quickClock}
            />
          ) : null}
          {view === 'weekly' ? (
            <WeeklyView
              state={state}
              date={date}
              query={query}
              shiftFilter={shiftFilter}
              onDate={setDate}
              onQuery={setQuery}
              onShiftFilter={setShiftFilter}
              onEdit={(employeeKey, day) => setEditor({ employeeKey, date: day })}
            />
          ) : null}
          {view === 'monthly' ? (
            <MonthlyView
              state={state}
              date={date}
              query={query}
              onDate={setDate}
              onQuery={setQuery}
              onEdit={(employeeKey, day) => setEditor({ employeeKey, date: day })}
              onOpenDay={(day) => {
                setDate(day)
                setView('daily')
              }}
            />
          ) : null}
          {view === 'overview' ? (
            <OverviewView
              state={state}
              date={date}
              query={query}
              shiftFilter={shiftFilter}
              onDate={setDate}
              onQuery={setQuery}
              onShiftFilter={setShiftFilter}
              onEdit={(employeeKey, day) => setEditor({ employeeKey, date: day })}
            />
          ) : null}
          {view === 'manage' ? (
            <ManageView
              state={state}
              tab={manageTab}
              query={query}
              onTab={setManageTab}
              onQuery={setQuery}
              onChange={commit}
              onClear={() => {
                commit(clearAllData())
                showToast('ล้างข้อมูลแล้ว')
              }}
              onRestore={() => {
                commit(restoreSampleData())
                showToast('ใส่ข้อมูลตัวอย่างแล้ว')
              }}
              onToast={showToast}
            />
          ) : null}
        </main>
      </div>

      <nav className="bottom-nav" aria-label="เมนูหลัก">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={view === item.id ? 'active' : ''}
            onClick={() => setView(item.id)}
          >
            {item.short}
          </button>
        ))}
      </nav>

      {editor ? (
        <DayEditor
          state={state}
          employeeKey={editor.employeeKey}
          date={editor.date}
          onClose={() => setEditor(null)}
          onSave={saveRecord}
        />
      ) : null}
      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  )
}
