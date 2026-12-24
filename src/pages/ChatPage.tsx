import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  affiliations, deleteDate, deleteMessage, isPast, markChatPhotoNotice, reportMessage, roomTitle, mentionsIn, opponentById, preview, react, reportAndBlock, reportPhoto, roomMembers, TEAM_SIZE,
  sendMessage, teamById, teamColor, unhidePhoto, useApp,
} from '../lib/store'
import { resizeImage } from '../lib/image'
import { CameraIcon, HomeIcon, MoreIcon, PeopleIcon, PhotosIcon, SearchIcon } from '../components/Icons'
import { MemberList } from '../components/ProfileView'
import type { ChatMessage } from '../lib/types'
import { FEEDBACK_URL } from '../lib/data'
import PlanVote from '../components/PlanVote'

export default function ChatPage() {
  const { id = '' } = useParams()
  useApp() // 데이터가 바뀌면 다시 그리기
  const team = teamById(id)
  if (team?.match?.status !== 'accepted') return <Navigate to="/chat" replace />
  return <Room teamId={id} />
}

const EMOJIS = ['❤️', '👍', '😂', '😮', '😢']

/** 글을 그리면서 @이름은 강조, 검색어는 형광펜 */
function RichText({ text, names, q }: { text: string; names: string[]; q: string }) {
  const tokens = names.length ? text.split(new RegExp(`(@(?:${names.map(esc).join('|')}))`, 'g')) : [text]
  return (
    <>
      {tokens.map((t, i) =>
        t.startsWith('@') && names.includes(t.slice(1)) ? (
          <span key={i} className="mention">{mark(t, q)}</span>
        ) : (
          <Fragment key={i}>{mark(t, q)}</Fragment>
        ),
      )}
    </>
  )
}
function esc(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
function mark(t: string, q: string) {
  if (!q) return t
  return t.split(new RegExp(`(${esc(q)})`, 'gi')).map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p))
}

function Room({ teamId }: { teamId: string }) {
  const { user } = useApp()
  const team = teamById(teamId)!
  const match = team.match!
  const nav = useNavigate()
  const op = opponentById(match.opponentId)!
  const meName = user!.name
  const names = roomMembers(teamId)
  const [text, setText] = useState('')
  const [menu, setMenu] = useState(false)
  const [reason, setReason] = useState('')
  const [reported, setReported] = useState(false)
  const [readOpen, setReadOpen] = useState<string>() // 읽은 사람 목록을 펼친 메시지 id
  const [act, setAct] = useState<string>() // 공감·답장·삭제 메뉴를 연 메시지 id
  const [confirmDel, setConfirmDel] = useState(false)
  const [replyTo, setReplyTo] = useState<ChatMessage>()
  const [viewer, setViewer] = useState<string>() // 크게 보는 사진
  const [searchOpen, setSearchOpen] = useState(false)
  const [q, setQ] = useState('')
  const [hit, setHit] = useState(0) // 검색 결과 중 지금 보고 있는 것 (0 = 가장 최근)
  const [flash, setFlash] = useState<string>()
  const [photoError, setPhotoError] = useState('')
  const [panel, setPanel] = useState<'photos' | 'members'>() // ⋯ 메뉴에서 연 화면
  const [photoNotice, setPhotoNotice] = useState(false) // 처음 사진 보낼 때 안내
  const [reportFor, setReportFor] = useState<string>() // 신고 사유 적는 메시지 id
  const [msgReason, setMsgReason] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)
  const [whoOpen, setWhoOpen] = useState<string>() // '메시지id|이모지': 공감 누른 사람 보기
  const pressTimer = useRef<number>(undefined)
  const longPressed = useRef(false)
  const end = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!searchOpen) end.current?.scrollIntoView({ behavior: 'smooth' })
  }, [match.messages.length, searchOpen])

  // 대화 검색: 검색어가 들어간 메시지들 (최근 것부터)
  const query = q.trim()
  const hits = useMemo(
    () =>
      query
        ? match.messages.filter((m) => m.side !== 'system' && !m.deleted && m.text.toLowerCase().includes(query.toLowerCase())).reverse()
        : [],
    [match.messages, query],
  )
  const current = hits[Math.min(hit, hits.length - 1)]
  useEffect(() => {
    if (current) jump(current.id, false)
  }, [current?.id])

  function jump(id: string, highlight = true) {
    document.getElementById('msg-' + id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (highlight) {
      setFlash(id)
      setTimeout(() => setFlash(undefined), 1200)
    }
  }

  // @ 를 치면 방에 있는 사람 이름 추천
  const at = /(?:^|\s)@([^\s@]*)$/.exec(text)
  const suggest = at ? names.filter((n) => n !== meName && n.includes(at[1])) : []
  function pickMention(n: string) {
    setText(text.slice(0, text.length - at![1].length) + n + ' ')
    input.current?.focus()
  }

  function send(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    sendMessage(teamId, text.trim(), { replyTo })
    setText('')
    setReplyTo(undefined)
  }

  async function sendPhoto(f?: File) {
    if (!f) return
    setPhotoError('')
    try {
      const photo = await resizeImage(f, 800)
      sendMessage(teamId, '', { photo, replyTo })
      setReplyTo(undefined)
    } catch {
      setPhotoError('사진을 보내지 못했어요. 다른 사진으로 해 주세요.')
    }
  }

  function openActions(m: ChatMessage) {
    if (m.side === 'system' || m.deleted) return
    setAct(act === m.id ? undefined : m.id)
    setConfirmDel(false)
  }

  function report(e: React.FormEvent) {
    e.preventDefault()
    setReported(true)
    setTimeout(() => {
      reportAndBlock(op.id, reason.trim() || '사유 미입력')
      nav('/chat')
    }, 1500)
  }

  return (
    <div className={'page chat' + (searchOpen ? ' searching' : '')} style={{ '--c': teamColor(team) } as React.CSSProperties}>
      <div className="chat-head">
        <Link to="/home" className="icon-btn home" aria-label="홈으로"><HomeIcon size={24} /></Link>
        <div className="grow">
          <b><span className="chip-color" />{roomTitle(team, op.name)}</b>
          <div className="aff">{affiliations(op.members, op.school).map((a) => <span key={a}>{a}</span>)}</div>
        </div>
        <button className="icon-btn" aria-label="대화 검색" onClick={() => { setSearchOpen(!searchOpen); setQ(''); setHit(0) }}><SearchIcon /></button>
        <button className="icon-btn" aria-label="메뉴" onClick={() => { setMenu(!menu); setPanel(undefined) }}><MoreIcon /></button>
      </div>
      {searchOpen && (
        <div className="search-bar">
          <SearchIcon size={18} />
          <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setHit(0) }} placeholder="대화 내용 검색" />
          {query && <span className="small muted nowrap">{hits.length ? `${Math.min(hit, hits.length - 1) + 1}/${hits.length}` : '없음'}</span>}
          <button className="icon-btn" aria-label="이전 결과" disabled={hit >= hits.length - 1} onClick={() => setHit(hit + 1)}>▲</button>
          <button className="icon-btn" aria-label="다음 결과" disabled={hit <= 0} onClick={() => setHit(hit - 1)}>▼</button>
          <button className="link" onClick={() => { setSearchOpen(false); setQ('') }}>닫기</button>
        </div>
      )}
      {team.members.length < TEAM_SIZE && (
        <Link to={`/team/${team.id}`} className="pin vacancy">👤 우리 팀 빈자리 {TEAM_SIZE - team.members.length} · 새 팀원 초대하기 ›</Link>
      )}
      {op.invited && op.members.length < TEAM_SIZE && (
        <Link to={`/team/${team.id}`} className="pin vacancy">🔗 '{op.name}' 아직 {TEAM_SIZE - op.members.length}명 안 들어왔어요 · 초대 링크 보기 ›</Link>
      )}
      <PlanVote teamId={teamId} />
      {isPast(team) && (
        <div className="pin past">지난 과팅·학팅이에요. 대화는 계속할 수 있고, 기록은 {deleteDate(team)}에 자동으로 지워져요.</div>
      )}
      {menu && (
        <div className="card menu">
          <div className="menu-row">
            <button className={'menu-btn' + (panel === 'photos' ? ' on' : '')} onClick={() => setPanel(panel === 'photos' ? undefined : 'photos')}><PhotosIcon />사진 모아 보기</button>
            <button className={'menu-btn' + (panel === 'members' ? ' on' : '')} onClick={() => setPanel(panel === 'members' ? undefined : 'members')}><PeopleIcon />멤버 {names.length}명</button>
          </div>
          {panel === 'photos' && (() => {
            const photos = match.messages.filter((m) => m.photo && !m.deleted)
            return photos.length ? (
              <div className="photo-grid">
                {photos.map((m) => m.hidden ? (
                  <div key={m.id} className="ph hidden-ph">🙈<span>가린 사진</span></div>
                ) : (
                  <button key={m.id} className="ph" onClick={() => setViewer(m.photo)}><img src={m.photo} alt={`${m.author}님이 보낸 사진`} /></button>
                ))}
              </div>
            ) : <p className="small muted">아직 주고받은 사진이 없어요.</p>
          })()}
          {panel === 'members' && (
            <>
              <MemberList members={team.members} school={team.school} gender={team.gender} label={`우리 팀 · ${team.name}`} />
              <MemberList members={op.members} school={op.school} gender={op.gender} label={`상대 팀 · ${op.name}`} />
            </>
          )}
          {reported ? (
            <b>신고가 접수되고 이 팀은 차단됐어요. 다시 매칭되지 않아요.</b>
          ) : (
            <form className="report" onSubmit={report}>
              <label>신고 사유<input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="예: 불쾌한 발언, 노쇼" /></label>
              <button className="btn primary">신고하고 차단하기</button>
            </form>
          )}
          <Link to={`/team/${team.id}`}>팀원 관리 (교체·초대)</Link>
          {FEEDBACK_URL && <a href={FEEDBACK_URL} target="_blank" rel="noreferrer">서비스 의견 남기기</a>}
        </div>
      )}
      <div className={'messages' + (replyTo ? ' with-reply' : '')}>
        {match.messages.length > 0 && match.messages.length < 3 && (
          <p className="small muted center tip">💡 말풍선을 누르면 공감·답장·삭제를 할 수 있어요. @를 치면 사람을 부를 수 있어요.</p>
        )}
        {match.messages.map((m) => {
          const mentionsMe = m.side !== 'me' && mentionsIn(m.text, [meName]).length > 0
          const reactions = Object.entries(m.reactions ?? {})
          return (
            <div key={m.id} id={'msg-' + m.id} className={'msg ' + m.side + (flash === m.id ? ' flash' : '') + (current?.id === m.id ? ' hit' : '')}>
              {m.side === 'them' && <div className="who">{m.author}</div>}
              <div className="bubble-row">
                <div
                  className={'bubble' + (m.photo && !m.deleted ? ' photo' : '') + (m.deleted ? ' deleted' : '') + (mentionsMe ? ' mention-me' : '')}
                  onClick={() => openActions(m)}
                  onContextMenu={(e) => { e.preventDefault(); openActions(m) }}
                >
                  {m.deleted ? (
                    '삭제된 메시지예요'
                  ) : (
                    <>
                      {m.replyTo && (
                        <button className="quote" onClick={(e) => { e.stopPropagation(); jump(m.replyTo!.id) }}>
                          <b>{m.replyTo.author === meName ? '나' : m.replyTo.author}에게 답장</b>
                          <span className="ellipsis">{m.replyTo.text}</span>
                        </button>
                      )}
                      {m.photo &&
                        (m.hidden ? (
                          <div className="hidden-photo">
                            🙈 신고해서 가린 사진이에요
                            <button className="link" onClick={(e) => { e.stopPropagation(); unhidePhoto(teamId, m.id) }}>그래도 보기</button>
                          </div>
                        ) : (
                          <img src={m.photo} alt="보낸 사진" />
                        ))}
                      {m.text && <div><RichText text={m.text} names={names} q={query} /></div>}
                    </>
                  )}
                </div>
                {m.readBy && (
                  <button className="read" onClick={() => setReadOpen(readOpen === m.id ? undefined : m.id)} aria-label="읽은 사람 보기">
                    읽음 {m.readBy.length}
                  </button>
                )}
              </div>
              {reactions.length > 0 && !m.deleted && (
                <div className="reactions">
                  {reactions.map(([e, who]) => (
                    <button
                      key={e}
                      className={who.includes(meName) ? 'on' : ''}
                      // 길게 누르면(컴퓨터는 마우스를 올리면) 누가 눌렀는지 보기. 짧게 누르면 내 공감 켜기/끄기
                      onPointerDown={(ev) => {
                        if (ev.pointerType === 'mouse') return
                        longPressed.current = false
                        pressTimer.current = window.setTimeout(() => { longPressed.current = true; setWhoOpen(`${m.id}|${e}`) }, 450)
                      }}
                      onPointerUp={() => clearTimeout(pressTimer.current)}
                      onPointerCancel={() => clearTimeout(pressTimer.current)}
                      onPointerEnter={(ev) => { if (ev.pointerType === 'mouse') setWhoOpen(`${m.id}|${e}`) }}
                      onPointerLeave={(ev) => { clearTimeout(pressTimer.current); if (ev.pointerType === 'mouse') setWhoOpen(undefined) }}
                      onContextMenu={(ev) => ev.preventDefault()}
                      onClick={() => {
                        if (longPressed.current) { longPressed.current = false; return }
                        react(teamId, m.id, e)
                      }}
                    >
                      {e} {who.length}
                    </button>
                  ))}
                  {(() => {
                    const [id, e] = whoOpen?.split('|') ?? []
                    const who = id === m.id ? m.reactions?.[e] : undefined
                    return who && (
                      <div className="who-reacted" onClick={() => setWhoOpen(undefined)}>
                        <b>{e} {who.length}명</b> {who.map((n) => (n === meName ? `${n}(나)` : n)).join(', ')}
                      </div>
                    )
                  })()}
                </div>
              )}
              {act === m.id && (
                <div className="actions">
                  <div className="emoji-row">
                    {EMOJIS.map((e) => (
                      <button key={e} className={m.reactions?.[e]?.includes(meName) ? 'on' : ''} onClick={() => { react(teamId, m.id, e); setAct(undefined) }}>
                        {e}
                      </button>
                    ))}
                  </div>
                  <div className="act-row">
                    <button onClick={() => { setReplyTo(m); setAct(undefined); input.current?.focus() }}>↩︎ 답장</button>
                    {m.photo && !m.hidden && <button onClick={() => { setViewer(m.photo); setAct(undefined) }}>🔎 크게 보기</button>}
                    {m.side === 'me' &&
                      (confirmDel ? (
                        <button className="danger" onClick={() => { deleteMessage(teamId, m.id); setAct(undefined) }}>정말 모두에게서 삭제</button>
                      ) : (
                        <button className="danger" onClick={() => setConfirmDel(true)}>삭제</button>
                      ))}
                    {m.side !== 'me' && m.photo && !m.hidden && (
                      <button className="danger" onClick={() => { reportPhoto(teamId, m.id); setAct(undefined) }}>🚩 사진 신고하고 가리기</button>
                    )}
                    {m.side !== 'me' && !m.photo && !m.reported && (
                      <button className="danger" onClick={() => { setReportFor(m.id); setMsgReason(''); setAct(undefined) }}>🚩 신고</button>
                    )}
                  </div>
                </div>
              )}
              {m.reported && <div className="reported-note">🚩 신고했어요. 운영팀이 확인해요.</div>}
              {reportFor === m.id && (
                <form className="report-msg" onSubmit={(e) => { e.preventDefault(); reportMessage(teamId, m.id, msgReason.trim() || '사유 미입력'); setReportFor(undefined) }}>
                  <input autoFocus value={msgReason} onChange={(e) => setMsgReason(e.target.value)} placeholder="신고 사유 (예: 욕설, 불쾌한 말)" />
                  <div className="row">
                    <button type="button" className="btn ghost" onClick={() => setReportFor(undefined)}>취소</button>
                    <button className="btn primary">이 메시지 신고</button>
                  </div>
                </form>
              )}
              {readOpen === m.id && m.readBy && (
                <div className="read-list">
                  <div><b>읽음 {m.readBy.length}</b> {m.readBy.join(', ')}</div>
                  {(() => {
                    const unread = names.filter((n) => !m.readBy!.includes(n))
                    return unread.length > 0 && <div className="muted"><b>안 읽음 {unread.length}</b> {unread.join(', ')}</div>
                  })()}
                </div>
              )}
            </div>
          )
        })}
        <div ref={end} />
      </div>
      <div className="composer">
        {suggest.length > 0 && (
          <div className="mentions">
            {suggest.map((n) => (
              <button key={n} type="button" onClick={() => pickMention(n)}>@{n}</button>
            ))}
          </div>
        )}
        {replyTo && (
          <div className="reply-bar">
            <div className="grow">
              <b>{replyTo.author === meName ? '나' : replyTo.author}에게 답장</b>
              <div className="ellipsis small muted">{preview(replyTo)}</div>
            </div>
            <button className="icon-btn" aria-label="답장 취소" onClick={() => setReplyTo(undefined)}>✕</button>
          </div>
        )}
        {photoError && <p className="error">{photoError}</p>}
        {photoNotice && (
          <div className="photo-notice">
            <b>사진 보내기 전에</b>
            <p className="small">보낸 사진은 이 채팅방 사람들(최대 6명)에게 보여요. 다른 사람이 나온 사진은 그 사람 동의 없이 올리지 말아 주세요. 보낸 사진은 언제든 눌러서 삭제할 수 있어요. 사진첩 전체가 아니라 직접 고른 사진만 보내져요.</p>
            <div className="row">
              <button type="button" className="btn ghost" onClick={() => setPhotoNotice(false)}>취소</button>
              <button type="button" className="btn primary" onClick={() => { markChatPhotoNotice(); setPhotoNotice(false); fileInput.current?.click() }}>알겠어요, 사진 고르기</button>
            </div>
          </div>
        )}
        <form className="composer-row" onSubmit={send}>
          <button type="button" className="icon-btn attach" aria-label="사진 보내기" onClick={() => (user!.chatPhotoNotice ? fileInput.current?.click() : setPhotoNotice(true))}>
            <CameraIcon size={24} />
          </button>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={(e) => { sendPhoto(e.target.files?.[0]); e.target.value = '' }} />
          <input ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="메시지 보내기" />
          <button className="btn primary">전송</button>
        </form>
      </div>
      {viewer && (
        <div className="viewer" onClick={() => setViewer(undefined)}>
          <img src={viewer} alt="사진 크게 보기" />
          <span className="small">눌러서 닫기</span>
        </div>
      )}
    </div>
  )
}
