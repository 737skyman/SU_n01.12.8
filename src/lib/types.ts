export type Gender = 'M' | 'F'

export interface User {
  id: string
  realName: string // 실명 (name과 같음, 예전 데이터 호환용)
  name: string // 실명. 매칭 전 온라인에서는 maskName으로 가려서 보여 줌
  school: string
  dept: string
  admissionYear: number // 학번(입학년도)
  birthYear: number
  gender: Gender
  email: string
  verified: boolean
  photo?: string // 프로필 사진 (작게 줄인 이미지 데이터)
  bio?: string // 한 줄 소개
  consents?: Consents // 가입할 때 받은 동의 (언제 동의했는지 시각)
  chatPhotoNotice?: boolean // 채팅 사진 안내를 봤는지
}

/** 동의 기록. 필수 3개 + 선택(프로필 사진). 값은 동의한 시각, 철회하면 비움 */
export interface Consents {
  age: number
  terms: number
  privacy: number
  photo?: number
}

export interface Member {
  id: string
  name: string
  school?: string // 비어 있으면 팀 대표 학교와 같음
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
  match?: Match // 이 팀의 과팅 (팀 하나당 과팅 하나)
  color?: string // 채팅방·카드 구분용 색
  incoming?: IncomingRequest // 다른 팀이 우리 팀에 보낸 과팅 신청
  declinedBy?: string[] // 우리 신청을 거절한 상대 팀 (다시 안 보이게)
  kind?: 'three' | 'six' // 방 종류: 3명 방(우리 팀 먼저) / 6명 방(상대 팀이 이미 정해짐). 비어 있으면 3명 방
  public?: boolean // 3명 방에서 '상대 팀 찾기'를 골라 다른 팀에게 공개됨
  guest?: OpponentTeam // 링크로 초대한 상대 팀 (6명 방의 상대 팀, 3명 방의 '상대 팀 초대하기')
  guestCode?: string // 상대 팀 초대 코드 (3명 방)
  publicApprovals?: string[] // '상대 팀 찾기'(공개)에 동의한 우리 팀원. 3명 모두 동의해야 공개
}

/** 받은 신청: 우리 팀 3명이 모두 수락해야 매칭됨 */
export interface IncomingRequest {
  opponentId: string
  approvals: string[] // 수락한 우리 팀원 이름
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
  demoDecline?: boolean // 시연용: 신청하면 거절하는 팀
  invited?: boolean // 링크로 초대해서 들어온 팀 (공개 목록에 없음)
}

export interface ChatMessage {
  id: string
  author: string // 표시 이름
  side: 'me' | 'us' | 'them' | 'system'
  text: string
  at: number
  readBy?: string[] // 읽은 사람 이름 (보낸 사람 포함)
  reactions?: Record<string, string[]> // 공감: 이모지 → 누른 사람 이름
  replyTo?: { id: string; author: string; text: string } // 답장한 원래 메시지 (미리보기용 복사본)
  photo?: string // 사진 메시지 (작게 줄인 이미지 데이터)
  deleted?: boolean // 보낸 사람이 모두에게서 삭제함
  hidden?: boolean // 내가 신고해서 가린 사진
  reported?: boolean // 내가 신고한 메시지
}

export interface Plan {
  candidates: string[] // 날짜·시간 후보 (ISO 문자열)
  voters?: string[][] // 후보별 투표한 사람 이름
  myVote?: number
  place?: string // (예전 데이터용) 장소는 이제 투표에서 정하지 않음
  confirmedAt?: string
  confirmedPlace?: string
  revote?: boolean // 확정 뒤 다시 투표 중 (새 날짜가 정해질 때까지 confirmedAt 유지)
}

export interface Match {
  opponentId: string
  status: 'requested' | 'accepted' | 'rejected'
  plan?: Plan
  messages: ChatMessage[]
}

export interface PastMeeting {
  teamName?: string
  opponentName: string
  opponentSchool: string
  at?: string
  place?: string
  endedAt: number
}

export interface CalEvent {
  id: string
  date: string // YYYY-MM-DD (로컬 날짜)
  time?: string // HH:MM
  title: string
}

export interface PendingVerify {
  email: string
  code: string
  draft: Omit<User, 'id' | 'verified'>
}

export interface AppState {
  user?: User
  pendingVerify?: PendingVerify
  teams?: Team[] // 내가 속한 팀들 = 진행 중인 과팅들
  blocked: string[] // 차단한 상대 팀 id
  reports: { opponentId: string; reason: string; at: number }[]
  history?: PastMeeting[] // 지난 과팅 기록
  events?: CalEvent[] // 개인 캘린더 (직접 적는 일정)
}
