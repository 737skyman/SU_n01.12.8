export type Gender = 'M' | 'F'

export interface User {
  id: string
  realName: string // 실명 (인증용, 상대에게는 안 보임)
  name: string // 닉네임
  school: string
  dept: string
  admissionYear: number // 학번(입학년도)
  birthYear: number
  gender: Gender
  email: string
  verified: boolean
}

export interface Member {
  id: string
  name: string
  dept: string
  admissionYear: number
  isMe?: boolean
}

export interface Team {
  id: string
  name: string
  code: string // 초대 코드
  school: string
  gender: Gender
  intro: string
  leaderName: string
  members: Member[]
}

export interface OpponentTeam {
  id: string
  name: string
  school: string
  dept: string
  gender: Gender
  avgAge: number
  intro: string
  tags: string[]
  members: Member[]
}

export interface ChatMessage {
  id: string
  author: string // 표시 이름
  side: 'me' | 'us' | 'them' | 'system'
  text: string
  at: number
}

export interface Plan {
  candidates: string[] // 날짜·시간 후보 (ISO 문자열)
  place: string
  confirmedAt?: string
  confirmedPlace?: string
}

export interface Match {
  opponentId: string
  status: 'requested' | 'accepted'
  plan?: Plan
  messages: ChatMessage[]
}

export interface PastMeeting {
  opponentName: string
  opponentSchool: string
  at?: string
  place?: string
  endedAt: number
}

export interface PendingVerify {
  email: string
  code: string
  draft: Omit<User, 'id' | 'verified'>
}

export interface AppState {
  user?: User
  pendingVerify?: PendingVerify
  team?: Team
  match?: Match
  blocked: string[] // 차단한 상대 팀 id
  reports: { opponentId: string; reason: string; at: number }[]
  history?: PastMeeting[] // 지난 과팅 기록
}
