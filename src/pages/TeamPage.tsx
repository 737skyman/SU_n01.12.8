import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { addDemoFriend, createTeam, inviteLink, isLeader, leaveTeam, removeMember, TEAM_SIZE, teamById, teamFull, useApp } from '../lib/store'

export default function TeamPage() {
  const { user } = useApp()
  const { id } = useParams()
  const nav = useNavigate()
  const team = teamById(id)
  const [name, setName] = useState('')
  const [intro, setIntro] = useState('')
  const [copied, setCopied] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [removing, setRemoving] = useState<string>() // 내보내기 확인 중인 팀원 id

  if (id !== 'new' && !team) return <Navigate to="/home" replace />
  if (!team) {
    return (
      <form
        className="page"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) nav(`/team/${createTeam(name.trim(), intro.trim())}`, { replace: true })
        }}
      >
        <h2>새 과팅 팀 만들기</h2>
        <p className="muted small">과팅마다 함께 갈 친구 2명과 팀을 새로 짜요. 팀을 만들면 초대 링크와 QR이 생겨요.</p>
        <label>팀 이름<input value={name} onChange={(e) => setName(e.target.value)} placeholder={`예: ${user!.dept} 동기들`} maxLength={15} /></label>
        <label>한 줄 소개<textarea value={intro} onChange={(e) => setIntro(e.target.value)} placeholder="어떤 분위기의 팀인지 적어 주세요" maxLength={80} rows={3} /></label>
        <button className="btn primary big" disabled={!name.trim()}>팀 만들기</button>
        <p className="muted small center">친구에게 초대 링크를 받았다면, 그 링크를 열면 바로 합류돼요.</p>
      </form>
    )
  }

  const link = inviteLink(team)
  const full = teamFull(team)

  async function share() {
    const text = `과팅 팀 '${team!.name}'에 들어와! ${link}`
    try {
      if (!navigator.share) throw new Error('no share')
      await navigator.share({ title: '과팅 팀 초대', text, url: link })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return // 사용자가 공유 창을 닫음
      try {
        await navigator.clipboard.writeText(link)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      } catch { /* 복사도 막힌 환경 */ }
    }
  }

  return (
    <div className="page">
      <h2>{team.name}</h2>
      {team.intro && <p className="muted">{team.intro}</p>}

      <div className="slots">
        {Array.from({ length: TEAM_SIZE }, (_, i) => team.members[i]).map((m, i) => (
          <div key={i} className={'slot' + (m ? ' filled' : '')}>
            <div className="avatar">{m ? m.name.slice(0, 1) : '+'}</div>
            <div className="small">{m ? m.name + (m.isMe ? ' (나)' : '') + (i === 0 ? ' 👑' : '') : '빈자리'}</div>
            {m && !m.isMe && isLeader(team) && (
              removing === m.id ? (
                <button className="link danger" onClick={() => { removeMember(team.id, m.id); setRemoving(undefined) }}>정말 내보내기</button>
              ) : (
                <button className="link" onClick={() => setRemoving(m.id)}>교체하기</button>
              )
            )}
          </div>
        ))}
      </div>

      {!full && team.match?.status === 'accepted' && (
        <div className="card soft small">
          매칭된 상태라 채팅방은 그대로 열려 있어요. 새 팀원이 들어오면 채팅방에 알림이 가고, 지난 대화도 볼 수 있어요.
          <Link to={`/chat/${team.id}`}>단체 채팅방으로 ›</Link>
        </div>
      )}
      {!full ? (
        <>
          <div className="card center">
            <p className="small muted">친구에게 이 링크나 QR을 보여 주세요</p>
            <QRCodeSVG value={link} size={156} />
            <div className="code-line">초대 코드 <b>{team.code}</b></div>
            <button className="btn primary" onClick={share}>{copied ? '링크 복사됨!' : '초대 링크 보내기'}</button>
          </div>
          <button className="btn ghost" onClick={() => addDemoFriend(team.id)}>시연용: 친구가 링크로 들어온 것처럼 하기</button>
        </>
      ) : team.match?.status === 'accepted' ? (
        <Link className="btn primary big" to={`/chat/${team.id}`}>단체 채팅방으로</Link>
      ) : (
        <div className="card soft center">
          <b>팀 완성! 🎉</b>
          <p className="small muted">이제 상대 팀을 찾아볼까요?</p>
          <Link className="btn primary big" to={`/match/${team.id}`}>상대 팀 찾기</Link>
        </div>
      )}

      {leaving ? (
        <div className="card center">
          <b>정말 팀에서 나갈까요?</b>
          <div className="row">
            <button className="btn ghost" onClick={() => setLeaving(false)}>취소</button>
            <button className="btn primary" onClick={() => { leaveTeam(team.id); nav('/home') }}>나가기</button>
          </div>
        </div>
      ) : (
        <button className="link danger" onClick={() => setLeaving(true)}>팀 나가기</button>
      )}
    </div>
  )
}
