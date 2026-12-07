import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import useChat from '../hooks/useChat'
import ChatBubble from '../components/ChatBubble'
import Loader from '../components/Loader'
import { getChatHistory, getConversations, markChatRead, uploadChatFile } from '../api/chatApi'
import { getUserById } from '../api/userApi'
import { formatTime, getErrorMessage, getInitials, toList, truncate } from '../utils/helpers'
import './Chat.css'

export default function Chat() {
  const { user, token } = useAuth()
  const { userId: paramUserId } = useParams()
  const [searchParams] = useSearchParams()
  const paramJobId = searchParams.get('job')

  const [conversations, setConversations] = useState([])
  const [active, setActive] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [filter, setFilter] = useState('')
  const [loadingList, setLoadingList] = useState(true)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [error, setError] = useState('')
  const [typing, setTyping] = useState(false)
  const [onlineMap, setOnlineMap] = useState({})
  const [uploading, setUploading] = useState(false)
  const [showChat, setShowChat] = useState(false)

  const bottomRef = useRef(null)
  const activeRef = useRef(null)
  const typingTimer = useRef(null)
  const stopTypingTimer = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    activeRef.current = active
  }, [active])

  const loadConversations = useCallback(async () => {
    try {
      const res = await getConversations()
      setConversations(toList(res.data))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoadingList(false)
    }
  }, [])

  const handleIncoming = useCallback(
    (msg) => {
      const current = activeRef.current
      const otherId = String(msg.senderId) === String(user.id) ? msg.receiverId : msg.senderId
      const inActive =
        current &&
        String(current.userId) === String(otherId) &&
        String(current.jobId) === String(msg.jobId)

      if (inActive) {
        setMessages((prev) => {
          const exists = prev.some((m) => m.id === msg.id)
          return exists ? prev.map((m) => (m.id === msg.id ? msg : m)) : [...prev, msg]
        })
        if (String(msg.senderId) !== String(user.id)) {
          markChatRead(otherId, msg.jobId)
            .catch(() => {})
            .finally(loadConversations)
          return
        }
      }
      loadConversations()
    },
    [user.id, loadConversations]
  )

  const handleTyping = useCallback((payload) => {
    const current = activeRef.current
    if (
      current &&
      String(current.userId) === String(payload.senderId) &&
      String(current.jobId) === String(payload.jobId)
    ) {
      setTyping(!!payload.typing)
      clearTimeout(typingTimer.current)
      if (payload.typing) {
        typingTimer.current = setTimeout(() => setTyping(false), 3000)
      }
    }
  }, [])

  const handlePresence = useCallback((payload) => {
    setOnlineMap((prev) => ({ ...prev, [payload.userId]: payload.online }))
  }, [])

  const { connected, sendMessage, sendTyping } = useChat(token, {
    onMessage: handleIncoming,
    onTyping: handleTyping,
    onPresence: handlePresence,
  })

  const openConversation = useCallback(
    async (conv) => {
      setActive(conv)
      setShowChat(true)
      setLoadingMsgs(true)
      setTyping(false)
      setError('')
      try {
        const res = await getChatHistory(conv.userId, conv.jobId)
        setMessages(toList(res.data))
        await markChatRead(conv.userId, conv.jobId)
        loadConversations()
      } catch (err) {
        setError(getErrorMessage(err))
      } finally {
        setLoadingMsgs(false)
      }
    },
    [loadConversations]
  )

  useEffect(() => {
    let cancelled = false

    const init = async () => {
      let list = []
      try {
        const res = await getConversations()
        list = toList(res.data)
        if (!cancelled) setConversations(list)
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err))
      }
      if (!cancelled) setLoadingList(false)

      if (paramUserId && !cancelled) {
        let conv = list.find(
          (c) =>
            String(c.userId) === String(paramUserId) &&
            (!paramJobId || String(c.jobId) === String(paramJobId))
        )
        if (!conv) {
          try {
            const res = await getUserById(paramUserId)
            conv = {
              userId: paramUserId,
              name: res.data.name,
              jobId: paramJobId || null,
              jobTitle: '',
            }
          } catch {
            conv = null
          }
        }
        if (conv && !cancelled) openConversation(conv)
      }
    }

    init()
    return () => {
      cancelled = true
    }
  }, [paramUserId, paramJobId, openConversation])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, typing])

  const stopTyping = () => {
    clearTimeout(stopTypingTimer.current)
    if (activeRef.current) {
      sendTyping({
        receiverId: activeRef.current.userId,
        jobId: activeRef.current.jobId,
        typing: false,
      })
    }
  }

  const handleChange = (e) => {
    setText(e.target.value)
    if (!active) return
    sendTyping({ receiverId: active.userId, jobId: active.jobId, typing: true })
    clearTimeout(stopTypingTimer.current)
    stopTypingTimer.current = setTimeout(stopTyping, 1500)
  }

  const handleSend = (e) => {
    e.preventDefault()
    const content = text.trim()
    if (!content || !active) return

    const sent = sendMessage({
      receiverId: active.userId,
      jobId: active.jobId,
      content,
    })

    if (!sent) {
      setError('Chat is reconnecting. Please try again in a moment.')
      return
    }
    setError('')
    setText('')
    stopTyping()
  }

  const handleFile = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file || !active) return

    if (file.size > 5 * 1024 * 1024) {
      setError('File must be smaller than 5 MB.')
      return
    }

    setUploading(true)
    setError('')
    try {
      const res = await uploadChatFile(file)
      const sent = sendMessage({
        receiverId: active.userId,
        jobId: active.jobId,
        content: '',
        attachmentUrl: res.data.url,
        attachmentName: res.data.fileName || file.name,
        attachmentType: res.data.fileType || file.type,
      })
      if (!sent) setError('Chat is reconnecting. Please try again.')
    } catch (err) {
      setError(getErrorMessage(err, 'File upload failed.'))
    } finally {
      setUploading(false)
    }
  }

  const visibleConversations = conversations.filter((c) =>
    (c.name || '').toLowerCase().includes(filter.toLowerCase())
  )

  const isOnline = active ? !!onlineMap[active.userId] : false

  if (loadingList) return <Loader />

  return (
    <div className="container chat-container">
      <div className={showChat ? 'chat-layout show-chat' : 'chat-layout'}>
        {/* Left: conversation list */}
        <aside className="chat-list">
          <div className="chat-list-head">
            <h2>Chats</h2>
            <span className={connected ? 'conn-dot on' : 'conn-dot'} title={connected ? 'Connected' : 'Connecting...'}></span>
          </div>
          <input
            className="chat-search"
            placeholder="Search chats"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />

          <div className="chat-items">
            {visibleConversations.length === 0 && (
              <p className="chat-empty">
                No chats yet. Chat opens after a client accepts an application.
              </p>
            )}

            {visibleConversations.map((conv) => {
              const isActive =
                active &&
                String(active.userId) === String(conv.userId) &&
                String(active.jobId) === String(conv.jobId)
              return (
                <button
                  key={`${conv.userId}_${conv.jobId}`}
                  className={isActive ? 'chat-item active' : 'chat-item'}
                  onClick={() => openConversation(conv)}
                >
                  <div className="avatar">{getInitials(conv.name)}</div>
                  <div className="chat-item-info">
                    <div className="chat-item-top">
                      <strong>{conv.name}</strong>
                      <span>{formatTime(conv.lastTime)}</span>
                    </div>
                    <div className="chat-item-job">{conv.jobTitle}</div>
                    <div className="chat-item-last">
                      {truncate(conv.lastMessage || 'Say hello', 32)}
                    </div>
                  </div>
                  {conv.unreadCount > 0 && <span className="chat-unread">{conv.unreadCount}</span>}
                </button>
              )
            })}
          </div>
        </aside>

        {/* Right: messages */}
        <section className="chat-window">
          {!active ? (
            <div className="chat-placeholder">
              <h2>ProLance Chat</h2>
              <p>Select a chat from the left to start messaging.</p>
            </div>
          ) : (
            <>
              <div className="chat-header">
                <button className="chat-back" onClick={() => setShowChat(false)}>
                  &larr;
                </button>
                <div className="avatar">{getInitials(active.name)}</div>
                <div>
                  <strong>{active.name}</strong>
                  <div className="chat-status">
                    {typing ? (
                      <span className="typing-text">typing...</span>
                    ) : isOnline ? (
                      <span className="online-text">Online</span>
                    ) : (
                      'Offline'
                    )}
                    {active.jobTitle ? ` \u00B7 ${active.jobTitle}` : ''}
                  </div>
                </div>
              </div>

              <div className="chat-messages">
                {loadingMsgs && <Loader />}
                {!loadingMsgs && messages.length === 0 && (
                  <p className="chat-empty">No messages yet. Say hello!</p>
                )}
                {messages.map((msg) => (
                  <ChatBubble
                    key={msg.id}
                    message={msg}
                    isMine={String(msg.senderId) === String(user.id)}
                  />
                ))}
                {typing && (
                  <div className="typing-bubble">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                )}
                <div ref={bottomRef}></div>
              </div>

              {error && <div className="error-msg chat-error">{error}</div>}

              <form className="chat-input" onSubmit={handleSend}>
                <input type="file" ref={fileRef} onChange={handleFile} hidden />
                <button
                  type="button"
                  className="attach-btn"
                  onClick={() => fileRef.current.click()}
                  disabled={uploading}
                  title="Attach file or image"
                >
                  {uploading ? '...' : '\uD83D\uDCCE'}
                </button>
                <input
                  className="chat-text"
                  placeholder="Type a message"
                  value={text}
                  onChange={handleChange}
                />
                <button className="btn btn-primary" type="submit" disabled={!text.trim()}>
                  Send
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
