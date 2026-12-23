import { Link } from 'react-router-dom'
import Avatar from '../components/Avatar'
import { affiliations, isPast, fmtDate, opponentById, teamColor, teamFull, teamStatus, useApp, roomTitle } from '../lib/store'
import type { Team } from '../lib/types'

/** 다음에 할 일 버튼 (팀 상태에 따라) */
function nextAction(t: Team): { to: string; label: string } {
  if (t.kind === 'six' && !t.match) return { to: `/team/${t.id}`, label: '6명 초대하기' }
  if (!teamFull(t) && t.match?.status === 'accepted') return { to: `/team/${t.id}`, label: '새 팀원 초대하기' }
  if (!teamFull(t)) return { to: `/team/${t.id}`, label: '친구 초대하기' }
  if (!t.match && t.incoming) return { to: `/match/${t.id}`, label: '받은 신청 보기' }
  if (!t.match && t.guest) return { to: `/team/${t.id}`, label: '상대 팀 초대 링크' }
  if (!t.match && !t.public) return { to: `/team/${t.id}`, label: '상대 만날 방법 고르기' }
  if (!t.match) return { to: `/match/${t.id}`, label: '상대 팀 찾기' }
  if (t.match.status === 'rejected') return { to: `/match/${t.id}`, label: '다른 팀 찾기' }
  if (t.match.status === 'requested') return { to: `/match/${t.id}`, label: '신청 현황 보기' }
  return { to: `/chat/${t.id}`, label: t.match.plan ? '단체 채팅방' : '채팅방에서 약속 투표' }
}

/** 정렬: 약속 확정(가까운 순) → 진행 중 → 팀 모으는 중 */
function rank(t: Team) {
  if (t.match?.plan?.confirmedAt) return new Date(t.match.plan.confirmedAt).getTime()
  if (t.match) return 1e15
  return 2e15
}

/** 인증 후 처음 보는 메인 화면. 진행 중인 과팅들을 카드로 보고 다음 할 일로 이동 */
export default function HomePage() {
  const { user, teams = [], history = [] } = useApp()
  // 확정된 약속 날짜가 지난 과팅은 '지난 과팅/학팅'으로 자동 이동 (채팅방은 그대로)
  const active = teams.filter((t) => !isPast(t))
  const past = teams.filter(isPast)
  const sorted = [...active].sort((a, b) => rank(a) - rank(b))

  return (
    <div className="page">
      <Link to="/profile" className="me-card" aria-label="내 프로필">
        <Avatar name={user!.name} photo={user!.photo} size={52} />
        <div className="grow">
          <h2>{user!.name}님, 안녕하세요 👋</h2>
          <p className="muted small">{user!.school} · {user!.dept} · {String(user!.admissionYear).slice(2)}학번</p>
        </div>
        <span className="muted">›</span>
      </Link>

      <div className="team-head"><b>내 과팅/학팅 {active.length > 0 && <span className="muted">{active.length}</span>}</b></div>
      {active.length === 0 && <p className="muted small">아직 진행 중인 과팅/학팅이 없어요. 함께 갈 친구 2명과 팀을 만들어 보세요.</p>}

      {sorted.map((t) => {
        const op = opponentById(t.match?.opponentId)
        const accepted = t.match?.status === 'accepted'
        const confirmed = t.match?.plan?.confirmedAt
        const act = nextAction(t)
        return (
          <div key={t.id} className={'card colored' + (confirmed ? ' soft' : '')} style={{ '--c': teamColor(t) } as React.CSSProperties}>
            <div className="team-head">
              <b><span className="chip-color" />{roomTitle(t, accepted ? op?.name : undefined)}</b>
            </div>
            <div className="small muted">{t.members.map((m) => m.name).join(', ')}</div>
            {op && accepted && <div className="aff">{affiliations(op.members, op.school).map((a) => <span key={a}>{a}</span>)}</div>}
            {confirmed ? (
              <div><span className="big-text">{fmtDate(confirmed)}</span>{t.match!.plan!.confirmedPlace && <div className="small">{t.match!.plan!.confirmedPlace}</div>}</div>
            ) : (
              <div className="small">{teamStatus(t)}</div>
            )}
            <div className="row">
              <Link className="btn primary" to={act.to}>{act.label}</Link>
            </div>
          </div>
        )
      })}

      <Link className="btn ghost big" to="/team/new">+ 새 과팅/학팅 방 만들기</Link>

      <div className="card">
        <b>지난 과팅/학팅</b>
        {history.length === 0 && past.length === 0 ? (
          <p className="muted small">아직 기록이 없어요. 약속 날짜가 지나면 자동으로 여기에 쌓여요.</p>
        ) : (
          <ul className="history">
            {past.map((t) => (
              <li key={t.id}>
                <Link to={`/chat/${t.id}`}>{roomTitle(t, opponentById(t.match!.opponentId)?.name)}</Link>
                <span className="muted small nowrap">{fmtDate(t.match!.plan!.confirmedAt!)}</span>
              </li>
            ))}
            {history.map((h) => (
              <li key={h.endedAt}>
                <span>{h.teamName ? `${h.teamName} × ` : ''}'{h.opponentName}' <span className="muted small">{h.opponentSchool}</span></span>
                <span className="muted small nowrap">{h.at ? fmtDate(h.at) : '약속 전 종료'}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">기록과 채팅은 약속 날짜로부터 6개월 뒤 자동으로 지워져요.</p>
      </div>
    </div>
  )
}
