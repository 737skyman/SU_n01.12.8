/**
 * 이용약관·개인정보 처리방침 (시연용 초안).
 * ⚠️ 실제 출시 전에는 반드시 전문가(변호사 등) 확인을 받고 고쳐야 함.
 */
export const VISIBLE_INFO = '이름(매칭 전 온라인에서는 "전O환"처럼 가려서, 매칭되거나 초대로 들어간 채팅방에서는 실명), 학교, 학과, 학번, 성별, 팀 평균 나이 (+ 직접 올린 경우 프로필 사진·한 줄 소개)'
export const HIDDEN_INFO = '학교 이메일, 출생연도'
export const CONTACT = '문의처: (출시 전에 정할 예정)'

export function DraftBadge() {
  return <span className="draft-badge">시연용 초안 · 출시 전 전문가 확인 필요</span>
}

export function PrivacyText() {
  return (
    <div className="policy">
      <DraftBadge />
      <h3>필수로 모으는 정보</h3>
      <p>실명(이름), 학교, 학과, 입학년도, 출생연도, 성별, 학교 이메일</p>
      <h3>쓰는 곳</h3>
      <p>재학생·나이·본인 확인, 팀 만들기와 매칭, 채팅방에서 서로 알아보기, 신고 처리 등 안전 관리</p>
      <h3>선택으로 모으는 정보</h3>
      <p>프로필 사진, 한 줄 소개, 채팅에서 보낸 사진. 안 해도 앱을 모두 쓸 수 있어요.</p>
      <h3>상대에게 보이는 정보</h3>
      <p>{VISIBLE_INFO}</p>
      <h3>상대에게 보이지 않는 정보</h3>
      <p>{HIDDEN_INFO}</p>
      <h3>보관 기간</h3>
      <p>과팅·학팅 채팅과 기록은 약속 날짜로부터 6개월 뒤 자동으로 지워요. 회원 탈퇴하면 바로 지워요. 신고 기록은 분쟁 대응을 위해 일정 기간 보관할 수 있어요(기간은 출시 전 확정).</p>
      <h3>내 권리</h3>
      <p>프로필 화면에서 언제든 정보를 고치거나, 선택 동의를 철회하거나, 탈퇴할 수 있어요.</p>
      <p className="muted">{CONTACT}</p>
    </div>
  )
}

export function TermsText() {
  return (
    <div className="policy">
      <DraftBadge />
      <h3>가입 대상</h3>
      <p>학교 이메일로 인증한 19세 이상(연 나이) 대학생만 쓸 수 있어요.</p>
      <h3>지켜 주세요</h3>
      <p>다른 사람인 척하기, 불쾌한 말, 다른 사람이 나온 사진을 동의 없이 올리기, 약속 노쇼는 금지예요. 신고되면 이용이 제한될 수 있어요.</p>
      <h3>채팅방</h3>
      <p>단체 채팅방의 대화는 그 방 사람들에게 보여요. 나중에 들어온 팀원도 지난 대화를 볼 수 있어요.</p>
      <h3>서비스 변경</h3>
      <p>시제품이라 기능과 내용이 바뀔 수 있어요.</p>
      <p className="muted">{CONTACT}</p>
    </div>
  )
}
