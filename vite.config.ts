import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base: './' 로 두면 GitHub Pages·Vercel·Netlify 어디에 올려도 경로가 깨지지 않습니다.
export default defineConfig({
  plugins: [react()],
  base: './',
})
