import { useState } from 'react'
import { Link } from 'react-router-dom'
import { fmtDate, opponentById, proposePlan, useApp } from '../lib/store'

function defaultSlot(daysLater: number) {
  const d = new Date()
  d.setDate(d.getDate() + daysLater)
  d.setHours(19, 0, 0, 0)
  // datetime-local 입력칸 형식 (로컬 시간)
  const off = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - off).toISOString().slice(0, 16)
}

export default function PlanPage() {
  const { match } = useApp()
  const op = opponentById(match!.opponentId)!
  const [slots, setSlots] = useState([defaultSlot(3), defaultSlot(4), ''])
  const [place, setPlace] = useState('')
  const plan = match!.plan

  if (plan) {
    return (
      <div className="page center">
        {plan.confirmedAt ? (
          <>
            <h2>약속 확정 ✅</h2>
            <div className="card">
              <div className="big-text">{fmtDate(plan.confirmedAt)}</div>
              <div className="muted">{plan.confirmedPlace}</div>
              <div className="small muted">우리 팀 3명 + '{op.name}' 3명</div>
            </div>
            <Link className="btn primary big" to="/chat">단체 채팅으로</Link>
          </>
        ) : (
          <>
            <div className="spinner" />
            <h2>상대 팀이 시간을 고르는 중…</h2>
            <p className="muted small">{plan.candidates.map(fmtDate).join(' / ')} · {plan.place}</p>
          </>
        )}
      </div>
    )
  }

  const filled = slots.filter(Boolean)
  return (
    <form
      className="page"
      onSubmit={(e) => {
        e.preventDefault()
        if (filled.length && place.trim()) proposePlan(filled.map((s) => new Date(s).toISOString()), place.trim())
      }}
    >
      <h2>날짜·장소 정하기</h2>
      <p className="muted small">가능한 시간 후보를 최대 3개 보내면 '{op.name}' 팀이 하나를 골라요.</p>
      {slots.map((s, i) => (
        <label key={i}>후보 {i + 1}{i === 2 && ' (선택)'}
          <input type="datetime-local" value={s} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? e.target.value : x)))} />
        </label>
      ))}
      <label>장소<input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="예: 신촌역 3번 출구 앞 OO 이자카야" /></label>
      <p className="small muted">💡 처음 만남은 사람이 많은 공개된 장소를 추천해요.</p>
      <button className="btn primary big" disabled={!filled.length || !place.trim()}>후보 보내기</button>
    </form>
  )
}
