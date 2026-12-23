/**
 * 앱 데이터 저장소 (시연 모드).
 *
 * 지금은 모든 데이터를 "이 브라우저 안(localStorage)"에만 저장합니다.
 * 서버가 없어서 비용이 0원이고 개인정보가 밖으로 나가지 않습니다.
 * 나중에 Supabase(무료 서버)를 붙일 때는 이 파일의 함수들만
 * 서버 호출로 바꾸면 화면 코드는 그대로 쓸 수 있게 나눠 두었습니다.
 */
import { useSyncExternalStore } from 'react'
import { DEMO_FRIENDS, DEMO_OPPONENTS, DEMO_REPLIES } from './data'
import type { AppState, CalEvent, ChatMessage, Match, Member, PendingVerify, Team, User } from './types'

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
  return s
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

/** 프로필 수정. 학교·이메일·출생연도·성별은 인증과 묶여 있어 여기서 바꾸지 않음 */
export function updateProfile(patch: Partial<Pick<User, 'name' | 'realName' | 'dept' | 'admissionYear' | 'photo' | 'bio'>>) {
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
export function createTeam(name: string, intro: string) {
  const u = state.user!
  const team: Team = {
    id: uid(),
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

/** 초대 링크로 들어왔을 때: 그 팀을 내 팀 목록에 추가 (시연 모드에서는 이 기기 안에서만 반영) */
export function joinTeam(code: string, teamName: string, leaderName: string) {
  const exist = teams().find((t) => t.code === code)
  if (exist) return exist.id
  const u = state.user!
  const leader: Member = { id: 'leader-' + code, name: leaderName, dept: u.dept, admissionYear: u.admissionYear }
  const team: Team = {
    id: uid(),
    name: teamName,
    intro: '',
    code,
    school: u.school,
    gender: u.gender,
    leaderName,
    members: [leader, me()],
    color: nextColor(),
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
  if (teamFull(teamById(teamId)) && !teamById(teamId)!.match) demoIncoming(teamId)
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
    return { ...t, members, incoming, match }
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
  const q = new URLSearchParams({ t: t.name, l: t.leaderName })
  return `${base}#/join/${t.code}?${q.toString()}`
}

/** 팀 상태를 한 줄로 */
export function teamStatus(t: Team): string {
  if (!teamFull(t) && t.match?.status === 'accepted') return `팀원 교체 중 ${t.members.length}/${TEAM_SIZE}`
  if (!teamFull(t)) return `팀원 모으는 중 ${t.members.length}/${TEAM_SIZE}`
  if (t.incoming && !t.match) return '📩 받은 신청이 있어요'
  if (!t.match) return '상대 팀 찾기 전'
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
  return DEMO_OPPONENTS.find((o) => o.id === id)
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

/** 약속 투표 열기: 날짜·시간 후보(최대 3개)를 올림. 장소는 채팅으로 자유롭게 정함 */
export function proposePlan(teamId: string, candidates: string[]) {
  const text = `${state.user!.name}님이 약속 날짜 투표를 열었어요`
  updateMatch(teamId, (m) => ({
    ...m,
    plan: { candidates, voters: candidates.map(() => []) },
    messages: [...m.messages, sys(text)],
  }))
}

/** 내가 후보 하나에 투표. 시연 모드: 나머지 5명이 잠시 뒤 자동으로 투표하고, 가장 많은 표를 받은 시간으로 확정 */
export function vote(teamId: string, index: number) {
  const t = teamById(teamId)!
  const p = t.match!.plan!
  if (p.confirmedAt) return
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
      if (!plan || plan.confirmedAt) return m
      const v = plan.voters!.map((x) => [...x])
      // 시연: 대부분 내가 고른 시간에, 한 명은 다른 후보에 투표
      others.forEach((name, k) => {
        const pick = k === others.length - 1 && v.length > 1 ? (plan.myVote! + 1) % v.length : plan.myVote!
        v[pick].push(name)
      })
      let best = 0
      v.forEach((x, i) => { if (x.length > v[best].length) best = i })
      const at = plan.candidates[best]
      return {
        ...m,
        plan: { ...plan, voters: v, confirmedAt: at, confirmedPlace: plan.place },
        messages: [...m.messages, sys(`6명 투표 완료! 약속 날짜 확정: ${fmtDate(at)}`)],
      }
    })
  }, 1800)
}

/** 팀원들의 학교·학과를 겹치지 않게 모음. 한 팀에 2~3개 학교가 섞일 수 있음 */
export function affiliations(members: Member[], fallbackSchool: string): string[] {
  const short = (s: string) => s.replace('대학교', '대')
  return [...new Set(members.map((m) => `${short(m.school ?? fallbackSchool)} ${m.dept}`))]
}

export function fmtDate(iso: string) {
  const d = new Date(iso)
  const w = '일월화수목금토'[d.getDay()]
  return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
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
