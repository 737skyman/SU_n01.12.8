import { useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { confirmVerify, useApp } from '../lib/store'

export default function Verify() {
  const { pendingVerify, user } = useApp()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  const next = params.get('next') || '/home'
  if (user?.verified) return <Navigate to={next} replace />
  if (!pendingVerify) return <Navigate to="/signup" replace />

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (confirmVerify(code)) nav(next, { replace: true })
    else setError('코드가 맞지 않아요. 다시 확인해 주세요.')
  }

  return (
    <form className="page" onSubmit={submit}>
      <h2>메일함을 확인해 주세요</h2>
      <p className="muted small"><b>{pendingVerify.email}</b> 으로 6자리 코드를 보냈어요.</p>
      <div className="card demo">
        시연 모드라 실제 메일은 가지 않아요. 코드: <b className="code">{pendingVerify.code}</b>
      </div>
      <input className="otp" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" autoFocus />
      {error && <p className="error">{error}</p>}
      <button className="btn primary big" type="submit" disabled={code.length !== 6}>인증 완료</button>
    </form>
  )
}
