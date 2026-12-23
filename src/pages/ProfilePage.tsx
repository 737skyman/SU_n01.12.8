import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../components/Avatar'
import SearchSelect from '../components/SearchSelect'
import { DEPARTMENTS } from '../lib/schools'
import { resetAll, setPhotoConsent, updateProfile, useApp } from '../lib/store'
import { Link } from 'react-router-dom'
import { CONTACT, HIDDEN_INFO, VISIBLE_INFO } from '../components/PolicyText'
import { resizeImage } from '../lib/image'

const DEPT_OPTS = DEPARTMENTS.map((d) => ({ value: d }))
const thisYear = new Date().getFullYear()

export default function ProfilePage() {
  const { user } = useApp()
  const u = user!
  const nav = useNavigate()
  const [name, setName] = useState(u.name)
  const [realName, setRealName] = useState(u.realName ?? '')
  const [dept, setDept] = useState(u.dept)
  const [admissionYear, setAdmissionYear] = useState(u.admissionYear)
  const [bio, setBio] = useState(u.bio ?? '')
  const [photo, setPhoto] = useState(u.photo)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [quitting, setQuitting] = useState(false)
  const photoOk = !!u.consents?.photo

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    try { setPhoto(await resizeImage(f, 256, true)) } catch { setError('사진을 불러오지 못했어요. 다른 사진으로 해 주세요.') }
  }

  function save(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim() || !dept.trim()) return setError('닉네임과 학과는 비울 수 없어요.')
    if (realName.trim() && !/^[가-힣a-zA-Z\s]{2,20}$/.test(realName.trim())) return setError('이름은 한글이나 영문으로 2~20자 적어 주세요.')
    updateProfile({ name: name.trim(), realName: realName.trim(), dept: dept.trim(), admissionYear, bio: bio.trim(), photo })
    setError('')
    setSaved(true)
    setTimeout(() => nav('/home'), 800)
  }

  return (
    <form className="page" onSubmit={save}>
      <h2>내 프로필</h2>
      <div className="profile-photo">
        <Avatar name={name || u.name} photo={photo} size={96} />
        {photoOk ? (
          <>
            <div className="row">
              <label className="btn ghost file-btn">
                사진 고르기
                <input type="file" accept="image/*" onChange={pickPhoto} hidden />
              </label>
              {photo && <button type="button" className="link danger" onClick={() => setPhoto(undefined)}>사진 지우기</button>}
            </div>
            <p className="hint center">상대 팀에게 보여요. 다른 사람이 나온 사진은 올리지 말아 주세요.</p>
          </>
        ) : (
          <div className="card consent-box">
            <b>프로필 사진은 선택이에요</b>
            <p className="small muted">사진을 올리면 상대 팀에게 보여요. 안 올려도 앱을 모두 쓸 수 있고, 언제든 철회하면 사진도 지워져요. 다른 사람이 나온 사진은 올리지 말아 주세요.</p>
            <button type="button" className="btn primary" onClick={() => setPhotoConsent(true)}>동의하고 사진 올리기</button>
          </div>
        )}
      </div>

      <div className="row">
        <label>이름 (실명)<input value={realName} onChange={(e) => setRealName(e.target.value)} maxLength={20} /></label>
        <label>닉네임<input value={name} onChange={(e) => setName(e.target.value)} maxLength={10} /></label>
      </div>
      <p className="hint">실명은 본인 확인과 안전 관리(신고 처리)에만 쓰이고 상대에게 보이지 않아요.</p>
      <label>학과
        <SearchSelect value={dept} onChange={setDept} defaults={DEPT_OPTS.slice(0, 8)} all={DEPT_OPTS} placeholder="학과 검색" allowFree />
      </label>
      <label>입학년도
        <select value={admissionYear} onChange={(e) => setAdmissionYear(+e.target.value)}>
          {Array.from({ length: 10 }, (_, i) => thisYear - i).map((y) => <option key={y} value={y}>{String(y).slice(2)}학번</option>)}
        </select>
      </label>
      <label>한 줄 소개<input value={bio} onChange={(e) => setBio(e.target.value)} placeholder="예: 맛집 탐방 좋아해요" maxLength={40} /></label>

      <div className="card soft locked">
        <b>인증된 정보</b>
        <div className="small">{u.school} · {u.email}</div>
        <div className="small muted">{u.birthYear}년생 · {u.gender === 'M' ? '남' : '여'} · 학교 인증과 묶여 있어 바꾸려면 다시 인증해야 해요.</div>
      </div>

      {error && <p className="error">{error}</p>}
      <button className="btn primary big">{saved ? '저장했어요 ✓' : '저장하기'}</button>

      <div className="card account">
        <b>내 정보와 동의</b>
        <p className="small"><b>상대에게 보이는 정보</b> {VISIBLE_INFO}</p>
        <p className="small muted"><b>보이지 않는 정보</b> {HIDDEN_INFO}</p>
        <div className="consent-row">
          <span className="small"><em className="opt">선택</em> 프로필 사진 수집·이용 {photoOk ? '동의함' : '동의 안 함'}</span>
          {photoOk ? (
            <button type="button" className="link danger" onClick={() => { setPhotoConsent(false); setPhoto(undefined) }}>동의 철회 (사진 삭제)</button>
          ) : (
            <button type="button" className="link" onClick={() => setPhotoConsent(true)}>동의하기</button>
          )}
        </div>
        <Link className="menu-link" to="/policy/privacy">개인정보 처리방침 ›</Link>
        <Link className="menu-link" to="/policy/terms">이용약관 ›</Link>
        <p className="small muted">{CONTACT}</p>
        {quitting ? (
          <div className="card soft center">
            <b>정말 탈퇴할까요?</b>
            <p className="small muted">내 정보와 팀, 채팅 기록이 모두 지워지고 되돌릴 수 없어요.</p>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setQuitting(false)}>취소</button>
              <button type="button" className="btn primary" onClick={() => { resetAll(); nav('/') }}>탈퇴하기</button>
            </div>
          </div>
        ) : (
          <button type="button" className="link danger" onClick={() => setQuitting(true)}>회원 탈퇴</button>
        )}
      </div>
    </form>
  )
}
