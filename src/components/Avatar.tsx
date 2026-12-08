/** 프로필 사진이 있으면 사진, 없으면 이름 첫 글자 */
export default function Avatar({ name, photo, size = 44 }: { name: string; photo?: string; size?: number }) {
  return photo ? (
    <img className="avatar img" src={photo} alt={`${name} 프로필 사진`} style={{ width: size, height: size }} />
  ) : (
    <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }}>{name.slice(0, 1)}</div>
  )
}
