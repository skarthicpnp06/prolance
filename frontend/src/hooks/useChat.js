import { useCallback, useEffect, useRef, useState } from 'react'
import { Client } from '@stomp/stompjs'
import SockJS from 'sockjs-client'
import { WS_URL } from '../utils/constants'

/**
 * Connects to the Spring Boot WebSocket server.
 * handlers = { onMessage, onTyping, onPresence }
 */
export default function useChat(token, handlers = {}) {
  const clientRef = useRef(null)
  const handlersRef = useRef(handlers)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    handlersRef.current = handlers
  })

  useEffect(() => {
    if (!token) return undefined

    const client = new Client({
      webSocketFactory: () => new SockJS(WS_URL),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,
      onConnect: () => {
        setConnected(true)

        client.subscribe('/user/queue/messages', (frame) => {
          const msg = JSON.parse(frame.body)
          if (handlersRef.current.onMessage) handlersRef.current.onMessage(msg)
        })

        client.subscribe('/user/queue/typing', (frame) => {
          const data = JSON.parse(frame.body)
          if (handlersRef.current.onTyping) handlersRef.current.onTyping(data)
        })

        client.subscribe('/topic/presence', (frame) => {
          const data = JSON.parse(frame.body)
          if (handlersRef.current.onPresence) handlersRef.current.onPresence(data)
        })
      },
      onWebSocketClose: () => setConnected(false),
      onStompError: (frame) => {
        console.error('STOMP error:', frame.headers?.message)
      },
    })

    client.activate()
    clientRef.current = client

    return () => {
      client.deactivate()
      clientRef.current = null
    }
  }, [token])

  const sendMessage = useCallback((payload) => {
    if (!clientRef.current || !clientRef.current.connected) return false
    clientRef.current.publish({
      destination: '/app/chat.send',
      body: JSON.stringify(payload),
    })
    return true
  }, [])

  const sendTyping = useCallback((payload) => {
    if (!clientRef.current || !clientRef.current.connected) return
    clientRef.current.publish({
      destination: '/app/chat.typing',
      body: JSON.stringify(payload),
    })
  }, [])

  return { connected, sendMessage, sendTyping }
}

