import { Link, Navigate } from 'react-router-dom'
import { useApp } from '../lib/store'
import { FEEDBACK_URL } from '../lib/data'

export default function Landing() {
  const { user } = useApp()
  // 이미 인증한 사람은 소개 화면 대신 메인 화면으로
  if (user?.verified) return <Navigate to="/home" replace />
  return (
    <div className="page">
      <section className="hero">
        <h1>
          과팅·학팅 인원 모으기,
          <br />
          <span className="accent">링크 하나로 끝.</span>
        </h1>
        <p className="muted">
          학교 인증을 마친 대학생끼리만. 상대 팀이 정해졌다면 6명을 링크 하나로 불러 바로 단체 채팅방을 열고,
          아직 없다면 3명 팀을 만들어 새로운 팀을 찾아요.
        </p>
        <Link className="btn primary big" to="/signup">
          학교 인증하고 시작하기
        </Link>
      </section>

      <ol className="steps">
        <li><b>학교 메일 인증</b><span>학교 이메일로 받은 코드를 입력하면 끝</span></li>
        <li><b>링크·QR로 방 만들기</b><span>번호 묻고 단톡 초대할 필요 없이 링크만 보내요 (6명 방 / 3명 방)</span></li>
        <li><b>상대 팀 초대 또는 찾기</b><span>아는 팀은 링크로 초대, 새로운 팀은 원할 때만 공개해서 찾기</span></li>
        <li><b>6명 단체 채팅</b><span>공감·답장·사진·검색까지, 약속 당일까지 앱 안에서 대화</span></li>
        <li><b>날짜 투표</b><span>채팅방 위 투표로 날짜를 정해요</span></li>
      </ol>

      <div className="card soft">
        <b>왜 믿을 수 있나요?</b>
        <p className="muted small">
          모든 사용자가 학교 메일 인증을 거친 19세 이상(연 나이) 대학생이에요. 이름은 매칭 전에는 가려서 보이고, 매칭된 채팅방에서만 실명이 보여요. 불편한 팀은 바로 신고·차단할 수 있어요.
        </p>
      </div>

      {FEEDBACK_URL && (
        <a className="btn ghost" href={FEEDBACK_URL} target="_blank" rel="noreferrer">
          써 보고 의견 남기기 (1분)
        </a>
      )}
    </div>
  )
}
