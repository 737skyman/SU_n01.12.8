import { useState } from 'react'
import Avatar from './Avatar'
import { genderLabel, getState } from '../lib/store'
import type { Gender, Member } from '../lib/types'

/** 상대에게 보이는 정보만 보여 줌: 닉네임·학교·학과·학번·성별 (+ 본인이 올린 사진·한 줄 소개). 실명은 절대 안 보임 */
export interface ProfileTarget {
  member: Member
  school: string // 팀 대표 학교 (멤버 학교가 비어 있을 때)
  gender: Gender
}

export function ProfileSheet({ target, onClose }: { target: ProfileTarget; onClose: () => void }) {
  const { member: m, school, gender } = target
  const u = getState().user
  const isMe = m.isMe || m.id === u?.id
  const photo = isMe ? u?.photo : undefined
  const bio = isMe ? u?.bio : undefined
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <Avatar name={m.name} photo={photo} size={80} />
        <h2>{m.name}{isMe && <span className="muted small"> (나)</span>}</h2>
        <div className="aff center-row"><span>{(m.school ?? school).replace('대학교', '대')} {m.dept}</span></div>
        <p className="small muted">{String(m.admissionYear).slice(2)}학번 · {genderLabel(gender)}</p>
        {bio && <p>“{bio}”</p>}
        <p className="hint">실명과 이메일은 보이지 않아요.</p>
        <button className="btn ghost" onClick={onClose}>닫기</button>
      </div>
    </div>
  )
}

/** 팀 구성원 목록. 누르면 그 사람 프로필 */
export function MemberList({ members, school, gender, label }: { members: Member[]; school: string; gender: Gender; label?: string }) {
  const [open, setOpen] = useState<Member>()
  return (
    <div className="member-list">
      {label && <div className="small muted">{label}</div>}
      {members.map((m) => (
        <button key={m.id} type="button" className="member-row" onClick={() => setOpen(m)}>
          <Avatar name={m.name} photo={m.isMe ? getState().user?.photo : undefined} size={36} />
          <span className="grow">
            <b>{m.name}</b>{m.isMe && <span className="muted small"> (나)</span>}
            <span className="small muted"> · {(m.school ?? school).replace('대학교', '대')} {m.dept} · {String(m.admissionYear).slice(2)}학번</span>
          </span>
          <span className="muted">›</span>
        </button>
      ))}
      {open && <ProfileSheet target={{ member: open, school, gender }} onClose={() => setOpen(undefined)} />}
    </div>
  )
}
