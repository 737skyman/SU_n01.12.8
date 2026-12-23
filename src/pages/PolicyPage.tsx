import { Link, useParams } from 'react-router-dom'
import { PrivacyText, TermsText } from '../components/PolicyText'

export default function PolicyPage() {
  const { kind } = useParams()
  return (
    <div className="page">
      <Link to="/profile" className="link">‹ 프로필로</Link>
      <h2>{kind === 'terms' ? '이용약관' : '개인정보 처리방침'}</h2>
      {kind === 'terms' ? <TermsText /> : <PrivacyText />}
    </div>
  )
}
