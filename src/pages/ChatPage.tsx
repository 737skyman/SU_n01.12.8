import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { opponentById, reportAndBlock, sendMessage, useApp } from '../lib/store'
import { FEEDBACK_URL } from '../lib/data'

export default function ChatPage() {
  const { match, team } = useApp()
  const nav = useNavigate()
  const op = opponentById(match!.opponentId)!
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const [reason, setReason] = useState('')
  const [reported, setReported] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [match!.messages.length])

  function report(e: React.FormEvent) {
    e.preventDefault()
    setReported(true)
    setTimeout(() => {
      reportAndBlock(op.id, reason.trim() || '사유 미입력')
      nav('/match')
    }, 1500)
  }

  return (
    <div className="page chat">
      <div className="chat-head">
        <div>
          <b>{team?.name} × {op.name}</b>
          <div className="small muted">6명 · {match!.plan?.confirmedAt ? '약속 확정됨' : '약속 미정'}</div>
        </div>
        <button className="link" onClick={() => setMenu(!menu)}>⋯</button>
      </div>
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
          {FEEDBACK_URL && <a href={FEEDBACK_URL} target="_blank" rel="noreferrer">서비스 의견 남기기</a>}
        </div>
      )}
      <div className="messages">
        {match!.messages.map((m) => (
          <div key={m.id} className={'msg ' + m.side}>
            {m.side === 'them' && <div className="who">{m.author}</div>}
            <div className="bubble">{m.text}</div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form
        className="composer"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) { sendMessage(text.trim()); setText('') }
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="메시지 보내기" />
        <button className="btn primary">전송</button>
      </form>
    </div>
  )
}
