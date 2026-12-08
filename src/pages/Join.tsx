import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { joinTeam, useApp } from '../lib/store'

export default function Join() {
  const { code = '' } = useParams()
  const [q] = useSearchParams()
  const loc = useLocation()
  const nav = useNavigate()
  const { user, team } = useApp()
  const teamName = q.get('t') || '이름 없는 팀'
  const leader = q.get('l') || '친구'

  return (
    <div className="page">
      <div className="card center">
        <div className="avatar big">{leader.slice(0, 1)}</div>
        <h2>{leader}님이 과팅 팀에 초대했어요</h2>
        <p className="muted">팀 이름: <b>{teamName}</b> · 코드 {code}</p>
      </div>

      {!user?.verified ? (
        <>
          <p className="small muted center">합류하려면 먼저 학교 인증이 필요해요 (1분).</p>
          <Link className="btn primary big" to={`/signup?next=${encodeURIComponent(loc.pathname + loc.search)}`}>학교 인증하고 합류하기</Link>
        </>
      ) : team?.code === code ? (
        <Link className="btn primary big" to="/team">이미 이 팀에 있어요 · 팀 보기</Link>
      ) : (
        <>
          {team && <p className="small error center">지금 팀('{team.name}')에서 나가고 이 팀으로 옮겨요.</p>}
          <button className="btn primary big" onClick={() => { joinTeam(code, teamName, leader); nav('/team') }}>이 팀에 합류하기</button>
        </>
      )}
      <p className="small muted center">시제품 안내: 서버 연결 전이라 합류 결과는 이 기기에만 보여요.</p>
    </div>
  )
}
