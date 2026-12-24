import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  addDemoFriend, addDemoGuest, cancelGuestInvite, cancelPublic, createTeam, requestPublic, guestFull, guestInviteLink, inviteLink, isLeader, leaveTeam,
  genderLabel, removeMember, startGuestInvite, TEAM_SIZE, teamById, teamFull, useApp,
} from '../lib/store'
import type { Member } from '../lib/types'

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
  const [kind, setKind] = useState<'three' | 'six'>('three')
  const [showQR, setShowQR] = useState(false) // 상대 팀 초대 QR 보이기
  const [inviting, setInviting] = useState(false) // 3명 방: 상대 팀 초대 이름 적는 중

  if (id !== 'new' && !team) return <Navigate to="/home" replace />
  if (!team) {
    return (
      <form
        className="page"
        onSubmit={(e) => {
          e.preventDefault()
          if (name.trim()) nav(`/team/${createTeam(name.trim(), kind === 'six' ? '' : intro.trim(), kind)}`, { replace: true })
        }}
      >
        <h2>새 과팅·학팅 방 만들기</h2>
        <p className="muted small">어떤 방을 만들까요? 만든 방은 다른 팀에게 자동으로 공개되지 않아요.</p>
        <div className="kind-pick">
          <button type="button" className={kind === 'three' ? 'on' : ''} onClick={() => setKind('three')}>
            <span className="kind-num">3명</span>
            <b>우리 팀 먼저 모으기</b>
            <span className="small muted">친구 2명을 모은 뒤, 아는 팀을 초대하거나 새로운 팀을 찾아요</span>
          </button>
          <button type="button" className={kind === 'six' ? 'on' : ''} onClick={() => setKind('six')}>
            <span className="kind-num">6명</span>
            <b>상대 팀이 이미 정해졌어요</b>
            <span className="small muted">링크 하나로 6명을 한 번에 초대해요. 다 들어오면 바로 채팅방이 열려요</span>
          </button>
        </div>
        <label>{kind === 'six' ? '방 이름' : '팀 이름'}<input value={name} onChange={(e) => setName(e.target.value)} placeholder={kind === 'six' ? '예: 경영×국문 과팅' : `예: ${user!.dept} 동기들`} maxLength={15} /></label>
        {kind === 'six' && <p className="hint">가입할 때 입력한 성별대로 남자 3명·여자 3명 두 팀으로 자동으로 나뉘어요. 자기 성별 쪽이 3명 차면 더 들어올 수 없어요.</p>}
        {kind === 'three' && <label>한 줄 소개<textarea value={intro} onChange={(e) => setIntro(e.target.value)} placeholder="어떤 분위기의 팀인지 적어 주세요" maxLength={80} rows={3} /></label>}
        <button className="btn primary big" disabled={!name.trim()}>방 만들기</button>
        <p className="muted small center">친구에게 초대 링크를 받았다면, 그 링크를 열면 바로 합류돼요.</p>
      </form>
    )
  }

  const link = inviteLink(team)
  const full = teamFull(team)
  const six = team.kind === 'six'
  const guest = team.guest
  const gLink = team.guestCode ? guestInviteLink(team) : ''

  async function share(link: string, text: string) {
    try {
      if (!navigator.share) throw new Error('no share')
      await navigator.share({ title: '과팅·학팅 초대', text, url: link })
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

      {six && <div className="side-label">우리 쪽 <b>{genderLabel(team.gender)} 팀</b> {team.members.length}/{TEAM_SIZE}</div>}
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
      {guest && (six || team.match) && <GuestSlots name={guest.name} members={guest.members} six={six} />}

      {!full && team.match?.status === 'accepted' && (
        <div className="card soft small">
          매칭된 상태라 채팅방은 그대로 열려 있어요. 새 팀원이 들어오면 채팅방에 알림이 가고, 지난 대화도 볼 수 있어요.
          <Link to={`/chat/${team.id}`}>단체 채팅방으로 ›</Link>
        </div>
      )}
      {six && !team.match ? (
        <>
          <div className="card center">
            <p className="small muted">6명 모두에게 이 링크나 QR을 보내 주세요. 링크를 열면 성별대로 바로 들어와요.</p>
            <QRCodeSVG value={link} size={156} />
            <div className="code-line">초대 코드 <b>{team.code}</b></div>
            <button className="btn primary" onClick={() => share(link, `'${team.name}' 과팅·학팅 방에 들어와! ${link}`)}>{copied ? '링크 복사됨!' : '초대 링크 보내기'}</button>
          </div>
          <div className="demo-col">
            <button className="btn ghost" disabled={full} onClick={() => addDemoFriend(team.id)}>{`시연용: ${genderLabel(team.gender)} 한 명 들어오기`}</button>
            <button className="btn ghost" disabled={guestFull(team)} onClick={() => addDemoGuest(team.id)}>{`시연용: ${guest!.name.replace(' 팀', '')} 한 명 들어오기`}</button>
          </div>
        </>
      ) : !full ? (
        <>
          <div className="card center">
            <p className="small muted">친구에게 이 링크나 QR을 보여 주세요</p>
            <QRCodeSVG value={link} size={156} />
            <div className="code-line">초대 코드 <b>{team.code}</b></div>
            <button className="btn primary" onClick={() => share(link, `과팅·학팅 팀 '${team.name}'에 들어와! ${link}`)}>{copied ? '링크 복사됨!' : '초대 링크 보내기'}</button>
          </div>
          <button className="btn ghost" onClick={() => addDemoFriend(team.id)}>시연용: 친구가 링크로 들어온 것처럼 하기</button>
        </>
      ) : team.guestCode && !guestFull(team) ? (
        <>
          <div className="card center">
            <b>{team.match ? '상대 팀 나머지 분들도 이 링크로 들어와요' : '상대 팀에게 초대 링크나 QR을 보내 주세요'}</b>
            <p className="small muted">받은 사람이 각자 "참여하기"만 누르면 바로 단체 채팅방에 들어와요. 3명이 다 들어오면 링크는 닫혀요. 다른 팀에게는 공개되지 않아요.</p>
            {showQR ? <QRCodeSVG value={gLink} size={156} /> : <button className="link" onClick={() => setShowQR(true)}>QR 보기</button>}
            <button className="btn primary" onClick={() => share(gLink, `'${team.name}' 팀이 과팅·학팅에 초대했어요! ${gLink}`)}>{copied ? '링크 복사됨!' : '초대 링크 보내기'}</button>
          </div>
          <button className="btn ghost" onClick={() => addDemoGuest(team.id)}>시연용: 상대 팀 사람이 링크로 들어온 것처럼 하기</button>
          {team.match ? (
            <Link className="btn primary big" to={`/chat/${team.id}`}>단체 채팅방으로</Link>
          ) : (
            <button className="link" onClick={() => cancelGuestInvite(team.id)}>초대 취소하고 다른 방법 고르기</button>
          )}
        </>
      ) : team.match?.status === 'accepted' ? (
        <Link className="btn primary big" to={`/chat/${team.id}`}>단체 채팅방으로</Link>
      ) : team.match || team.public || team.incoming ? (
        <Link className="btn primary big" to={`/match/${team.id}`}>{team.public && !team.match && !team.incoming ? '공개됐어요! 상대 팀 찾으러 가기' : '상대 팀 찾기 화면으로'}</Link>
      ) : team.publicApprovals ? (
        <div className="card center">
          <b>우리 팀 공개 동의 받는 중 {team.publicApprovals.length}/{team.members.length}</b>
          <p className="small muted">상대 팀 찾기를 하면 우리 팀 가린 이름(예: 전O환)·학교·학과·학번·성별·평균 나이가 다른 팀에게 보여요. 3명 모두 동의해야 공개돼요.</p>
          <div className="approvals center-row">
            {team.members.map((m) => (
              <span key={m.id} className={team.publicApprovals!.includes(m.name) ? 'ok' : ''}>{team.publicApprovals!.includes(m.name) ? '✓ ' : ''}{m.name}</span>
            ))}
          </div>
          <button className="link" onClick={() => cancelPublic(team.id)}>공개 취소</button>
        </div>
      ) : inviting ? (
        <div className="card center">
          <b>상대 팀을 어떻게 초대할까요?</b>
          <div className="row">
            <button className="btn primary" onClick={() => { startGuestInvite(team.id); setInviting(false); const l = guestInviteLink(teamById(team.id)!); share(l, `'${team.name}' 팀이 과팅·학팅에 초대했어요! ${l}`) }}>초대 링크</button>
            <button className="btn primary" onClick={() => { startGuestInvite(team.id); setInviting(false); setShowQR(true) }}>QR 만들기</button>
          </div>
          <button className="link" onClick={() => setInviting(false)}>취소</button>
        </div>
      ) : (
        <div className="card soft center">
          <b>팀 완성! 🎉</b>
          <p className="small muted">상대 팀을 어떻게 만날까요?</p>
          <button className="btn primary big" onClick={() => setInviting(true)}>상대 팀 초대하기</button>
          <p className="small muted">이미 만나기로 한 팀이 있을 때. 링크로 바로 같은 채팅방에 들어와요.</p>
          <button className="btn ghost big" onClick={() => requestPublic(team.id)}>상대 팀 찾기</button>
          <p className="small muted">새로운 팀을 만나고 싶을 때. 다른 팀에게 우리 팀이 공개돼요. 팀원 3명이 모두 동의해야 공개돼요.</p>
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

/** 링크로 초대한 상대 팀 자리 (6명 방, 또는 3명 방에서 상대 팀 초대) */
function GuestSlots({ name, members, six }: { name: string; members: Member[]; six: boolean }) {
  return (
    <>
      <div className="side-label">{six ? '상대 쪽' : '상대 팀'} <b>{name}</b> {members.length}/{TEAM_SIZE}</div>
      <div className="slots guest">
        {Array.from({ length: TEAM_SIZE }, (_, i) => members[i]).map((m, i) => (
          <div key={i} className={'slot' + (m ? ' filled' : '')}>
            <div className="avatar">{m ? m.name.slice(0, 1) : '+'}</div>
            <div className="small">{m ? m.name : '빈자리'}</div>
          </div>
        ))}
      </div>
    </>
  )
}
