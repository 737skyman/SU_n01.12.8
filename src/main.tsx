import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, MemoryRouter } from 'react-router-dom'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* HashRouter: 주소에 #/ 를 붙여 어떤 무료 호스팅에서도 새로고침·초대 링크가 동작하게 함.
        VITE_PREVIEW=1 로 빌드하면(나만 보는 미리보기) 주소를 건드리지 않는 MemoryRouter를 씀 */}
    {import.meta.env.VITE_PREVIEW ? (
      <MemoryRouter>
        <App />
      </MemoryRouter>
    ) : (
      <HashRouter>
        <App />
      </HashRouter>
    )}
  </StrictMode>,
)
