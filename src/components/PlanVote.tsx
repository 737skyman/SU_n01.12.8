import { useState } from 'react'
import { fmtDate, proposePlan, teamById, vote, useApp } from '../lib/store'

function defaultSlot(daysLater: number) {
  const d = new Date()
  d.setDate(d.getDate() + daysLater)
  d.setHours(19, 0, 0, 0)
  // datetime-local 입력칸 형식 (로컬 시간)
  const off = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - off).toISOString().slice(0, 16)
}

/** 채팅방 맨 위에 고정되는 약속 영역: 투표 열기 → 투표 → 확정 카드 */
export default function PlanVote({ teamId }: { teamId: string }) {
  useApp()
  const plan = teamById(teamId)!.match!.plan
  const [open, setOpen] = useState(false)
  const [slots, setSlots] = useState([defaultSlot(3), defaultSlot(4), ''])
  const [place, setPlace] = useState('')

  // 1) 확정됨: 날짜·장소 고정 카드
  if (plan?.confirmedAt) {
    return (
      <div className="pin confirmed">
        <span>📅</span>
        <div>
          <b>{fmtDate(plan.confirmedAt)}</b>
          <div className="small">{plan.confirmedPlace}</div>
        </div>
      </div>
    )
  }

  // 2) 투표 진행 중
  if (plan) {
    const total = plan.voters!.reduce((n, v) => n + v.length, 0)
    return (
      <div className="pin vote">
        <div className="vote-head">
          <b>📅 약속 투표</b>
          <span className="small muted">{total}/6명 투표 · {plan.place}</span>
        </div>
        {plan.candidates.map((c, i) => {
          const n = plan.voters![i].length
          return (
            <button key={c} className={'vote-opt' + (plan.myVote === i ? ' on' : '')} onClick={() => vote(teamId, i)}>
              <span className="bar" style={{ width: `${(n / 6) * 100}%` }} />
              <span className="label">{fmtDate(c)}</span>
              <span className="count">{n}표</span>
            </button>
          )
        })}
        <p className="small muted">{plan.myVote === undefined ? '가능한 시간을 눌러 투표하세요.' : '다른 사람들의 투표를 기다리는 중…'}</p>
      </div>
    )
  }

  // 3) 아직 투표 없음: 바로가기 버튼 → 누르면 투표 만들기
  if (!open) {
    return (
      <button className="pin cta" onClick={() => setOpen(true)}>
        📅 약속 투표 만들기 <span className="small muted">날짜 후보를 올리면 6명이 투표해요</span>
      </button>
    )
  }

  const filled = slots.filter(Boolean)
  return (
    <form
      className="pin vote"
      onSubmit={(e) => {
        e.preventDefault()
        if (filled.length && place.trim()) proposePlan(teamId, filled.map((s) => new Date(s).toISOString()), place.trim())
      }}
    >
      <div className="vote-head">
        <b>📅 약속 투표 만들기</b>
        <button type="button" className="link" onClick={() => setOpen(false)}>닫기</button>
      </div>
      {slots.map((s, i) => (
        <input key={i} type="datetime-local" aria-label={`후보 ${i + 1}`} value={s} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? e.target.value : x)))} />
      ))}
      <input value={place} onChange={(e) => setPlace(e.target.value)} placeholder="장소 (예: 신촌역 3번 출구 앞 이자카야)" />
      <p className="small muted">💡 처음 만남은 사람이 많은 공개된 장소를 추천해요.</p>
      <button className="btn primary" disabled={!filled.length || !place.trim()}>투표 올리기</button>
    </form>
  )
}
