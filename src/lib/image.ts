/**
 * 사진을 작게 줄여서 글자 데이터(dataURL)로 바꿈.
 * 시연 모드는 브라우저 저장 공간이 작아서(약 5MB) 꼭 줄여서 저장해야 함.
 * square: 가운데를 잘라 정사각형으로 (프로필 사진용)
 */
export function resizeImage(file: File, max: number, square = false): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas')
      const ctx = c.getContext('2d')!
      if (square) {
        const s = Math.min(img.width, img.height)
        c.width = c.height = max
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, max, max)
      } else {
        const k = Math.min(1, max / Math.max(img.width, img.height))
        c.width = Math.round(img.width * k)
        c.height = Math.round(img.height * k)
        ctx.drawImage(img, 0, 0, c.width, c.height)
      }
      URL.revokeObjectURL(img.src)
      resolve(c.toDataURL('image/jpeg', square ? 0.85 : 0.75))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}
