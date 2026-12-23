/** 선으로만 그린 아이콘 (이모지 대신). 색은 글자색(currentColor)을 따라감 */
type P = { size?: number }
const base = (size = 22) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
})

export const HomeIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9v10.5h13V9" /><path d="M10 19.5v-5h4v5" /></svg>
)
export const SearchIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
)
export const MoreIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="5.5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="18.5" cy="12" r="1" /></svg>
)
export const CameraIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M4 8h3l1.6-2.5h6.8L17 8h3v11H4z" /><circle cx="12" cy="13.3" r="3.4" /></svg>
)
export const HeartIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" /></svg>
)
export const ChatIcon = ({ size }: P) => (
  <svg {...base(size)}><path d="M4.5 5.5h15v10h-8l-4.5 3.5v-3.5H4.5z" /></svg>
)
export const CalendarIcon = ({ size }: P) => (
  <svg {...base(size)}><rect x="4" y="5.5" width="16" height="14" rx="2.5" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></svg>
)
export const PhotosIcon = ({ size }: P) => (
  <svg {...base(size)}><rect x="4" y="4.5" width="16" height="15" rx="2.5" /><circle cx="9" cy="9.5" r="1.5" /><path d="m4.5 17 5-4.5 4 3.5 2.5-2 3.5 3" /></svg>
)
export const PeopleIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="9" cy="8.5" r="3" /><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" /><circle cx="16.5" cy="9" r="2.4" /><path d="M16 14.2c2.4 0 4 1.5 4.5 4.3" /></svg>
)
export const ClockIcon = ({ size }: P) => (
  <svg {...base(size)}><circle cx="12" cy="12" r="8" /><path d="M12 7.5V12l3 2" /></svg>
)
