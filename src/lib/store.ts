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
import type { AppState, ChatMessage, Member, PendingVerify, Team, User } from './types'

const KEY = 'gwating-demo-v1'
const TEAM_SIZE = 3

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as AppState
  } catch {
    /* 저장된 값이 깨졌으면 새로 시작 */
  }
  return { blocked: [], reports: [] }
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


// ───────────── 팀 ─────────────

function me(): Member {
  const u = state.user!
  return { id: u.id, name: u.name, dept: u.dept, admissionYear: u.admissionYear, isMe: true }
}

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
  }
  set({ ...state, team, match: undefined })
}

/** 초대 링크로 들어왔을 때: 링크에 담긴 팀 정보로 합류 (시연 모드에서는 이 기기 안에서만 반영) */
export function joinTeam(code: string, teamName: string, leaderName: string) {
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
  }
  set({ ...state, team, match: undefined })
}

/** 시연용: 친구 한 명이 초대 링크로 들어온 것처럼 추가 */
export function addDemoFriend() {
  const t = state.team
  if (!t || t.members.length >= TEAM_SIZE) return
  const used = new Set(t.members.map((m) => m.name))
  const name = DEMO_FRIENDS.find((n) => !used.has(n)) ?? '친구'
  const friend: Member = { id: uid(), name, dept: state.user!.dept, admissionYear: state.user!.admissionYear }
  set({ ...state, team: { ...t, members: [...t.members, friend] } })
}

export function leaveTeam() {
  set({ ...state, team: undefined, match: undefined })
}

export const teamFull = (t?: Team) => !!t && t.members.length >= TEAM_SIZE
export { TEAM_SIZE }

export function inviteLink(t: Team) {
  const base = window.location.href.split('#')[0]
  const q = new URLSearchParams({ t: t.name, l: t.leaderName })
  return `${base}#/join/${t.code}?${q.toString()}`
}

// ───────────── 매칭 ─────────────

export function opponents() {
  return DEMO_OPPONENTS.filter((o) => !state.blocked.includes(o.id))
}

export function opponentById(id?: string) {
  return DEMO_OPPONENTS.find((o) => o.id === id)
}

function sys(text: string): ChatMessage {
  return { id: uid(), author: '안내', side: 'system', text, at: Date.now() }
}

export function requestMatch(opponentId: string) {
  set({ ...state, match: { opponentId, status: 'requested', messages: [] } })
  // 시연 모드: 상대 팀이 2초 뒤 자동 수락
  setTimeout(() => {
    const m = state.match
    if (!m || m.opponentId !== opponentId) return
    const op = opponentById(opponentId)!
    set({
      ...state,
      match: {
        ...m,
        status: 'accepted',
        messages: [sys(`'${op.name}' 팀과 매칭됐어요! 6명 단체 채팅방이 열렸어요.`)],
      },
    })
  }, 2000)
}

export function cancelMatch() {
  set({ ...state, match: undefined })
}

/** 과팅을 마치고 기록에 남김. 팀은 그대로 두어 다음 과팅에 다시 쓸 수 있음 */
export function finishMatch() {
  const m = state.match
  if (!m) return
  const op = opponentById(m.opponentId)
  const past = {
    opponentName: op?.name ?? '상대 팀',
    opponentSchool: op?.school ?? '',
    at: m.plan?.confirmedAt,
    place: m.plan?.confirmedPlace,
    endedAt: Date.now(),
  }
  set({ ...state, match: undefined, history: [past, ...(state.history ?? [])] })
}

// ───────────── 약속 잡기 ─────────────

export function proposePlan(candidates: string[], place: string) {
  const m = state.match!
  const text = `약속 후보를 보냈어요: ${candidates.map(fmtDate).join(', ')} / 장소: ${place}`
  set({ ...state, match: { ...m, plan: { candidates, place }, messages: [...m.messages, sys(text)] } })
  // 시연 모드: 상대 팀이 1.5초 뒤 첫 번째 후보를 고름
  setTimeout(() => {
    const cur = state.match
    if (!cur?.plan || cur.plan.confirmedAt) return
    const at = cur.plan.candidates[0]
    set({
      ...state,
      match: {
        ...cur,
        plan: { ...cur.plan, confirmedAt: at, confirmedPlace: cur.plan.place },
        messages: [...cur.messages, sys(`약속 확정! ${fmtDate(at)} · ${cur.plan.place}`)],
      },
    })
  }, 1500)
}

export function fmtDate(iso: string) {
  const d = new Date(iso)
  const w = '일월화수목금토'[d.getDay()]
  return `${d.getMonth() + 1}/${d.getDate()}(${w}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// ───────────── 채팅 ─────────────

let replyIdx = 0
export function sendMessage(text: string) {
  const m = state.match!
  const mine: ChatMessage = { id: uid(), author: state.user!.name, side: 'me', text, at: Date.now() }
  set({ ...state, match: { ...m, messages: [...m.messages, mine] } })
  // 시연 모드: 상대 팀원이 자동으로 답장
  const op = opponentById(m.opponentId)!
  setTimeout(() => {
    const cur = state.match
    if (!cur) return
    const who = op.members[replyIdx % op.members.length].name
    const reply: ChatMessage = {
      id: uid(),
      author: who,
      side: 'them',
      text: DEMO_REPLIES[replyIdx % DEMO_REPLIES.length],
      at: Date.now(),
    }
    replyIdx++
    set({ ...state, match: { ...cur, messages: [...cur.messages, reply] } })
  }, 1200)
}

// ───────────── 신고·차단 ─────────────

export function reportAndBlock(opponentId: string, reason: string) {
  set({
    ...state,
    blocked: [...state.blocked, opponentId],
    reports: [...state.reports, { opponentId, reason, at: Date.now() }],
    match: state.match?.opponentId === opponentId ? undefined : state.match,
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
