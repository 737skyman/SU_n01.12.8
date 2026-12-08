import { useState } from 'react'
import { addEvent, removeEvent, useApp } from '../lib/store'

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** 개인용 간단 캘린더. 다른 일정 앱과 연동하지 않고, 직접 적어 두는 부가 기능 */
export default function CalendarPage() {
  const { events = [] } = useApp()
  const today = ymd(new Date())
  const [month, setMonth] = useState(() => { const d = new Date(); d.setDate(1); return d })
  const [selected, setSelected] = useState(today)
  const [title, setTitle] = useState('')
  const [time, setTime] = useState('')

  const y = month.getFullYear()
  const m = month.getMonth()
  const startDay = new Date(y, m, 1).getDay()
  const days = new Date(y, m + 1, 0).getDate()
  const cells: (string | null)[] = [
    ...Array.from({ length: startDay }, () => null),
    ...Array.from({ length: days }, (_, i) => ymd(new Date(y, m, i + 1))),
  ]
  const hasEvent = new Set(events.map((e) => e.date))
  const dayEvents = events
    .filter((e) => e.date === selected)
    .sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''))
  const [sy, sm, sd] = selected.split('-').map(Number)
  const selLabel = `${sm}월 ${sd}일 (${'일월화수목금토'[new Date(sy, sm - 1, sd).getDay()]})`

  const move = (k: number) => setMonth(new Date(y, m + k, 1))

  return (
    <div className="page">
      <div className="cal-head">
        <button className="link" onClick={() => move(-1)} aria-label="이전 달">‹</button>
        <h2>{y}년 {m + 1}월</h2>
        <button className="link" onClick={() => move(1)} aria-label="다음 달">›</button>
      </div>

      <div className="cal">
        {'일월화수목금토'.split('').map((w, i) => <div key={w} className={'cal-w' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '')}>{w}</div>)}
        {cells.map((c, i) =>
          c ? (
            <button
              key={c}
              className={'cal-d' + (c === selected ? ' sel' : '') + (c === today ? ' today' : '') + (i % 7 === 0 ? ' sun' : '')}
              onClick={() => setSelected(c)}
            >
              {Number(c.slice(8))}
              {hasEvent.has(c) && <span className="dot" />}
            </button>
          ) : <div key={'e' + i} />,
        )}
      </div>

      <div className="card">
        <b>{selLabel}</b>
        {dayEvents.length === 0 && <p className="muted small">적어 둔 일정이 없어요.</p>}
        <ul className="history">
          {dayEvents.map((e) => (
            <li key={e.id}>
              <span>{e.time && <b className="ev-time">{e.time}</b>}{e.title}</span>
              <button className="link danger" onClick={() => removeEvent(e.id)}>삭제</button>
            </li>
          ))}
        </ul>
        <form
          className="ev-form"
          onSubmit={(ev) => {
            ev.preventDefault()
            if (!title.trim()) return
            addEvent({ date: selected, time: time || undefined, title: title.trim() })
            setTitle('')
            setTime('')
          }}
        >
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} aria-label="시간 (선택)" />
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="일정 적기 (예: 과팅 · 강남역)" maxLength={40} />
          <button className="btn primary" disabled={!title.trim()}>추가</button>
        </form>
      </div>
      <p className="small muted center">나만 보는 메모용 캘린더예요. 다른 앱과 연결되지 않아요.</p>
    </div>
  )
}
