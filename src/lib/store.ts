/**
 * 앱 데이터 저장소 (시연 모드).
 *
 * 지금은 모든 데이터를 "이 브라우저 안(localStorage)"에만 저장합니다.
 * 서버가 없어서 비용이 0원이고 개인정보가 밖으로 나가지 않습니다.
 * 나중에 Supabase(무료 서버)를 붙일 때는 이 파일의 함수들만
 * 서버 호출로 바꾸면 화면 코드는 그대로 쓸 수 있게 나눠 두었습니다.
 */
import { useSyncExternalStore } from 'react'
import { DEMO_FRIENDS, DEMO_GUESTS, DEMO_OPPONENTS, DEMO_REPLIES } from './data'
import type { AppState, CalEvent, ChatMessage, Consents, Match, Member, OpponentTeam, PendingVerify, Team, User } from './types'

const KEY = 'gwating-demo-v1'
const TEAM_SIZE = 3

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return migrate(JSON.parse(raw))
  } catch {
    /* 저장된 값이 깨졌으면 새로 시작 */
  }
  return { blocked: [], reports: [] }
}

/** 예전 버전(팀 1개·과팅 1개)으로 저장된 데이터를 새 구조(팀 여러 개)로 옮김 */
function migrate(s: AppState & { team?: Team; match?: Match }): AppState {
  if (s.team && !s.teams) {
    s.teams = [{ ...s.team, match: s.match }]
  }
  delete s.team
  delete s.match
  // 닉네임을 없애고 실명만 쓰게 바뀜: 예전 데이터는 실명으로 맞춤
  if (s.user?.realName && s.user.name !== s.user.realName) s.user = { ...s.user, name: s.user.realName }
  return purgeOld(s)
}

/** 보관 기간: 약속 날짜(또는 마친 날)로부터 6개월이 지난 과팅·채팅 기록은 자동 삭제 */
export const KEEP_MONTHS = 6
function expired(ts: number) {
  const limit = new Date()
  limit.setMonth(limit.getMonth() - KEEP_MONTHS)
  return ts < limit.getTime()
}
function purgeOld(s: AppState): AppState {
  return {
    ...s,
    teams: s.teams?.filter((t) => !(t.match?.plan?.confirmedAt && !t.match.plan.revote && expired(dayEnd(t.match.plan.confirmedAt)))),
    history: s.history?.filter((h) => !expired(h.endedAt)),
  }
}

/** 날짜 문자열(YYYY-MM-DD 또는 예전 ISO)을 그날 밤 11:59 시각으로 */
function dayEnd(d: string) {
  const x = parseDay(d)
  x.setHours(23, 59, 59, 999)
  return x.getTime()
}
export function parseDay(d: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d)
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(d)
}

/** 확정된 약속 날짜가 지난 과팅 = 이전 기록 (채팅방은 계속 쓸 수 있음) */
export function isPast(t: Team) {
  const at = t.match?.plan?.confirmedAt
  return !!at && t.match?.status === 'accepted' && !t.match.plan!.revote && dayEnd(at) < Date.now()
}

/** 기록이 지워지는 날 */
export function deleteDate(t: Team) {
  const d = parseDay(t.match!.plan!.confirmedAt!)
  d.setMonth(d.getMonth() + KEEP_MONTHS)
  return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`
}

let state: AppState = load()
const listeners = new Set<() => void>()

function set(next: AppState) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* 저장이 막힌 환경(예: 미리보기 창)에서는 메모리에만 보관 */
  }
  listeners.forEach((l) => l())
}

export function useApp(): AppState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => state,
  )
}

export const getState = () => state

const uid = () => Math.random().toString(36).slice(2, 10)
const inviteCode = () => Math.random().toString(36).slice(2, 8).toUpperCase()

// ───────────── 가입·인증 ─────────────

/** 만 19세 이상(올해 기준 출생연도)인지 확인. [가정] 청소년보호법 기준 연 나이 19세. */
export function isAdult(birthYear: number, now = new Date()) {
  return now.getFullYear() - birthYear >= 19
}

/** 선택한 학교의 메일 도메인과 이메일이 맞는지 확인.
 *  학교 도메인을 모르면(목록에 비어 있으면) .ac.kr / .edu 메일이면 통과 */
export function emailMatchesSchool(email: string, domains: string[]) {
  const host = email.trim().toLowerCase().split('@')[1] ?? ''
  if (!host) return false
  if (!domains.length) return host.endsWith('.ac.kr') || host.endsWith('.edu')
  return domains.some((d) => host === d || host.endsWith('.' + d))
}

export function startVerify(draft: PendingVerify['draft']) {
  // 실제 서비스: 서버가 학교 메일로 6자리 코드를 보냅니다.
  // 시연 모드: 코드를 만들어 화면에 보여 줍니다.
  const code = String(Math.floor(100000 + Math.random() * 900000))
  set({ ...state, pendingVerify: { email: draft.email, code, draft } })
  return code
}

export function confirmVerify(code: string): boolean {
  const p = state.pendingVerify
  if (!p || p.code !== code.trim()) return false
  const user: User = { ...p.draft, id: uid(), verified: true }
  set({ ...state, user, pendingVerify: undefined })
  return true
}

/** 선택 동의(프로필 사진) 하기/철회. 철회하면 올린 프로필 사진도 지움 */
export function setPhotoConsent(on: boolean) {
  const u = state.user!
  const consents: Consents = { ...u.consents!, photo: on ? Date.now() : undefined }
  set({ ...state, user: { ...u, consents, ...(on ? {} : { photo: undefined }) } })
}

export function markChatPhotoNotice() {
  set({ ...state, user: { ...state.user!, chatPhotoNotice: true } })
}

/** 프로필 수정. 학교·이메일·출생연도·성별은 인증과 묶여 있어 여기서 바꾸지 않음 */
/**
 * 이름 가리기: 매칭 전 온라인(상대 팀 찾기·팀 프로필·신청, 참여 전 초대 화면)에서 씀.
 * 2글자 김O · 3글자 전O환 · 4글자 이상은 첫·끝 글자만 남기고 가운데를 O로
 */
export function maskName(n: string) {
  const c = [...n.trim()]
  if (c.length <= 1) return n
  if (c.length === 2) return c[0] + 'O'
  return c[0] + 'O'.repeat(c.length - 2) + c[c.length - 1]
}

export function updateProfile(patch: Partial<Pick<User, 'dept' | 'admissionYear' | 'photo' | 'bio'>>) {
  const user = { ...state.user!, ...patch }
  // 내가 들어 있는 팀의 내 정보도 함께 바꿈
  const teams = (state.teams ?? []).map((t) => ({
    ...t,
    leaderName: t.members[0]?.isMe ? user.name : t.leaderName,
    members: t.members.map((m) => (m.isMe ? { ...m, name: user.name, dept: user.dept, admissionYear: user.admissionYear } : m)),
  }))
  set({ ...state, user, teams })
}


// ───────────── 팀 (과팅 하나 = 팀 하나 = 채팅방 하나) ─────────────

function me(): Member {
  const u = state.user!
  return { id: u.id, name: u.name, school: u.school, dept: u.dept, admissionYear: u.admissionYear, isMe: true }
}

export const teams = () => state.teams ?? []

/** 과팅(팀)마다 다른 색. 채팅방·카드를 한눈에 구분하려고 씀 */
export const TEAM_COLORS = ['#f0644f', '#e8930c', '#3f9b6e', '#d64f86', '#2e8fa3', '#8e5bc9', '#b7791f', '#5c7cfa']
export function teamColor(t: Team) {
  if (t.color) return t.color
  let h = 0
  for (const c of t.id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return TEAM_COLORS[h % TEAM_COLORS.length]
}
function nextColor() {
  const used = new Set(teams().map(teamColor))
  return TEAM_COLORS.find((c) => !used.has(c)) ?? TEAM_COLORS[teams().length % TEAM_COLORS.length]
}
export const teamById = (id?: string) => teams().find((t) => t.id === id)

/** 팀 하나만 바꿔서 저장 */
function updateTeam(id: string, fn: (t: Team) => Team | undefined) {
  const next = teams().flatMap((t) => {
    if (t.id !== id) return [t]
    const r = fn(t)
    return r ? [r] : []
  })
  set({ ...state, teams: next })
}

/** 새 과팅을 위한 팀 만들기. 만든 팀 id를 돌려줌 */
export const genderLabel = (g: 'M' | 'F') => (g === 'M' ? '남자' : '여자')
const otherGender = (g: 'M' | 'F') => (g === 'M' ? 'F' : 'M')

/** 방 제목: 6명 방은 방 이름 하나, 3명 방은 '우리 팀 × 상대 팀' */
export function roomTitle(t: Team, opName?: string) {
  return t.kind === 'six' || !opName ? t.name : `${t.name} × ${opName}`
}

export function createTeam(name: string, intro: string, kind: 'three' | 'six' = 'three') {
  const u = state.user!
  const id = uid()
  const team: Team = {
    kind,
    // 6명 방은 남자/여자로 두 팀을 나눔. 상대 쪽은 나와 다른 성별
    ...(kind === 'six' && { guest: newGuest(id, genderLabel(otherGender(u.gender)) + ' 팀') }),
    id,
    name,
    intro,
    code: inviteCode(),
    school: u.school,
    gender: u.gender,
    leaderName: u.name,
    members: [me()],
    color: nextColor(),
  }
  set({ ...state, teams: [...teams(), team] })
  return team.id
}

function newGuest(teamId: string, name: string, members: Member[] = []): OpponentTeam {
  return {
    id: 'guest-' + teamId,
    name: name || '상대 팀',
    school: state.user!.school,
    dept: '',
    gender: state.user!.gender === 'M' ? 'F' : 'M',
    avgAge: 22,
    intro: '',
    tags: [],
    members,
    invited: true,
  }
}

/** 초대 링크로 들어왔을 때: 그 팀을 내 팀 목록에 추가 (시연 모드에서는 이 기기 안에서만 반영) */
export function joinTeam(code: string, teamName: string, leaderName: string, opts: { six?: { myGender: 'M' | 'F'; hostGender: 'M' | 'F' } } = {}) {
  const exist = teams().find((t) => t.code === code)
  if (exist) return exist.id
  const u = state.user!
  const leader: Member = { id: 'leader-' + code, name: leaderName, dept: u.dept, admissionYear: u.admissionYear }
  const id = uid()
  const six = opts.six
  // 6명 방: 방을 만든 사람과 같은 성별을 고르면 그쪽 팀으로, 다르면 상대 쪽 팀으로 (내 화면에선 내 쪽이 '우리 팀')
  const otherSide = !!six && six.myGender !== six.hostGender
  const team: Team = {
    id,
    name: teamName,
    intro: '',
    code,
    school: u.school,
    gender: six ? six.myGender : u.gender,
    leaderName: otherSide ? u.name : leaderName,
    members: otherSide ? [me()] : [leader, me()],
    color: nextColor(),
    ...(six && {
      kind: 'six' as const,
      guest: newGuest(id, genderLabel(otherGender(six.myGender)) + ' 팀', otherSide ? [leader] : []),
    }),
  }
  set({ ...state, teams: [...teams(), team] })
  return team.id
}

/** 시연용: 친구 한 명이 초대 링크로 들어온 것처럼 추가 */
export function addDemoFriend(teamId: string) {
  updateTeam(teamId, (t) => {
    if (t.members.length >= TEAM_SIZE) return t
    const used = new Set(teams().flatMap((x) => x.members.map((m) => m.name)))
    const name = DEMO_FRIENDS.find((n) => !used.has(n)) ?? DEMO_FRIENDS[t.members.length % DEMO_FRIENDS.length]
    const friend: Member = { id: uid(), name, dept: state.user!.dept, admissionYear: state.user!.admissionYear }
    // 이미 매칭된 팀이면 채팅방에 새 팀원 소식을 남김 (상대 팀도 봄)
    const match = t.match?.status === 'accepted'
      ? { ...t.match, messages: [...t.match.messages, sys(`${name}님이 '${t.name}' 팀에 새로 들어왔어요. 지난 대화도 볼 수 있어요.`)] }
      : t.match
    return { ...t, members: [...t.members, friend], match }
  })
  afterJoin(teamId)
}

/** 6명 방이 다 차면 채팅방 열기 / 3명 방은 공개했을 때만 시연용 받은 신청 */
function afterJoin(teamId: string) {
  const t = teamById(teamId)!
  if (t.kind === 'six') return openSixRoom(teamId)
  if (teamFull(t) && !t.match && t.public) demoIncoming(teamId)
}

// ───────────── 링크로 아는 상대 팀 초대 (공개 목록에 안 올라감) ─────────────

/** 6명 방: 우리 팀 3명 + 상대 팀 3명이 다 들어오면 그대로 단체 채팅방이 열림 */
function openSixRoom(teamId: string) {
  const t = teamById(teamId)!
  if (t.match || !teamFull(t) || (t.guest?.members.length ?? 0) < TEAM_SIZE) return
  updateTeam(teamId, (x) => ({
    ...x,
    match: { opponentId: x.guest!.id, status: 'accepted', messages: [sys(`6명이 모두 모였어요! '${x.name}' 단체 채팅방이 열렸어요.`)] },
  }))
}

/** 3명 방: 우리 팀이 다 모인 뒤 아는 상대 팀에게 보낼 초대 링크 만들기 */
export function startGuestInvite(teamId: string) {
  updateTeam(teamId, (t) => (t.guestCode ? t : { ...t, public: false, publicApprovals: undefined, guestCode: inviteCode(), guest: newGuest(t.id, '') }))
}

export function cancelGuestInvite(teamId: string) {
  updateTeam(teamId, (t) => (t.match ? t : { ...t, guestCode: undefined, guest: undefined }))
}

/**
 * 3명 방: '상대 팀 찾기'(다른 팀에게 공개). 한 명이 누르면 공개 요청이 되고,
 * 우리 팀 3명이 모두 동의해야 실제로 공개됨 (내 정보가 공개되는 걸 각자 확인)
 */
export function requestPublic(teamId: string) {
  const t = teamById(teamId)
  if (!t || t.public || t.kind === 'six' || t.guest || !teamFull(t)) return
  const meName = state.user!.name
  updateTeam(teamId, (x) => ({ ...x, publicApprovals: [...new Set([...(x.publicApprovals ?? []), meName])] }))
  // 시연 모드: 나머지 팀원이 차례로 동의
  t.members.filter((m) => !m.isMe).forEach((m, k) => {
    setTimeout(() => {
      updateTeam(teamId, (x) => {
        if (!x.publicApprovals || x.public) return x
        const publicApprovals = [...new Set([...x.publicApprovals, m.name])]
        const done = x.members.every((mm) => publicApprovals.includes(mm.isMe ? meName : mm.name))
        return { ...x, publicApprovals, public: done || undefined }
      })
      const now = teamById(teamId)
      if (now?.public && !now.match) demoIncoming(teamId)
    }, 900 * (k + 1))
  })
}

export function cancelPublic(teamId: string) {
  updateTeam(teamId, (t) => (t.public ? t : { ...t, publicApprovals: undefined }))
}

export const guestFull = (t: Team) => (t.guest?.members.length ?? 0) >= TEAM_SIZE

/** 시연용: 상대 팀 사람이 초대 링크로 들어온 것처럼. 방장과 상관없이 각자 '참여하기'만 누르면 들어옴 */
export function addDemoGuest(teamId: string) {
  const t = teamById(teamId)!
  if (!t.guest || guestFull(t)) return
  const used = new Set(t.guest.members.map((m) => m.name))
  const g = DEMO_GUESTS.find((x) => !used.has(x.name))!
  const member: Member = { id: uid(), name: g.name, dept: g.dept, admissionYear: state.user!.admissionYear }
  updateTeam(teamId, (x) => {
    const guest = { ...x.guest!, members: [...x.guest!.members, member] }
    // 상대 팀 이름은 우리가 정하지 않음. 첫 사람이 들어오면 그 사람 학교·학과로 표시
    if (x.kind !== 'six' && guest.name === '상대 팀') guest.name = `${guest.school.replace('대학교', '대')} ${g.dept}`
    const n = guest.members.length
    let match = x.match
    if (x.kind !== 'six') {
      // 3명 방: 첫 사람이 들어오면 바로 채팅방이 열리고, 나머지는 같은 링크로 들어옴. 3명이 차면 링크 닫힘
      const note = n === 1
        ? sys(`'${guest.name}' ${g.name}님이 초대 링크로 들어와 단체 채팅방이 열렸어요. 나머지 분들도 같은 링크로 들어오면 돼요.`)
        : sys(`'${guest.name}' ${g.name}님이 들어왔어요.` + (n >= TEAM_SIZE ? ' 6명이 모두 모여 초대 링크는 닫혔어요.' : ''))
      match = match ? { ...match, messages: [...match.messages, note] } : { opponentId: guest.id, status: 'accepted', messages: [note] }
    }
    return { ...x, guest, match }
  })
  afterJoin(teamId)
}

/** 3명 방에서 상대 팀 초대 링크를 받은 사람이 '참여하기'를 눌렀을 때 (시연: 이 기기에서 상대 팀 입장으로) */
export function joinAsGuest(code: string, hostName: string, leaderName: string, myTeamName: string) {
  const exist = teams().find((t) => t.code === 'g-' + code)
  if (exist) return exist.id
  const u = state.user!
  const id = uid()
  const host: Member[] = [leaderName, ...DEMO_FRIENDS.slice(0, 2)].map((n, i) => ({ id: 'host-' + i, name: n, dept: u.dept, admissionYear: u.admissionYear }))
  const team: Team = {
    id,
    name: myTeamName || '우리 팀',
    intro: '',
    code: 'g-' + code,
    school: u.school,
    gender: u.gender,
    leaderName: u.name,
    members: [me()],
    color: nextColor(),
    guest: newGuest(id, hostName, host),
  }
  team.match = { opponentId: team.guest!.id, status: 'accepted', messages: [sys(`'${hostName}' 팀의 초대로 단체 채팅방에 들어왔어요. 우리 팀 친구들도 같은 링크로 들어오면 돼요.`)] }
  set({ ...state, teams: [...teams(), team] })
  return id
}

export function guestInviteLink(t: Team) {
  const base = window.location.href.split('#')[0]
  const q = new URLSearchParams({ k: 'op', t: t.name, l: t.leaderName })
  return `${base}#/join/${t.guestCode}?${q.toString()}`
}

/** 팀장(팀을 만든 사람)이 팀원을 내보냄 = 교체 준비. 빈자리는 같은 초대 링크로 다시 채움 */
export function removeMember(teamId: string, memberId: string) {
  updateTeam(teamId, (t) => {
    const out = t.members.find((m) => m.id === memberId)
    if (!out || out.isMe) return t
    const members = t.members.filter((m) => m.id !== memberId)
    // 받은 신청 수락 진행 중이면 그 사람의 수락은 지움 (새 팀원이 다시 수락해야 함)
    const incoming = t.incoming && { ...t.incoming, approvals: t.incoming.approvals.filter((n) => n !== out.name) }
    let match = t.match
    if (match?.status === 'accepted') {
      // 아직 확정 전인 날짜 투표에서는 그 사람의 표를 뺌
      const plan = match.plan && !match.plan.confirmedAt
        ? { ...match.plan, voters: match.plan.voters?.map((v) => v.filter((n) => n !== out.name)) }
        : match.plan
      match = { ...match, plan, messages: [...match.messages, sys(`${out.name}님이 '${t.name}' 팀에서 빠졌어요. 새 팀원을 초대하는 중이에요.`)] }
    } else if (match?.status === 'requested') {
      match = undefined // 신청 대기 중이었다면 3명이 아니게 되므로 신청 취소
    }
    const publicApprovals = t.publicApprovals?.filter((n) => n !== out.name)
    return { ...t, members, incoming, match, publicApprovals }
  })
}

export const isLeader = (t: Team) => !!t.members[0]?.isMe

export function leaveTeam(teamId: string) {
  updateTeam(teamId, () => undefined)
}

export const teamFull = (t?: Team) => !!t && t.members.length >= TEAM_SIZE
export { TEAM_SIZE }

export function inviteLink(t: Team) {
  const base = window.location.href.split('#')[0]
  const q = new URLSearchParams({ t: t.name, l: t.leaderName, ...(t.kind === 'six' && { k: 'six', s: t.gender }) })
  return `${base}#/join/${t.code}?${q.toString()}`
}

/** 팀 상태를 한 줄로 */
export function teamStatus(t: Team): string {
  if (t.kind === 'six' && !t.match) return `6명 방 모으는 중 ${t.members.length + (t.guest?.members.length ?? 0)}/6`
  if (!teamFull(t) && t.match?.status === 'accepted') return `팀원 교체 중 ${t.members.length}/${TEAM_SIZE}`
  if (!teamFull(t)) return `팀원 모으는 중 ${t.members.length}/${TEAM_SIZE}`
  if (t.incoming && !t.match) return '📩 받은 신청이 있어요'
  if (t.guest && !t.match) return '상대 팀 초대 링크 보냄 · 들어오길 기다리는 중'
  if (!t.match && !t.public && t.publicApprovals) return `공개 동의 받는 중 ${t.publicApprovals.length}/${t.members.length}`
  if (!t.match && !t.public) return '상대를 만날 방법 고르기 전'
  if (!t.match) return '상대 팀 찾는 중 (우리 팀 공개됨)'
  if (t.match.status === 'requested') return '상대 팀 답 기다리는 중'
  if (t.match.status === 'rejected') return '신청이 거절됐어요'
  if (t.match.plan?.confirmedAt) return `약속 확정 ${fmtDate(t.match.plan.confirmedAt)}`
  if (t.match.plan) return '약속 투표 중'
  return '매칭 완료 · 약속 정하기 전'
}

// ───────────── 매칭 ─────────────

/** 신청할 수 있는 상대 팀: 차단한 팀, 내 다른 팀이 이미 만나고 있는 팀, 이 팀의 신청을 거절한 팀은 뺌 */
export function opponents(forTeam?: Team) {
  const busy = new Set(
    teams().flatMap((t) => [t.match?.status !== 'rejected' ? t.match?.opponentId : undefined, t.incoming?.opponentId]).filter(Boolean),
  )
  const declined = new Set(forTeam?.declinedBy ?? [])
  return DEMO_OPPONENTS.filter((o) => !state.blocked.includes(o.id) && !busy.has(o.id) && !declined.has(o.id))
}

export function opponentById(id?: string) {
  return DEMO_OPPONENTS.find((o) => o.id === id) ?? teams().find((t) => t.guest?.id === id)?.guest
}

function sys(text: string): ChatMessage {
  return { id: uid(), author: '안내', side: 'system', text, at: Date.now() }
}

function updateMatch(teamId: string, fn: (m: Match) => Match | undefined) {
  updateTeam(teamId, (t) => (t.match ? { ...t, match: fn(t.match) } : t))
}

export function requestMatch(teamId: string, opponentId: string) {
  updateTeam(teamId, (t) => ({ ...t, match: { opponentId, status: 'requested', messages: [] } }))
  // 시연 모드: 상대 팀이 2초 뒤 자동으로 답함 (대부분 수락, demoDecline 팀은 거절)
  setTimeout(() => {
    const op = opponentById(opponentId)!
    updateMatch(teamId, (m) =>
      m.opponentId !== opponentId || m.status !== 'requested'
        ? m
        : op.demoDecline
          ? { ...m, status: 'rejected' }
          : { ...m, status: 'accepted', messages: [sys(`'${op.name}' 팀과 매칭됐어요! 6명 단체 채팅방이 열렸어요.`)] },
    )
  }, 2000)
}

/** 거절 안내를 확인하고 다시 상대 팀 찾기로. 거절한 팀은 이 팀 목록에서 빠짐 */
export function dismissRejected(teamId: string) {
  updateTeam(teamId, (t) => ({
    ...t,
    declinedBy: [...(t.declinedBy ?? []), t.match!.opponentId],
    match: undefined,
  }))
}

// ───────────── 받은 신청 (우리 팀 3명 모두 수락해야 매칭) ─────────────

/** 시연용: 팀이 다 모이면 잠시 뒤 다른 팀이 우리에게 신청을 보냄 */
function demoIncoming(teamId: string, tries = 0) {
  setTimeout(() => {
    const t = teamById(teamId)
    if (!t || t.incoming || t.match?.status === 'accepted') return
    // 우리 신청이 진행 중이면 조금 뒤 다시 시도
    if (t.match) return tries < 5 && demoIncoming(teamId, tries + 1)
    const op = opponents(t).find((o) => !o.demoDecline)
    if (!op) return
    updateTeam(teamId, (x) => ({ ...x, incoming: { opponentId: op.id, approvals: [] } }))
  }, 2500)
}

/** 내가 받은 신청에 수락. 시연 모드: 나머지 팀원 2명이 차례로 수락하면 매칭 성사 */
export function approveIncoming(teamId: string) {
  const meName = state.user!.name
  updateTeam(teamId, (t) => (t.incoming ? { ...t, incoming: { ...t.incoming, approvals: [...new Set([...t.incoming.approvals, meName])] } } : t))
  const t = teamById(teamId)!
  t.members.filter((m) => !m.isMe).forEach((m, k) => {
    setTimeout(() => {
      updateTeam(teamId, (x) => {
        if (!x.incoming) return x
        const approvals = [...new Set([...x.incoming.approvals, m.name])]
        if (approvals.length < x.members.length) return { ...x, incoming: { ...x.incoming, approvals } }
        const op = opponentById(x.incoming.opponentId)!
        return {
          ...x,
          incoming: undefined,
          match: { opponentId: op.id, status: 'accepted', messages: [sys(`3명 모두 수락! '${op.name}' 팀과 매칭됐어요. 6명 단체 채팅방이 열렸어요.`)] },
        }
      })
    }, 1200 * (k + 1))
  })
}

/** 받은 신청 거절 (팀원 한 명이라도 거절하면 거절) */
export function declineIncoming(teamId: string) {
  updateTeam(teamId, (t) => ({ ...t, incoming: undefined }))
}

export function cancelMatch(teamId: string) {
  updateTeam(teamId, (t) => ({ ...t, match: undefined }))
}

/** 과팅을 마치고 기록에 남김. 과팅마다 팀을 새로 짜므로 팀도 함께 정리 */
/** 시연용: 약속 날짜가 2주 전에 지난 과팅 하나 만들기 (이전 기록 보기 시험용) */
export function addDemoPast() {
  const u = state.user!
  const op = DEMO_OPPONENTS.find((o) => !o.demoDecline && !teams().some((t) => t.match?.opponentId === o.id)) ?? DEMO_OPPONENTS[1]
  const d = new Date()
  d.setDate(d.getDate() - 14)
  const at = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  const id = uid()
  const msg = (author: string, side: ChatMessage['side'], text: string, ago: number): ChatMessage => ({ id: uid(), author, side, text, at: d.getTime() - ago })
  const team: Team = {
    id,
    name: '지난번 동기들',
    intro: '',
    code: inviteCode(),
    school: u.school,
    gender: u.gender,
    leaderName: u.name,
    members: [me(), ...DEMO_FRIENDS.slice(3, 5).map((n) => ({ id: uid(), name: n, dept: u.dept, admissionYear: u.admissionYear }))],
    color: nextColor(),
    public: true,
    match: {
      opponentId: op.id,
      status: 'accepted',
      plan: { candidates: [at], voters: [[]], confirmedAt: at },
      messages: [
        sys(`'${op.name}' 팀과 매칭됐어요! 6명 단체 채팅방이 열렸어요.`),
        msg(op.members[0].name, 'them', '그날 즐거웠어요! 다음에 또 봐요 😊', -3600e3 * 30),
        msg(u.name, 'me', '저희도요! 사진 공유해 주세요', -3600e3 * 31),
      ],
    },
  }
  set({ ...state, teams: [...teams(), team] })
}

export function finishMatch(teamId: string) {
  const t = teamById(teamId)
  const m = t?.match
  if (!t || !m) return
  const op = opponentById(m.opponentId)
  const past = {
    opponentName: op?.name ?? '상대 팀',
    opponentSchool: op?.school ?? '',
    teamName: t.name,
    at: m.plan?.confirmedAt,
    place: m.plan?.confirmedPlace,
    endedAt: Date.now(),
  }
  set({ ...state, teams: teams().filter((x) => x.id !== teamId), history: [past, ...(state.history ?? [])] })
}

// ───────────── 약속 투표 ─────────────

/** 약속 투표 열기: 날짜 후보(개수 제한 없음, 같은 날짜는 하나만). 시간·장소는 채팅으로 정함 */
export function proposePlan(teamId: string, dates: string[]) {
  const candidates = [...new Set(dates)].sort()
  const text = `${state.user!.name}님이 약속 날짜 투표를 열었어요`
  updateMatch(teamId, (m) => ({
    ...m,
    plan: { candidates, voters: candidates.map(() => []) },
    messages: [...m.messages, sys(text)],
  }))
}

/** 투표 중에 날짜 후보 더 넣기. 이미 한 투표는 그대로. 같은 날짜가 있으면 false */
export function addCandidate(teamId: string, date: string) {
  const p = teamById(teamId)?.match?.plan
  if (!p || p.candidates.includes(date)) return false
  updateMatch(teamId, (m) => ({
    ...m,
    plan: { ...m.plan!, candidates: [...m.plan!.candidates, date], voters: [...m.plan!.voters!, []] },
    messages: [...m.messages, sys(`${state.user!.name}님이 날짜 후보 ${fmtDate(date)}를 추가했어요`)],
  }))
  return true
}

/** 확정 뒤 다시 투표. 새 날짜가 정해질 때까지 기존 약속은 그대로 */
export function reopenVote(teamId: string) {
  updateMatch(teamId, (m) => ({
    ...m,
    plan: { ...m.plan!, revote: true, myVote: undefined, voters: m.plan!.candidates.map(() => []) },
    messages: [...m.messages, sys(`${state.user!.name}님이 약속 날짜 재투표를 열었어요. 새 날짜가 정해질 때까지 ${fmtDate(m.plan!.confirmedAt!)} 약속은 그대로예요.`)],
  }))
}

export function cancelRevote(teamId: string) {
  updateMatch(teamId, (m) => ({ ...m, plan: { ...m.plan!, revote: false, myVote: undefined } }))
}

/** 내가 후보 하나에 투표. 시연 모드: 나머지 5명이 잠시 뒤 자동으로 투표하고, 가장 많은 표를 받은 날짜로 확정 */
export function vote(teamId: string, index: number) {
  const t = teamById(teamId)!
  const p = t.match!.plan!
  if (p.confirmedAt && !p.revote) return
  const meName = state.user!.name
  const firstVote = p.myVote === undefined
  updateMatch(teamId, (m) => ({
    ...m,
    plan: {
      ...m.plan!,
      myVote: index,
      voters: m.plan!.voters!.map((v, i) => (i === index ? [...v.filter((n) => n !== meName), meName] : v.filter((n) => n !== meName))),
    },
  }))
  if (!firstVote) return

  const op = opponentById(t.match!.opponentId)!
  const others = [...t.members.filter((x) => !x.isMe).map((x) => x.name), ...op.members.map((x) => x.name)]
  setTimeout(() => {
    updateMatch(teamId, (m) => {
      const plan = m.plan
      if (!plan || (plan.confirmedAt && !plan.revote)) return m
      const v = plan.voters!.map((x) => x.filter((n) => !others.includes(n)))
      // 시연: 대부분 내가 고른 날짜에, 한 명은 다른 후보에 투표
      others.forEach((name, k) => {
        const pick = k === others.length - 1 && v.length > 1 ? (plan.myVote! + 1) % v.length : plan.myVote!
        v[pick].push(name)
      })
      let best = 0
      v.forEach((x, i) => { if (x.length > v[best].length) best = i })
      const at = plan.candidates[best]
      const again = plan.revote
      return {
        ...m,
        plan: { ...plan, voters: v, confirmedAt: at, revote: false },
        messages: [...m.messages, sys(`${again ? '재투표 완료! 약속 날짜가 바뀌었어요' : '6명 투표 완료! 약속 날짜 확정'}: ${fmtDate(at)} · 시간·장소는 채팅으로 정해요`)],
      }
    })
  }, 1800)
}

/** 팀원들의 학교·학과를 겹치지 않게 모음. 한 팀에 2~3개 학교가 섞일 수 있음 */
export function affiliations(members: Member[], fallbackSchool: string): string[] {
  const short = (s: string) => s.replace('대학교', '대')
  return [...new Set(members.map((m) => `${short(m.school ?? fallbackSchool)} ${m.dept}`))]
}

/** 날짜만 표시 (약속은 날짜까지만 정하고 시간·장소는 채팅으로) */
export function fmtDate(d: string) {
  const x = parseDay(d)
  const w = '일월화수목금토'[x.getDay()]
  return `${x.getMonth() + 1}/${x.getDate()}(${w})`
}

// ───────────── 채팅 ─────────────

let replyIdx = 0
/** 채팅방 6명 이름 (우리 팀 3명 + 상대 팀 3명) */
export function roomMembers(teamId: string): string[] {
  const t = teamById(teamId)!
  const op = opponentById(t.match!.opponentId)!
  return [...t.members.map((m) => m.name), ...op.members.map((m) => m.name)]
}

function markRead(teamId: string, msgId: string, names: string[]) {
  updateMatch(teamId, (m) => ({
    ...m,
    messages: m.messages.map((x) => (x.id === msgId ? { ...x, readBy: [...new Set([...(x.readBy ?? []), ...names])] } : x)),
  }))
}

/** 답장·공감 미리보기에 쓸 짧은 글 */
export function preview(m: ChatMessage): string {
  if (m.deleted) return '삭제된 메시지'
  if (m.photo) return '사진'
  return m.text.length > 40 ? m.text.slice(0, 40) + '…' : m.text
}

/** 글 속 @이름 중 이 방에 있는 사람 이름 */
export function mentionsIn(text: string, names: string[]): string[] {
  return names.filter((n) => text.includes('@' + n))
}

// 시연용 상대 팀 사진 (실제 사진 대신 그림)
const DEMO_PHOTO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360"><rect width="480" height="360" rx="0" fill="#f6dccb"/><rect x="40" y="200" width="400" height="120" rx="24" fill="#c98b62"/><circle cx="150" cy="170" r="56" fill="#fff8f0"/><circle cx="150" cy="170" r="40" fill="#8a5a3c"/><rect x="250" y="110" width="110" height="110" rx="18" fill="#fff8f0"/><text x="240" y="70" font-family="sans-serif" font-size="30" text-anchor="middle" fill="#7a4a30">여기 카페 어때요? ☕</text></svg>`,
  )

type SendOpts = { replyTo?: ChatMessage; photo?: string }

export function sendMessage(teamId: string, text: string, opts: SendOpts = {}) {
  const meName = state.user!.name
  const mine: ChatMessage = {
    id: uid(),
    author: meName,
    side: 'me',
    text,
    at: Date.now(),
    readBy: [meName],
    ...(opts.photo && { photo: opts.photo }),
    ...(opts.replyTo && { replyTo: { id: opts.replyTo.id, author: opts.replyTo.author, text: preview(opts.replyTo) } }),
  }
  updateMatch(teamId, (m) => ({ ...m, messages: [...m.messages, mine] }))
  // 시연 모드: 다른 사람들이 차례로 읽음 (한 명은 안 읽은 채로 남겨 "안 읽음"도 보이게)
  const others = roomMembers(teamId).filter((n) => n !== meName)
  setTimeout(() => markRead(teamId, mine.id, others.slice(0, 2)), 500)
  setTimeout(() => markRead(teamId, mine.id, others.slice(0, 4)), 1500)
  // 시연 모드: 상대 팀원이 자동으로 답장. 내가 부른(@) 사람이나 답장한 상대가 있으면 그 사람이 답함
  const op = opponentById(teamById(teamId)!.match!.opponentId)!
  const opNames = op.members.map((x) => x.name)
  const called =
    mentionsIn(text, opNames)[0] ?? (opts.replyTo && opNames.includes(opts.replyTo.author) ? opts.replyTo.author : undefined)
  const author = called ?? opNames[replyIdx % opNames.length]
  const idx = replyIdx++
  setTimeout(() => {
    const photo = idx % 4 === 2 && !called // 가끔 사진도 보냄 (신고·가리기 시험용)
    const reply: ChatMessage = {
      id: uid(),
      author,
      side: 'them',
      text: called ? `@${meName} 네 좋아요! 저도 그렇게 생각했어요 😊` : photo ? '' : DEMO_REPLIES[idx % DEMO_REPLIES.length],
      at: Date.now(),
      readBy: [author, meName, ...others.filter((n) => n !== author).slice(0, 2)],
      ...(photo && { photo: DEMO_PHOTO }),
      ...(called && { replyTo: { id: mine.id, author: meName, text: preview(mine) } }),
    }
    updateMatch(teamId, (m) => ({ ...m, messages: [...m.messages, reply] }))
  }, 1200)
  // 시연 모드: 상대가 내 메시지에 공감 누름
  setTimeout(() => react(teamId, mine.id, idx % 2 ? '👍' : '❤️', author, true), 2000)
}

/** 공감 누르기/취소 (같은 이모지를 다시 누르면 취소) */
export function react(teamId: string, msgId: string, emoji: string, who = state.user!.name, onlyAdd = false) {
  updateMatch(teamId, (m) => ({
    ...m,
    messages: m.messages.map((x) => {
      if (x.id !== msgId || x.deleted) return x
      const r = { ...(x.reactions ?? {}) }
      const list = r[emoji] ?? []
      if (list.includes(who)) {
        if (onlyAdd) return x
        r[emoji] = list.filter((n) => n !== who)
        if (!r[emoji].length) delete r[emoji]
      } else r[emoji] = [...list, who]
      return { ...x, reactions: r }
    }),
  }))
}

/** 내 메시지를 모두에게서 삭제 (자리에는 "삭제된 메시지"가 남음) */
export function deleteMessage(teamId: string, msgId: string) {
  updateMatch(teamId, (m) => ({
    ...m,
    messages: m.messages.map((x) => {
      if (x.id === msgId && x.side === 'me') return { ...x, deleted: true, text: '', photo: undefined, reactions: undefined, replyTo: undefined }
      // 이 메시지에 답장한 글의 인용도 "삭제된 메시지"로
      if (x.replyTo?.id === msgId) return { ...x, replyTo: { ...x.replyTo, text: '삭제된 메시지' } }
      return x
    }),
  }))
}

/** 부적절한 사진 신고: 내 화면에서 바로 가리고 신고 기록을 남김 */
export function reportPhoto(teamId: string, msgId: string) {
  const t = teamById(teamId)!
  const opponentId = t.match!.opponentId
  set({ ...state, reports: [...state.reports, { opponentId, reason: '부적절한 사진 (메시지 ' + msgId + ')', at: Date.now() }] })
  updateMatch(teamId, (m) => ({ ...m, messages: m.messages.map((x) => (x.id === msgId ? { ...x, hidden: true } : x)) }))
}

/** 글 메시지 신고: 신고 기록을 남기고 그 말풍선에 '신고함' 표시 */
export function reportMessage(teamId: string, msgId: string, reason: string) {
  const t = teamById(teamId)!
  set({ ...state, reports: [...state.reports, { opponentId: t.match!.opponentId, reason: `메시지 신고: ${reason} (메시지 ${msgId})`, at: Date.now() }] })
  updateMatch(teamId, (m) => ({ ...m, messages: m.messages.map((x) => (x.id === msgId ? { ...x, reported: true } : x)) }))
}

/** 가린 사진을 내가 원할 때만 다시 보기 */
export function unhidePhoto(teamId: string, msgId: string) {
  updateMatch(teamId, (m) => ({ ...m, messages: m.messages.map((x) => (x.id === msgId ? { ...x, hidden: false } : x)) }))
}

// ───────────── 개인 캘린더 (직접 적는 일정, 다른 앱과 연동 없음) ─────────────

export function addEvent(e: Omit<CalEvent, 'id'>) {
  set({ ...state, events: [...(state.events ?? []), { ...e, id: uid() }] })
}

export function removeEvent(id: string) {
  set({ ...state, events: (state.events ?? []).filter((e) => e.id !== id) })
}

// ───────────── 신고·차단 ─────────────

export function reportAndBlock(opponentId: string, reason: string) {
  set({
    ...state,
    blocked: [...state.blocked, opponentId],
    reports: [...state.reports, { opponentId, reason, at: Date.now() }],
    teams: teams().map((t) => (t.match?.opponentId === opponentId ? { ...t, match: undefined } : t)),
  })
}

// ───────────── 초기화 ─────────────

export function resetAll() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* 무시 */
  }
  set({ blocked: [], reports: [] })
}
