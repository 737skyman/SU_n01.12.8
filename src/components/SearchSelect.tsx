import { useMemo, useState } from 'react'

export interface Option {
  value: string
  sub?: string // 오른쪽에 작게 보이는 설명 (예: 지역)
}

interface Props {
  value: string
  onChange: (v: string) => void
  /** 검색어가 없을 때 보여 줄 목록 */
  defaults: Option[]
  /** 검색어가 있을 때 찾을 전체 목록 */
  all: Option[]
  placeholder: string
  /** true면 목록에 없는 값도 직접 입력 가능 (학과용) */
  allowFree?: boolean
  emptyText?: string
}

/** 돋보기 검색이 되는 선택 칸 (학교·학과) */
export default function SearchSelect({ value, onChange, defaults, all, placeholder, allowFree, emptyText }: Props) {
  const [q, setQ] = useState(value)
  const [open, setOpen] = useState(false)

  const list = useMemo(() => {
    const t = q.trim().replace(/\s/g, '')
    // 비었거나, 목록에서 이미 고른 값이 그대로 있으면 기본 목록을 보여 줌
    if (!t || (q === value && all.some((o) => o.value === value))) return defaults
    return all.filter((o) => o.value.replace(/\s/g, '').includes(t)).slice(0, 30)
  }, [q, value, defaults, all])

  function pick(v: string) {
    onChange(v)
    setQ(v)
    setOpen(false)
  }

  return (
    <div className="search-select">
      <div className="search-input">
        <span aria-hidden>🔍</span>
        <input
          value={q}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
            onChange(allowFree ? e.target.value : '')
          }}
        />
      </div>
      {open && (
        <ul className="options" role="listbox">
          {list.map((o) => (
            <li key={o.value + (o.sub ?? '')}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o.value)}>
                <span>{o.value}</span>
                {o.sub && <span className="muted small">{o.sub}</span>}
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="muted small empty">{emptyText ?? '검색 결과가 없어요'}</li>}
        </ul>
      )}
    </div>
  )
}
