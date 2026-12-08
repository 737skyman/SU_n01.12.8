import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { resetAll, useApp } from '../lib/store'

export default function Layout() {
  const { user, match } = useApp()
  const nav = useNavigate()
  const matched = match?.status === 'accepted'
  return (
    <div className="shell">
      <div className="demo-banner">
        시연 모드 · 데이터는 이 기기에만 저장돼요
        <button
          className="link"
          onClick={() => {
            if (confirm('시연 데이터를 모두 지우고 처음부터 시작할까요?')) {
              resetAll()
              nav('/')
            }
          }}
        >
          처음부터
        </button>
      </div>
      <header className="top">
        <Link to="/" className="logo">과팅</Link>
        {user && <span className="me">{user.school} · {user.name} ✓</span>}
      </header>
      <main>
        <Outlet />
      </main>
      {user?.verified && (
        <nav className="tabs">
          <NavLink to="/team">팀</NavLink>
          <NavLink to="/match">매칭</NavLink>
          <NavLink to="/plan" className={matched ? '' : 'off'}>약속</NavLink>
          <NavLink to="/chat" className={matched ? '' : 'off'}>채팅</NavLink>
        </nav>
      )}
    </div>
  )
}
