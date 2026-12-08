import { useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelMatch, opponentById, opponents, requestMatch, teamFull, useApp } from '../lib/store'

type Filter = 'all' | 'other' | 'same'

export default function MatchPage() {
  const { team, match, user } = useApp()
  const [filter, setFilter] = useState<Filter>('all')

  if (!teamFull(team)) {
    return (
      <div className="page center">
        <h2>먼저 3명 팀을 완성해 주세요</h2>
        <p className="muted small">팀원이 모두 모이면 상대 팀에 매칭을 신청할 수 있어요.</p>
        <Link className="btn primary" to="/team">팀 화면으로</Link>
      </div>
    )
  }

  if (match) {
    const op = opponentById(match.opponentId)!
    return (
      <div className="page center">
        {match.status === 'requested' ? (
          <>
            <div className="spinner" />
            <h2>'{op.name}' 팀의 답을 기다리는 중…</h2>
            <p className="muted small">상대 팀 3명 중 한 명이 수락하면 매칭돼요.</p>
            <button className="link" onClick={cancelMatch}>신청 취소</button>
          </>
        ) : (
          <>
            <h2>매칭 성공! 🎉</h2>
            <p className="muted">{op.school} {op.dept} · '{op.name}' 팀</p>
            <Link className="btn primary big" to="/plan">날짜·장소 정하기</Link>
            <Link className="btn ghost" to="/chat">단체 채팅 열기</Link>
          </>
        )}
      </div>
    )
  }

  const list = opponents().filter((o) =>
    filter === 'all' ? true : filter === 'same' ? o.school === user!.school : o.school !== user!.school,
  )

  return (
    <div className="page">
      <h2>상대 팀 찾기</h2>
      <div className="chips">
        {(['all', 'other', 'same'] as Filter[]).map((f) => (
          <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
            {{ all: '전체', other: '다른 학교', same: '우리 학교' }[f]}
          </button>
        ))}
      </div>
      {list.length === 0 && <p className="muted center">조건에 맞는 팀이 아직 없어요.</p>}
      {list.map((o) => (
        <div key={o.id} className="card team-card">
          <div className="team-head">
            <b>{o.name}</b>
            <span className="badge">✓ 인증</span>
          </div>
          <div className="small muted">{o.school} · {o.dept} · 평균 {o.avgAge}세 · {o.gender === 'F' ? '여' : '남'}</div>
          <p>{o.intro}</p>
          <div className="tags">{o.tags.map((t) => <span key={t}>#{t}</span>)}</div>
          <button className="btn primary" onClick={() => requestMatch(o.id)}>과팅 신청</button>
        </div>
      ))}
    </div>
  )
}
