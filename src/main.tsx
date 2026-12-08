import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* HashRouter: 주소에 #/ 를 붙여 어떤 무료 호스팅에서도 새로고침·초대 링크가 동작하게 함 */}
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
