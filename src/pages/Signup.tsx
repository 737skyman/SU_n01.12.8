import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { SCHOOLS } from '../lib/data'
import { emailMatchesSchool, isAdult, schoolDomain, startVerify } from '../lib/store'
import type { Gender } from '../lib/types'

const thisYear = new Date().getFullYear()

export default function Signup() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [name, setName] = useState('')
  const [school, setSchool] = useState(SCHOOLS[0].name)
  const [dept, setDept] = useState('')
  const [admissionYear, setAdmissionYear] = useState(thisYear - 2)
  const [birthYear, setBirthYear] = useState(thisYear - 21)
  const [gender, setGender] = useState<Gender>('M')
  const [emailId, setEmailId] = useState('')
  const [customDomain, setCustomDomain] = useState('')
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState('')

  const domain = schoolDomain(school)
  const isOther = domain === 'ac.kr'
  const email = `${emailId.trim()}@${isOther ? customDomain.trim() : domain}`

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !dept.trim() || !emailId.trim()) return setError('빈칸을 모두 채워 주세요.')
    if (!isAdult(birthYear)) return setError('만 19세 이상 대학생만 가입할 수 있어요.')
    if (!emailMatchesSchool(email, domain)) return setError('학교 이메일 주소가 맞는지 확인해 주세요.')
    if (!agree) return setError('이용 약관과 개인정보 안내에 동의해 주세요.')
    startVerify({ name: name.trim(), school, schoolDomain: domain, dept: dept.trim(), admissionYear, birthYear, gender, email })
    const next = params.get('next')
    nav('/verify' + (next ? `?next=${encodeURIComponent(next)}` : ''))
  }

  return (
    <form className="page" onSubmit={submit}>
      <h2>대학생 인증</h2>
      <p className="muted small">학교 이메일로 재학생임을 확인해요.</p>

      <label>닉네임<input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 주환" maxLength={10} /></label>
      <label>학교
        <select value={school} onChange={(e) => setSchool(e.target.value)}>
          {SCHOOLS.map((s) => <option key={s.name}>{s.name}</option>)}
        </select>
      </label>
      <label>학과<input value={dept} onChange={(e) => setDept(e.target.value)} placeholder="예: 경영학과" /></label>
      <div className="row">
        <label>입학년도
          <select value={admissionYear} onChange={(e) => setAdmissionYear(+e.target.value)}>
            {Array.from({ length: 10 }, (_, i) => thisYear - i).map((y) => <option key={y} value={y}>{String(y).slice(2)}학번</option>)}
          </select>
        </label>
        <label>출생연도
          <select value={birthYear} onChange={(e) => setBirthYear(+e.target.value)}>
            {Array.from({ length: 20 }, (_, i) => thisYear - 16 - i).map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
      </div>
      <div className="seg">
        <button type="button" className={gender === 'M' ? 'on' : ''} onClick={() => setGender('M')}>남</button>
        <button type="button" className={gender === 'F' ? 'on' : ''} onClick={() => setGender('F')}>여</button>
      </div>
      <label>학교 이메일
        <div className="email">
          <input value={emailId} onChange={(e) => setEmailId(e.target.value)} placeholder="아이디" autoCapitalize="none" />
          <span>@</span>
          {isOther
            ? <input value={customDomain} onChange={(e) => setCustomDomain(e.target.value)} placeholder="학교도메인.ac.kr" autoCapitalize="none" />
            : <span className="domain">{domain}</span>}
        </div>
      </label>
      <label className="check">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>만 19세 이상이며, 이용 약관과 개인정보 수집·이용에 동의합니다. <em className="muted">(시제품: 약관 미작성)</em></span>
      </label>

      {error && <p className="error">{error}</p>}
      <button className="btn primary big" type="submit">인증 코드 받기</button>
    </form>
  )
}
