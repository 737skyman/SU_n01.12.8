import { Link } from 'react-router-dom'
import { affiliations, opponentById, preview, roomTitle, teamColor, useApp } from '../lib/store'

/** 채팅 탭: 진행 중인 과팅마다 채팅방 하나씩 목록으로 */
export default function ChatList() {
  const { teams = [] } = useApp()
  const rooms = teams.filter((t) => t.match?.status === 'accepted')
  return (
    <div className="page">
      <h2>채팅</h2>
      {rooms.length === 0 && (
        <div className="card center">
          <p className="muted small">아직 열린 채팅방이 없어요. 상대 팀과 매칭되면 6명 단체 채팅방이 생겨요.</p>
          <Link className="btn primary" to="/match">상대 팀 찾기</Link>
        </div>
      )}
      {rooms.map((t) => {
        const op = opponentById(t.match!.opponentId)!
        const last = [...t.match!.messages].reverse().find((m) => m.side !== 'system') ?? t.match!.messages.at(-1)
        return (
          <Link key={t.id} className="card list-card colored" style={{ '--c': teamColor(t) } as React.CSSProperties} to={`/chat/${t.id}`}>
            <div className="avatar color">{t.name.slice(0, 1)}</div>
            <div className="grow">
              <b>{roomTitle(t, op.name)}</b>
              <div className="aff">{affiliations(op.members, op.school).map((a) => <span key={a}>{a}</span>)}</div>
              <div className="small muted ellipsis">{last ? (last.side === 'system' ? last.text : preview(last)) : '대화를 시작해 보세요'}</div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
