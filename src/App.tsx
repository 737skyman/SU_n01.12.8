import { Navigate, Route, Routes } from 'react-router-dom'
import type { ReactElement } from 'react'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Signup from './pages/Signup'
import Verify from './pages/Verify'
import TeamPage from './pages/TeamPage'
import HomePage from './pages/HomePage'
import Join from './pages/Join'
import MatchPage from './pages/MatchPage'
import PlanPage from './pages/PlanPage'
import ChatPage from './pages/ChatPage'
import { useApp } from './lib/store'

/** 가입(학교 인증)을 마친 사람만 들어올 수 있는 화면 */
function RequireUser({ children }: { children: ReactElement }) {
  const { user } = useApp()
  if (!user?.verified) return <Navigate to="/signup" replace />
  return children
}

/** 매칭이 성사된 사람만 들어올 수 있는 화면 */
function RequireMatch({ children }: { children: ReactElement }) {
  const { match } = useApp()
  if (match?.status !== 'accepted') return <Navigate to="/match" replace />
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
        <Route path="/team" element={<RequireUser><TeamPage /></RequireUser>} />
        <Route path="/match" element={<RequireUser><MatchPage /></RequireUser>} />
        <Route path="/plan" element={<RequireUser><RequireMatch><PlanPage /></RequireMatch></RequireUser>} />
        <Route path="/chat" element={<RequireUser><RequireMatch><ChatPage /></RequireMatch></RequireUser>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
