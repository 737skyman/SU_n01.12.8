import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { MemberList } from '../components/ProfileView'
import { affiliations, approveIncoming, cancelMatch, declineIncoming, dismissRejected, opponentById, opponents, requestMatch, teamById, teamFull, teamStatus, useApp } from '../lib/store'

type Filter = 'all' | 'other' | 'same'

/** /match: 어느 팀으로 신청할지 고르기 · /match/:id: 그 팀으로 상대 팀 찾기 */
export default function MatchPage() {
  const { id } = useParams()
  return id ? <FindOpponent teamId={id} /> : <PickTeam />
}

function PickTeam() {
  const { teams = [] } = useApp()
  const ready = teams.filter((t) => teamFull(t) && t.match?.status !== 'accepted' && t.kind !== 'six' && !t.guest)
  // 공개 동의 전인 팀은 팀 화면으로 가서 동의부터
  return (
    <div className="page">
      <h2>어느 팀으로 신청할까요?</h2>
      {ready.length === 0 && <p className="muted small">상대 팀을 찾을 수 있는 팀이 없어요. 3명이 모인 팀이 있어야 해요.</p>}
      {ready.map((t) => (
        <Link key={t.id} className="card list-card" to={`/match/${t.id}`}>
          <div><b>{t.name}</b><div className="small muted">{t.members.map((m) => m.name).join(', ')}</div></div>
          <span className="small muted">{teamStatus(t)} ›</span>
        </Link>
      ))}
      <Link className="btn ghost" to="/team/new">+ 새 과팅·학팅 방 만들기</Link>
    </div>
  )
}

function FindOpponent({ teamId }: { teamId: string }) {
  const { user } = useApp()
  const team = teamById(teamId)
  const match = team?.match
  const [filter, setFilter] = useState<Filter>('all')
  const [showProfile, setShowProfile] = useState<string>() // 프로필을 펼친 상대 팀 id
  const [sure, setSure] = useState<string>() // 한 번 더 확인 중: 'accept' | 'decline' | 신청할 팀 id
  const nav = useNavigate()
  const prev = useRef(match?.status)
  // 기다리던 중 매칭이 성사되면 바로 그 과팅의 단체 채팅방으로 이동
  useEffect(() => {
    if (prev.current !== 'accepted' && match?.status === 'accepted') nav(`/chat/${teamId}`)
    prev.current = match?.status
  }, [match?.status, nav, teamId])

  if (!team) return <PickTeam />
  // 6명 방, 아는 팀을 초대한 방은 공개 매칭을 쓰지 않음
  if ((team.kind === 'six' || team.guest) && !match) return <Navigate to={`/team/${team.id}`} replace />
  // 공개는 팀원 3명이 모두 동의해야 함. 아직이면 팀 화면에서 동의부터
  if (teamFull(team) && !team.public && !match && !team.incoming) return <Navigate to={`/team/${team.id}`} replace />

  if (!teamFull(team)) {
    return (
      <div className="page center">
        <h2>먼저 3명 팀을 완성해 주세요</h2>
        <p className="muted small">팀원이 모두 모이면 상대 팀에 매칭을 신청할 수 있어요.</p>
        <Link className="btn primary" to={`/team/${team.id}`}>팀 화면으로</Link>
      </div>
    )
  }

  if (match) {
    const op = opponentById(match.opponentId)!
    return (
      <div className="page center">
        {match.status === 'rejected' ? (
          <>
            <h2>아쉽게도 '{op.name}' 팀이 거절했어요</h2>
            <p className="muted small">이 팀은 목록에서 빠져요. 다른 팀에 신청해 보세요.</p>
            <button className="btn primary big" onClick={() => dismissRejected(team.id)}>다른 팀 찾기</button>
          </>
        ) : match.status === 'requested' ? (
          <>
            <div className="spinner" />
            <h2>'{op.name}' 팀의 답을 기다리는 중…</h2>
            <p className="muted small">'{team.name}' 팀으로 신청했어요. 상대 팀이 수락하면 바로 채팅방이 열려요.</p>
            <button className="link" onClick={() => cancelMatch(team.id)}>신청 취소</button>
          </>
        ) : (
          <>
            <h2>'{op.name}' 팀과 과팅·학팅 중이에요</h2>
            <div className="aff center-row">{affiliations(op.members, op.school).map((a) => <span key={a}>{a}</span>)}</div>
            <Link className="btn primary big" to={`/chat/${team.id}`}>단체 채팅방으로</Link>
          </>
        )}
      </div>
    )
  }

  const inc = team.incoming
  const incOp = opponentById(inc?.opponentId)
  const iApproved = !!inc && inc.approvals.includes(user!.name)

  const list = opponents(team).filter((o) =>
    filter === 'all' ? true : filter === 'same' ? o.members.some((m) => (m.school ?? o.school) === user!.school) : o.members.every((m) => (m.school ?? o.school) !== user!.school),
  )

  return (
    <div className="page">
      <div>
        <h2>상대 팀 찾기</h2>
        <p className="small muted">'{team.name}' 팀으로 신청해요 · 🌐 우리 팀도 다른 팀에게 공개돼요</p>
      </div>
      {inc && incOp && (
        <div className="card incoming" style={{ '--c': 'var(--brand)' } as React.CSSProperties}>
          <b>📩 받은 신청 · '{incOp.name}' 팀</b>
          <div className="aff">{affiliations(incOp.members, incOp.school).map((a) => <span key={a}>{a}</span>)}</div>
          <p className="small">{incOp.intro}</p>
          <div className="approvals">
            {team.members.map((m) => (
              <span key={m.id} className={inc.approvals.includes(m.name) ? 'ok' : ''}>
                {inc.approvals.includes(m.name) ? '✓' : '…'} {m.name}
              </span>
            ))}
          </div>
          {showProfile === incOp.id ? (
            <MemberList masked members={incOp.members} school={incOp.school} gender={incOp.gender} label={`평균 ${incOp.avgAge}세 · 누르면 프로필`} />
          ) : (
            <button className="link" onClick={() => setShowProfile(incOp.id)}>팀 프로필 보기</button>
          )}
          <p className="small muted">우리 팀 3명이 모두 수락해야 매칭돼요.</p>
          {iApproved ? (
            <p className="small"><b>수락했어요.</b> 다른 팀원을 기다리는 중…</p>
          ) : sure === 'accept' ? (
            <div className="confirm">
              <b>'{incOp.name}' 팀의 신청을 수락할까요?</b>
              <p className="small muted">우리 팀 3명이 모두 수락하면 6명 단체 채팅방이 바로 열려요.</p>
              <div className="row">
                <button className="btn ghost" onClick={() => setSure(undefined)}>취소</button>
                <button className="btn primary" onClick={() => { approveIncoming(team.id); setSure(undefined) }}>수락하기</button>
              </div>
            </div>
          ) : sure === 'decline' ? (
            <div className="confirm">
              <b>정말 거절할까요?</b>
              <p className="small muted">거절하면 되돌릴 수 없고, 이 팀의 신청은 사라져요.</p>
              <div className="row">
                <button className="btn ghost" onClick={() => setSure(undefined)}>취소</button>
                <button className="btn danger-btn" onClick={() => { declineIncoming(team.id); setSure(undefined) }}>거절하기</button>
              </div>
            </div>
          ) : (
            <div className="row">
              <button className="btn ghost" onClick={() => setSure('decline')}>거절</button>
              <button className="btn primary" onClick={() => setSure('accept')}>수락</button>
            </div>
          )}
        </div>
      )}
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
          <div className="aff">{affiliations(o.members, o.school).map((a) => <span key={a}>{a}</span>)}</div>
          <div className="small muted">평균 {o.avgAge}세 · {o.gender === 'F' ? '여' : '남'}</div>
          <p>{o.intro}</p>
          <div className="tags">{o.tags.map((t) => <span key={t}>#{t}</span>)}</div>
          {showProfile === o.id ? (
            <MemberList masked members={o.members} school={o.school} gender={o.gender} label="팀원 · 누르면 프로필" />
          ) : (
            <button className="link left" onClick={() => setShowProfile(o.id)}>팀 프로필 보기</button>
          )}
          {sure === o.id ? (
            <div className="confirm">
              <b>'{o.name}' 팀에 신청할까요?</b>
              <p className="small muted">상대 팀이 수락하면 6명 단체 채팅방이 바로 열려요.</p>
              <div className="row">
                <button className="btn ghost" onClick={() => setSure(undefined)}>취소</button>
                <button className="btn primary" onClick={() => { requestMatch(team.id, o.id); setSure(undefined) }}>신청하기</button>
              </div>
            </div>
          ) : (
            <button className="btn primary" onClick={() => setSure(o.id)}>과팅·학팅 신청</button>
          )}
        </div>
      ))}
    </div>
  )
}
