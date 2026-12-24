import type { OpponentTeam } from './types'

/** 시연용 가짜 상대 팀. 실제 서비스에서는 서버(DB)에서 불러옵니다. */
export const DEMO_OPPONENTS: OpponentTeam[] = [
  {
    id: 'op1',
    name: '경영 삼총사',
    school: '연세대학교',
    dept: '경영학과',
    gender: 'F',
    avgAge: 22,
    intro: '맛집 탐방 좋아하는 23학번 동기들이에요. 편하게 밥 먹고 수다 떨어요!',
    tags: ['맛집', '보드게임', 'E 성향'],
    members: [
      { id: 'o11', name: '김지민', dept: '경영학과', admissionYear: 2023 },
      { id: 'o12', name: '이서연', dept: '경영학과', admissionYear: 2023 },
      { id: 'o13', name: '박하은', school: '이화여자대학교', dept: '경제학과', admissionYear: 2023 },
    ],
  },
  {
    id: 'op2',
    name: '동네 친구들',
    school: '한양대학교',
    dept: '컴퓨터소프트웨어학부',
    gender: 'M',
    avgAge: 23,
    intro: '과제 끝나고 시험 끝난 기념으로! 방탈출 같이 가실 팀 구해요.',
    tags: ['방탈출', '게임', '조용한 편'],
    members: [
      { id: 'o21', name: '최도윤', dept: '컴퓨터소프트웨어학부', admissionYear: 2022 },
      { id: 'o22', name: '정시우', school: '건국대학교', dept: '전자공학과', admissionYear: 2022 },
      { id: 'o23', name: '강준호', school: '서울시립대학교', dept: '경영학과', admissionYear: 2023 },
    ],
  },
  {
    id: 'op3',
    name: '디자인 3인방',
    school: '경희대학교',
    dept: '시각디자인학과',
    gender: 'F',
    avgAge: 21,
    intro: '전시회·카페 투어 좋아해요. 분위기 좋은 곳에서 가볍게 만나요 :)',
    tags: ['카페', '전시', '사진'],
    members: [
      { id: 'o31', name: '조유나', dept: '시각디자인학과', admissionYear: 2024 },
      { id: 'o32', name: '윤채원', dept: '시각디자인학과', admissionYear: 2024 },
      { id: 'o33', name: '장수아', dept: '시각디자인학과', admissionYear: 2024 },
    ],
  },
  {
    id: 'op4',
    name: '체대 에너자이저',
    school: '고려대학교',
    dept: '체육교육과',
    gender: 'M',
    avgAge: 22,
    intro: '볼링 내기 한 판 어떠세요? 지는 팀이 음료 쏘기!',
    tags: ['볼링', '운동', '활발'],
    demoDecline: true, // 시연: 이 팀은 신청을 거절해서 거절 흐름을 볼 수 있음
    members: [
      { id: 'o41', name: '임민준', dept: '체육교육과', admissionYear: 2023 },
      { id: 'o42', name: '한현우', dept: '체육교육과', admissionYear: 2023 },
      { id: 'o43', name: '오지호', dept: '체육교육과', admissionYear: 2024 },
    ],
  },
  {
    id: 'op5',
    name: '영문과 북클럽',
    school: '서울대학교',
    dept: '영어영문학과',
    gender: 'F',
    avgAge: 23,
    intro: '책 얘기, 여행 얘기 좋아하는 팀이에요. 저녁에 이자카야 어떠세요?',
    tags: ['여행', '책', '술 조금'],
    members: [
      { id: 'o51', name: '서예린', dept: '영어영문학과', admissionYear: 2022 },
      { id: 'o52', name: '신다인', dept: '영어영문학과', admissionYear: 2022 },
      { id: 'o53', name: '권소율', dept: '영어영문학과', admissionYear: 2023 },
    ],
  },
]

/** 시연용: 팀원 초대 대신 눌러서 합류시키는 가짜 친구 */
export const DEMO_FRIENDS = ['송민지', '배태현', '백수빈', '남궁건우', '홍나연', '유재윤']

/** 시연용: 링크로 초대받아 들어오는 상대 팀 사람들 */
export const DEMO_GUESTS = [
  { name: '장수아', dept: '국어국문학과' },
  { name: '최도윤', dept: '국어국문학과' },
  { name: '서예린', dept: '심리학과' },
  { name: '오지호', dept: '국어국문학과' },
  { name: '조유나', dept: '사회학과' },
  { name: '정시우', dept: '심리학과' },
]

/** 시연용: 상대 팀이 채팅에 보내는 자동 답장 */
export const DEMO_REPLIES = [
  '안녕하세요! 반가워요 😊',
  '저희 다 시간 괜찮아요!',
  '그 장소 좋네요, 가본 적 있어요?',
  '혹시 못 먹는 음식 있으세요?',
  '그럼 그날 봬요!',
]

/**
 * 설문 링크. 구글 폼 등을 만들면 여기에 주소를 넣으면
 * 첫 화면과 채팅 화면에 "의견 남기기" 버튼이 나타납니다.
 */
export const FEEDBACK_URL = ''
