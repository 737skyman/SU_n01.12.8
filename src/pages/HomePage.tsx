import { useState } from 'react'
import { Link } from 'react-router-dom'
import { finishMatch, fmtDate, opponentById, TEAM_SIZE, teamFull, useApp } from '../lib/store'

/** 인증 후 처음 보는 메인 화면. 팀·매칭·약속 상태를 한눈에 보고 다음 할 일로 이동 */
export default function HomePage() {
  const { user, team, match, history = [] } = useApp()
  const [ending, setEnding] = useState(false)
  const op = opponentById(match?.opponentId)
  const confirmed = match?.plan?.confirmedAt

  return (
    <div className="page">
      <div>
        <h2>{user!.name}님, 안녕하세요 👋</h2>
        <p className="muted small">{user!.school} · {user!.dept} · {String(user!.admissionYear).slice(2)}학번</p>
      </div>

      {/* 다가오는 약속이 있으면 맨 위에 */}
      {confirmed && op && (
        <div className="card soft">
          <span className="small muted">다가오는 과팅</span>
          <div className="big-text">{fmtDate(confirmed)}</div>
          <div>{match!.plan!.confirmedPlace} · '{op.name}' 팀</div>
          <div className="row">
            <Link className="btn primary" to="/chat">단체 채팅</Link>
            {!ending ? (
              <button className="btn ghost" onClick={() => setEnding(true)}>과팅 마치기</button>
            ) : (
              <button className="btn ghost" onClick={() => { finishMatch(); setEnding(false) }}>정말 마치기</button>
            )}
          </div>
        </div>
      )}

      {/* 내 팀 */}
      <div className="card">
        <div className="team-head"><b>내 팀</b>{team && <span className="small muted">{team.members.length}/{TEAM_SIZE}명</span>}</div>
        {!team ? (
          <>
            <p className="muted small">아직 팀이 없어요. 친구 2명과 3명 팀을 만들어 보세요.</p>
            <Link className="btn primary" to="/team">새 팀 만들기</Link>
          </>
        ) : (
          <>
            <div>{team.name}</div>
            <div className="small muted">{team.members.map((m) => m.name).join(', ')}</div>
            {!teamFull(team) ? (
              <Link className="btn primary" to="/team">친구 초대하기</Link>
            ) : !match ? (
              <Link className="btn primary" to="/match">상대 팀 찾기</Link>
            ) : null}
          </>
        )}
      </div>

      {/* 진행 중인 매칭 (약속 확정 전) */}
      {match && !confirmed && op && (
        <div className="card">
          <b>진행 중인 과팅</b>
          <div>'{op.name}' 팀 · {op.school}</div>
          {match.status === 'requested' ? (
            <Link className="btn ghost" to="/match">상대 팀 답 기다리는 중…</Link>
          ) : (
            <div className="row">
              <Link className="btn primary" to="/plan">날짜·장소 정하기</Link>
              <Link className="btn ghost" to="/chat">채팅</Link>
            </div>
          )}
        </div>
      )}

      {/* 지난 과팅 */}
      <div className="card">
        <b>지난 과팅</b>
        {history.length === 0 ? (
          <p className="muted small">아직 기록이 없어요. 과팅을 마치면 여기에 쌓여요.</p>
        ) : (
          <ul className="history">
            {history.map((h) => (
              <li key={h.endedAt}>
                <span>'{h.opponentName}' 팀 <span className="muted small">{h.opponentSchool}</span></span>
                <span className="muted small">{h.at ? fmtDate(h.at) : '약속 전 종료'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
