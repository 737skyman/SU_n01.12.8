import { useState } from 'react'
import { PrivacyText, TermsText } from '../components/PolicyText'
import { useNavigate, useSearchParams } from 'react-router-dom'
import SearchSelect, { type Option } from '../components/SearchSelect'
import { ALL_SCHOOLS, CAPITAL_REGIONS, DEPARTMENTS, schoolByName } from '../lib/schools'
import { emailMatchesSchool, isAdult, startVerify } from '../lib/store'
import type { Gender } from '../lib/types'

const thisYear = new Date().getFullYear()

const schoolOpt = (s: { name: string }): Option => ({ value: s.name })
const ALL_SCHOOL_OPTS = ALL_SCHOOLS.map(schoolOpt)
const CAPITAL_OPTS = ALL_SCHOOLS.filter((s) => CAPITAL_REGIONS.includes(s.region)).map(schoolOpt)
const DEPT_OPTS = DEPARTMENTS.map((d) => ({ value: d }))
const POPULAR_DEPTS = DEPT_OPTS.slice(0, 8)

export default function Signup() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [realName, setRealName] = useState('')
  const [name, setName] = useState('')
  const [school, setSchool] = useState('')
  const [dept, setDept] = useState('')
  const [admissionYear, setAdmissionYear] = useState(thisYear - 2)
  const [birthYear, setBirthYear] = useState(thisYear - 21)
  const [gender, setGender] = useState<Gender>('M')
  const [emailId, setEmailId] = useState('')
  const [domainPick, setDomainPick] = useState('')
  const [customDomain, setCustomDomain] = useState('')
  // 동의: 필수 3개(나이·약관·개인정보) + 선택 1개(프로필 사진). 필수와 선택을 따로 체크
  const [ag, setAg] = useState({ age: false, terms: false, privacy: false, photo: false })
  const [open, setOpen] = useState<'terms' | 'privacy'>()
  const allOn = ag.age && ag.terms && ag.privacy && ag.photo
  const [error, setError] = useState('')

  const info = schoolByName(school)
  const domains = info?.domains ?? []
  const domain = domains.length ? (domains.includes(domainPick) ? domainPick : domains[0]) : customDomain.trim()
  const email = `${emailId.trim()}@${domain}`

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!realName.trim() || !name.trim() || !dept.trim() || !emailId.trim()) return setError('빈칸을 모두 채워 주세요.')
    if (!/^[가-힣a-zA-Z\s]{2,20}$/.test(realName.trim())) return setError('이름은 한글이나 영문으로 2~20자 적어 주세요.')
    if (!info) return setError('학교를 목록에서 골라 주세요. 돋보기 칸에 학교 이름을 입력하면 찾을 수 있어요.')
    if (!isAdult(birthYear)) return setError(`19세 이상(연 나이, ${thisYear - 19}년생까지)만 가입할 수 있어요.`)
    if (!emailMatchesSchool(email, domains)) return setError('학교 이메일 주소가 맞는지 확인해 주세요.')
    if (!ag.age || !ag.terms || !ag.privacy) return setError('필수 동의 3개에 체크해 주세요.')
    const now = Date.now()
    const consents = { age: now, terms: now, privacy: now, ...(ag.photo && { photo: now }) }
    startVerify({ realName: realName.trim(), name: name.trim(), school, dept: dept.trim(), admissionYear, birthYear, gender, email, consents })
    const next = params.get('next')
    nav('/verify' + (next ? `?next=${encodeURIComponent(next)}` : ''))
  }

  return (
    <form className="page" onSubmit={submit}>
      <h2>대학생 인증</h2>
      <p className="muted small">학교 이메일로 재학생임을 확인해요.</p>

      <div className="row">
        <label>이름 (실명)<input value={realName} onChange={(e) => setRealName(e.target.value)} placeholder="예: 김하늘" maxLength={20} autoComplete="name" /></label>
        <label>닉네임<input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: 하늘" maxLength={10} /></label>
      </div>
      <p className="hint">실명은 본인 확인과 안전 관리(신고 처리)에만 쓰이고 상대에게 보이지 않아요. 상대에게는 닉네임·학교·학과·학번·성별이 보여요.</p>

      <label>학교
        <SearchSelect
          value={school}
          onChange={(v) => { setSchool(v); setDomainPick('') }}
          defaults={CAPITAL_OPTS}
          all={ALL_SCHOOL_OPTS}
          placeholder="학교 이름 검색 (서울·경기·인천은 바로 보여요)"
          emptyText="찾는 학교가 없어요. 이름을 다르게 입력해 보세요."
        />
      </label>
      <label>학과
        <SearchSelect
          value={dept}
          onChange={setDept}
          defaults={POPULAR_DEPTS}
          all={DEPT_OPTS}
          placeholder="학과 검색 (예: 경영)"
          allowFree
          emptyText="목록에 없어도 입력한 이름 그대로 쓸 수 있어요."
        />
      </label>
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
          {!info ? (
            <span className="domain">학교를 먼저 골라 주세요</span>
          ) : domains.length > 1 ? (
            <select value={domain} onChange={(e) => setDomainPick(e.target.value)}>
              {domains.map((d) => <option key={d}>{d}</option>)}
            </select>
          ) : domains.length === 1 ? (
            <span className="domain">{domains[0]}</span>
          ) : (
            <input value={customDomain} onChange={(e) => setCustomDomain(e.target.value)} placeholder="학교도메인.ac.kr" autoCapitalize="none" />
          )}
        </div>
      </label>
      <div className="consents card">
        <button type="button" className={'btn big all-agree' + (allOn ? ' on' : '')} onClick={() => { const v = !allOn; setAg({ age: v, terms: v, privacy: v, photo: v }) }}>
          {allOn ? '✓ 모두 동의했어요' : '모두 동의하기 (선택 포함)'}
        </button>
        <p className="hint center">아래에서 항목별로 고를 수도 있어요. 선택 항목은 빼도 가입돼요.</p>
        <label className="check">
          <input type="checkbox" checked={ag.age} onChange={(e) => setAg({ ...ag, age: e.target.checked })} />
          <span><em className="req">필수</em> 19세 이상이에요 <span className="muted">(연 나이 기준, {thisYear - 19}년생까지)</span></span>
        </label>
        <label className="check">
          <input type="checkbox" checked={ag.terms} onChange={(e) => setAg({ ...ag, terms: e.target.checked })} />
          <span><em className="req">필수</em> 이용약관 동의</span>
          <button type="button" className="link" onClick={(e) => { e.preventDefault(); setOpen(open === 'terms' ? undefined : 'terms') }}>{open === 'terms' ? '접기' : '보기'}</button>
        </label>
        {open === 'terms' && <TermsText />}
        <label className="check">
          <input type="checkbox" checked={ag.privacy} onChange={(e) => setAg({ ...ag, privacy: e.target.checked })} />
          <span><em className="req">필수</em> 개인정보 수집·이용 동의</span>
          <button type="button" className="link" onClick={(e) => { e.preventDefault(); setOpen(open === 'privacy' ? undefined : 'privacy') }}>{open === 'privacy' ? '접기' : '보기'}</button>
        </label>
        {open === 'privacy' && <PrivacyText />}
        <label className="check">
          <input type="checkbox" checked={ag.photo} onChange={(e) => setAg({ ...ag, photo: e.target.checked })} />
          <span><em className="opt">선택</em> 프로필 사진 수집·이용 동의 <span className="muted">· 상대 팀에게 보여요. 안 해도 앱을 모두 쓸 수 있고, 언제든 철회하면 사진도 지워져요.</span></span>
        </label>
        <p className="hint">채팅 사진은 사진첩 전체가 아니라 직접 고른 사진만 보내요. 그래서 사진첩 접근 허용 창은 뜨지 않아요.</p>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="btn primary big" type="submit">인증 코드 받기</button>
    </form>
  )
}
