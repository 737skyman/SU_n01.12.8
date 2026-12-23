import { Navigate, Route, Routes } from 'react-router-dom'
import type { ReactElement } from 'react'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Signup from './pages/Signup'
import Verify from './pages/Verify'
import TeamPage from './pages/TeamPage'
import HomePage from './pages/HomePage'
import CalendarPage from './pages/CalendarPage'
import ProfilePage from './pages/ProfilePage'
import PolicyPage from './pages/PolicyPage'
import Join from './pages/Join'
import MatchPage from './pages/MatchPage'
import ChatPage from './pages/ChatPage'
import ChatList from './pages/ChatList'
import { useApp } from './lib/store'

/** 가입(학교 인증)을 마친 사람만 들어올 수 있는 화면 */
function RequireUser({ children }: { children: ReactElement }) {
  const { user } = useApp()
  if (!user?.verified) return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/join/:code" element={<Join />} />
        <Route path="/home" element={<RequireUser><HomePage /></RequireUser>} />
        <Route path="/team" element={<Navigate to="/team/new" replace />} />
        <Route path="/team/:id" element={<RequireUser><TeamPage /></RequireUser>} />
        <Route path="/match" element={<RequireUser><MatchPage /></RequireUser>} />
        <Route path="/match/:id" element={<RequireUser><MatchPage /></RequireUser>} />
        <Route path="/profile" element={<RequireUser><ProfilePage /></RequireUser>} />
        <Route path="/policy/:kind" element={<PolicyPage />} />
        <Route path="/calendar" element={<RequireUser><CalendarPage /></RequireUser>} />
        <Route path="/plan" element={<Navigate to="/chat" replace />} />
        <Route path="/chat" element={<RequireUser><ChatList /></RequireUser>} />
        <Route path="/chat/:id" element={<RequireUser><ChatPage /></RequireUser>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
