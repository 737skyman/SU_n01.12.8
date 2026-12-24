import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { genderLabel, joinAsGuest, joinTeam, maskName, useApp } from '../lib/store'

/**
 * 초대 링크로 들어온 화면. 링크 종류 3가지:
 * - (기본) 우리 팀원 초대: 그 팀에 합류
 * - k=six: 6명 방 초대: 가입할 때 입력한 성별로 자동으로 팀이 나뉘어 바로 들어감
 *   (서버 연결 후: 내 성별 쪽 3명이 이미 찼으면 '자리가 다 찼어요' 안내를 보여 주고 못 들어감)
 * - k=op: 아는 상대 팀 초대: 방장과 상관없이 각자 "참여하기"만 누르면 단체 채팅방으로
 */
export default function Join() {
  const { code = '' } = useParams()
  const [q] = useSearchParams()
  const loc = useLocation()
  const nav = useNavigate()
  const { user, teams = [] } = useApp()
  const teamName = q.get('t') || '이름 없는 팀'
  const leader = q.get('l') || '친구'
  // 아직 참여 전이라 초대한 사람 이름은 가려서 보여 줌 (들어가면 채팅방에서 실명)
  const shown = maskName(leader)
  const kind = q.get('k')
  const guestName = q.get('g') || ''
  const hostGender = q.get('s') === 'F' ? 'F' : 'M'
  const mine = teams.find((t) => t.code === code || t.code === 'g-' + code)

  const title =
    kind === 'six' ? `${shown}님이 6명 과팅·학팅 방에 초대했어요`
    : kind === 'op' ? `'${teamName}' 팀이 과팅·학팅에 초대했어요`
    : `${shown}님이 과팅·학팅 팀에 초대했어요`

  return (
    <div className="page">
      <div className="card center">
        <div className="avatar big">{leader.slice(0, 1)}</div>
        <h2>{title}</h2>
        {kind === 'six' ? (
          <p className="muted">방 이름: <b>{teamName}</b> · 남자 3명 + 여자 3명</p>
        ) : kind === 'op' ? (
          <p className="muted">팀장 {shown} · 다른 사람 승인 없이, 참여하기를 누르면 바로 단체 채팅방에 들어가요. 먼저 나눈 대화도 볼 수 있어요.</p>
        ) : (
          <p className="muted">팀 이름: <b>{teamName}</b> · 코드 {code}</p>
        )}
      </div>

      {!user?.verified ? (
        <>
          <p className="small muted center">들어가려면 먼저 학교 인증이 필요해요 (1분).</p>
          <Link className="btn primary big" to={`/signup?next=${encodeURIComponent(loc.pathname + loc.search)}`}>학교 인증하고 들어가기</Link>
        </>
      ) : mine ? (
        <Link className="btn primary big" to={mine.match ? `/chat/${mine.id}` : `/team/${mine.id}`}>이미 들어와 있어요 · 보러 가기</Link>
      ) : kind === 'six' ? (
        <>
          <p className="small muted center">가입할 때 입력한 성별대로 <b>{genderLabel(user.gender)} 팀</b>으로 들어가요.</p>
          <button className="btn primary big" onClick={() => nav(`/team/${joinTeam(code, teamName, leader, { six: { myGender: user.gender, hostGender } })}`)}>
            들어가기
          </button>
        </>
      ) : kind === 'op' ? (
        <button className="btn primary big" onClick={() => nav(`/chat/${joinAsGuest(code, teamName, leader, guestName)}`)}>참여하기</button>
      ) : (
        <>
          <p className="small muted center">이미 상대 팀과 채팅방이 열린 팀이라면, 들어가면 그 채팅방의 지난 대화도 볼 수 있어요.</p>
          <button className="btn primary big" onClick={() => nav(`/team/${joinTeam(code, teamName, leader)}`)}>이 팀에 합류하기</button>
        </>
      )}
      <p className="small muted center">시제품 안내: 서버 연결 전이라 들어간 결과는 이 기기에만 보여요.</p>
    </div>
  )
}
