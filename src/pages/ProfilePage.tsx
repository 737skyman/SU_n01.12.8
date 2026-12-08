import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../components/Avatar'
import SearchSelect from '../components/SearchSelect'
import { DEPARTMENTS } from '../lib/schools'
import { updateProfile, useApp } from '../lib/store'

const DEPT_OPTS = DEPARTMENTS.map((d) => ({ value: d }))
const thisYear = new Date().getFullYear()

/** 사진을 정사각형 256px로 줄여서 저장 (용량을 작게) */
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const s = Math.min(img.width, img.height)
      const c = document.createElement('canvas')
      c.width = c.height = 256
      c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 256, 256)
      URL.revokeObjectURL(img.src)
      resolve(c.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}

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

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    try { setPhoto(await resizeImage(f)) } catch { setError('사진을 불러오지 못했어요. 다른 사진으로 해 주세요.') }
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
        <div className="row">
          <label className="btn ghost file-btn">
            사진 고르기
            <input type="file" accept="image/*" onChange={pickPhoto} hidden />
          </label>
          {photo && <button type="button" className="link danger" onClick={() => setPhoto(undefined)}>사진 지우기</button>}
        </div>
      </div>

      <div className="row">
        <label>이름 (실명)<input value={realName} onChange={(e) => setRealName(e.target.value)} maxLength={20} /></label>
        <label>닉네임<input value={name} onChange={(e) => setName(e.target.value)} maxLength={10} /></label>
      </div>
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
    </form>
  )
}
