import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { affiliations, opponentById, reportAndBlock, roomMembers, TEAM_SIZE, sendMessage, teamById, teamColor, useApp } from '../lib/store'
import { FEEDBACK_URL } from '../lib/data'
import PlanVote from '../components/PlanVote'

export default function ChatPage() {
  const { id = '' } = useParams()
  useApp() // 데이터가 바뀌면 다시 그리기
  const team = teamById(id)
  if (team?.match?.status !== 'accepted') return <Navigate to="/chat" replace />
  return <Room teamId={id} />
}

function Room({ teamId }: { teamId: string }) {
  useApp()
  const team = teamById(teamId)!
  const match = team.match!
  const nav = useNavigate()
  const op = opponentById(match.opponentId)!
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const [reason, setReason] = useState('')
  const [reported, setReported] = useState(false)
  const [readOpen, setReadOpen] = useState<string>() // 읽은 사람 목록을 펼친 메시지 id
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [match.messages.length])

  function report(e: React.FormEvent) {
    e.preventDefault()
    setReported(true)
    setTimeout(() => {
      reportAndBlock(op.id, reason.trim() || '사유 미입력')
      nav('/chat')
    }, 1500)
  }

  return (
    <div className="page chat" style={{ '--c': teamColor(team) } as React.CSSProperties}>
      <div className="chat-head">
        <Link to="/chat" className="back" aria-label="채팅 목록">‹</Link>
        <div className="grow">
          <b><span className="chip-color" />{team.name} × {op.name}</b>
          <div className="aff">{affiliations(op.members, op.school).map((a) => <span key={a}>{a}</span>)}</div>
        </div>
        <button className="link" onClick={() => setMenu(!menu)}>⋯</button>
      </div>
      {team.members.length < TEAM_SIZE && (
        <Link to={`/team/${team.id}`} className="pin vacancy">👤 우리 팀 빈자리 {TEAM_SIZE - team.members.length} · 새 팀원 초대하기 ›</Link>
      )}
      <PlanVote teamId={teamId} />
      {menu && (
        <div className="card menu">
          {reported ? (
            <b>신고가 접수되고 이 팀은 차단됐어요. 다시 매칭되지 않아요.</b>
          ) : (
            <form className="report" onSubmit={report}>
              <label>신고 사유<input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="예: 불쾌한 발언, 노쇼" /></label>
              <button className="btn primary">신고하고 차단하기</button>
            </form>
          )}
          <Link to={`/team/${team.id}`}>팀원 관리 (교체·초대)</Link>
          {FEEDBACK_URL && <a href={FEEDBACK_URL} target="_blank" rel="noreferrer">서비스 의견 남기기</a>}
        </div>
      )}
      <div className="messages">
        {match.messages.map((m) => (
          <div key={m.id} className={'msg ' + m.side}>
            {m.side === 'them' && <div className="who">{m.author}</div>}
            <div className="bubble-row">
              <div className="bubble">{m.text}</div>
              {m.readBy && (
                <button className="read" onClick={() => setReadOpen(readOpen === m.id ? undefined : m.id)} aria-label="읽은 사람 보기">
                  읽음 {m.readBy.length}
                </button>
              )}
            </div>
            {readOpen === m.id && m.readBy && (
              <div className="read-list">
                <div><b>읽음 {m.readBy.length}</b> {m.readBy.join(', ')}</div>
                {(() => {
                  const unread = roomMembers(team.id).filter((n) => !m.readBy!.includes(n))
                  return unread.length > 0 && <div className="muted"><b>안 읽음 {unread.length}</b> {unread.join(', ')}</div>
                })()}
              </div>
            )}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) { sendMessage(teamId, text.trim()); setText('') }
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="메시지 보내기" />
        <button className="btn primary">전송</button>
      </form>
    </div>
  )
}
