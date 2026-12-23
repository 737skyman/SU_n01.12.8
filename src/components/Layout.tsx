import { CalendarIcon, ChatIcon, HeartIcon, HomeIcon } from './Icons'
import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { resetAll, useApp } from '../lib/store'

export default function Layout() {
  const { user } = useApp()
  const nav = useNavigate()
  // 채팅방 안에서는 아래 탭을 숨겨 입력창이 가려지지 않게 함 (뒤로가기 ‹ 로 목록 이동)
  const inRoom = /^\/chat\/.+/.test(useLocation().pathname)
  const [sure, setSure] = useState(false)
  return (
    <div className="shell">
      <div className="demo-banner">
        시연 모드 · 데이터는 이 기기에만 저장돼요
        <button
          className="link"
          onClick={() => {
            if (!sure) {
              setSure(true)
              setTimeout(() => setSure(false), 3000)
              return
            }
            setSure(false)
            resetAll()
            nav('/')
          }}
        >
          {sure ? '한 번 더 누르면 초기화' : '처음부터'}
        </button>
      </div>
      <header className="top">
        <Link to={user?.verified ? '/home' : '/'} className="logo">과팅/학팅</Link>
        {user?.verified ? <Link to="/profile" className="me">{user.school} · {user.name} ✓</Link> : user && <span className="me">{user.school} · {user.name} ✓</span>}
      </header>
      <main>
        <Outlet />
      </main>
      {user?.verified && !inRoom && (
        <nav className="tabs">
          <NavLink to="/home"><HomeIcon />홈</NavLink>
          <NavLink to="/match"><HeartIcon />매칭</NavLink>
          <NavLink to="/chat"><ChatIcon />채팅</NavLink>
          <NavLink to="/calendar"><CalendarIcon />캘린더</NavLink>
        </nav>
      )}
    </div>
  )
}
