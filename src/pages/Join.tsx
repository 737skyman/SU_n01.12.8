import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { joinTeam, useApp } from '../lib/store'

export default function Join() {
  const { code = '' } = useParams()
  const [q] = useSearchParams()
  const loc = useLocation()
  const nav = useNavigate()
  const { user, teams = [] } = useApp()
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
      ) : teams.some((t) => t.code === code) ? (
        <Link className="btn primary big" to={`/team/${teams.find((t) => t.code === code)!.id}`}>이미 이 팀에 있어요 · 팀 보기</Link>
      ) : (
        <>
          <button className="btn primary big" onClick={() => nav(`/team/${joinTeam(code, teamName, leader)}`)}>이 팀에 합류하기</button>
        </>
      )}
      <p className="small muted center">시제품 안내: 서버 연결 전이라 합류 결과는 이 기기에만 보여요.</p>
    </div>
  )
}
