import { useState } from 'react'
import { addCandidate, cancelRevote, fmtDate, proposePlan, reopenVote, teamById, vote, useApp } from '../lib/store'

/** 오늘부터 n일 뒤 날짜 (YYYY-MM-DD, 날짜 입력칸 형식) */
function dayLater(n: number) {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 채팅방 맨 위에 고정되는 약속 영역: 투표 만들기 → 투표(후보 계속 추가 가능) → 확정 카드 → 필요하면 재투표 */
export default function PlanVote({ teamId }: { teamId: string }) {
  useApp()
  const plan = teamById(teamId)!.match!.plan
  const [open, setOpen] = useState(false)
  const [slots, setSlots] = useState([dayLater(3), dayLater(4)])
  const [extra, setExtra] = useState(dayLater(5))
  const [dup, setDup] = useState('')

  // 1) 확정됨: 날짜 고정 카드 + 다시 투표하기
  if (plan?.confirmedAt && !plan.revote) {
    return (
      <div className="pin confirmed">
        <span>📅</span>
        <div className="grow">
          <b>{fmtDate(plan.confirmedAt)}</b>
          <div className="small">약속 날짜 확정 · 시간·장소는 채팅으로 정해요</div>
        </div>
        <button className="link" onClick={() => reopenVote(teamId)}>다시 투표</button>
      </div>
    )
  }

  // 2) 투표 진행 중 (처음 투표 또는 재투표). 후보는 개수 제한 없이 계속 추가
  if (plan) {
    const total = new Set(plan.voters!.flat()).size
    return (
      <div className="pin vote">
        <div className="vote-head">
          <b>📅 {plan.revote ? '약속 날짜 재투표' : '약속 날짜 투표'}</b>
          <span className="small muted">{total}/6명 투표</span>
        </div>
        {plan.revote && <p className="small muted">새 날짜가 정해질 때까지 지금 약속 <b>{fmtDate(plan.confirmedAt!)}</b>은 그대로예요.</p>}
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
        <form
          className="add-date"
          onSubmit={(e) => {
            e.preventDefault()
            if (!extra) return
            setDup(addCandidate(teamId, extra) ? '' : '이미 있는 날짜예요.')
          }}
        >
          <input type="date" aria-label="날짜 후보 추가" value={extra} onChange={(e) => { setExtra(e.target.value); setDup('') }} />
          <button className="btn ghost">+ 후보 추가</button>
        </form>
        {dup && <p className="error">{dup}</p>}
        <p className="small muted">{plan.myVote === undefined ? '가능한 날짜를 눌러 투표하세요.' : '다른 사람들의 투표를 기다리는 중…'}</p>
        {plan.revote && <button className="link" onClick={() => cancelRevote(teamId)}>재투표 취소</button>}
      </div>
    )
  }

  // 3) 아직 투표 없음: 바로가기 버튼 → 누르면 투표 만들기
  if (!open) {
    return (
      <button className="pin cta" onClick={() => setOpen(true)}>
        📅 약속 날짜 투표 만들기 <span className="small muted">날짜 후보를 올리면 6명이 투표해요</span>
      </button>
    )
  }

  const filled = [...new Set(slots.filter(Boolean))]
  const hasDup = filled.length < slots.filter(Boolean).length
  return (
    <form
      className="pin vote"
      onSubmit={(e) => {
        e.preventDefault()
        if (filled.length) proposePlan(teamId, filled)
      }}
    >
      <div className="vote-head">
        <b>📅 약속 날짜 투표 만들기</b>
        <button type="button" className="link" onClick={() => setOpen(false)}>닫기</button>
      </div>
      {slots.map((s, i) => (
        <div key={i} className="add-date">
          <input type="date" aria-label={`후보 ${i + 1}`} value={s} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? e.target.value : x)))} />
          {slots.length > 1 && <button type="button" className="link" onClick={() => setSlots(slots.filter((_, j) => j !== i))}>빼기</button>}
        </div>
      ))}
      <button type="button" className="btn ghost" onClick={() => setSlots([...slots, ''])}>+ 날짜 더 넣기</button>
      {hasDup && <p className="small muted">같은 날짜는 하나로 합쳐서 올려요.</p>}
      <p className="small muted">💡 날짜만 정해요. 시간·장소는 채팅으로 정해요. 처음 만남은 사람이 많은 공개된 장소를 추천해요.</p>
      <button className="btn primary" disabled={!filled.length}>투표 올리기</button>
    </form>
  )
}
