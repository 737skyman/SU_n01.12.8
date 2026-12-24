import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ClockIcon } from '../components/Icons'
import type { Team } from '../lib/types'
import { addDemoPast, affiliations, deleteDate, isPast, opponentById, preview, roomTitle, teamColor, useApp } from '../lib/store'

/** 채팅 탭: 진행 중인 과팅마다 채팅방 하나씩 목록으로 */
export default function ChatList() {
  const { teams = [] } = useApp()
  const all = teams.filter((t) => t.match?.status === 'accepted')
  const rooms = all.filter((t) => !isPast(t))
  const past = all.filter(isPast)
  const [showPast, setShowPast] = useState(false)
  return (
    <div className="page">
      <h2>채팅</h2>
      {rooms.length === 0 && (
        <div className="card center">
          <p className="muted small">아직 열린 채팅방이 없어요. 상대 팀과 매칭되면 6명 단체 채팅방이 생겨요.</p>
          <Link className="btn primary" to="/match">상대 팀 찾기</Link>
        </div>
      )}
      {rooms.map((t) => <Room key={t.id} t={t} />)}

      <button className="btn ghost past-toggle" onClick={() => setShowPast(!showPast)}>
        <ClockIcon size={18} /> 이전 기록 보기 {past.length > 0 && `(${past.length})`} {showPast ? '▲' : '▼'}
      </button>
      {showPast && (
        <>
          <p className="hint">약속 날짜가 지난 채팅방이에요. 약속 날짜로부터 6개월 동안 다시 볼 수 있고, 그 뒤엔 자동으로 지워져요.</p>
          {past.length === 0 && <p className="muted small center">지난 기록이 없어요.</p>}
          {past.map((t) => <Room key={t.id} t={t} past />)}
          <button className="btn ghost" onClick={addDemoPast}>시연용: 2주 전에 끝난 과팅·학팅 예시 만들기</button>
        </>
      )}
    </div>
  )
}

function Room({ t, past }: { t: Team; past?: boolean }) {
  const op = opponentById(t.match!.opponentId)!
  const last = [...t.match!.messages].reverse().find((m) => m.side !== 'system') ?? t.match!.messages.at(-1)
  return (
    <Link className={'card list-card colored' + (past ? ' past' : '')} style={{ '--c': teamColor(t) } as React.CSSProperties} to={`/chat/${t.id}`}>
      <div className="avatar color">{t.name.slice(0, 1)}</div>
      <div className="grow">
        <b>{roomTitle(t, op.name)}</b>
        <div className="aff">{affiliations(op.members, op.school).map((a) => <span key={a}>{a}</span>)}</div>
        <div className="small muted ellipsis">{past ? `${deleteDate(t)}에 삭제돼요` : last ? (last.side === 'system' ? last.text : preview(last)) : '대화를 시작해 보세요'}</div>
      </div>
    </Link>
  )
}
