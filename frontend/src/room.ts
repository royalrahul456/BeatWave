import { useEffect, useRef, useState } from 'react'
import type { Room, QueueItem, User } from './types'

export const tg = (window as any).Telegram?.WebApp

async function api(path: string, token = '', body?: unknown, method = body ? 'POST' : 'GET') {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch('/api/v1/' + path, {
      method, signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(body),
    })
    const data = await response.json()
    if (!response.ok) {
      throw Object.assign(new Error(typeof data.detail === 'string' ? data.detail : 'Request failed'), {status: response.status})
    }
    return data
  } finally { clearTimeout(timer) }
}

export function useRoom() {
  const [room, setRoom] = useState<Room>()
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [user, setUser] = useState<User>()
  const [error, setError] = useState('')
  const [connection, setConnection] = useState('')
  const [token, setToken] = useState('')
  const [received, setReceived] = useState(0)
  const refresh = useRef<() => void>(() => {})
  const id = tg?.initDataUnsafe?.start_param || new URLSearchParams(location.search).get('room_id')
  const path = 'rooms/' + encodeURIComponent(id)

  useEffect(() => {
    tg?.ready()
    tg?.expand()
    if (tg?.isVersionAtLeast?.('6.9')) {
      tg.setHeaderColor?.('#06090d')
      tg.setBackgroundColor?.('#06090d')
    }
    if (!tg?.initData || !id) {
      setError('Send /room in your Telegram chat and tap Open BeatWave.')
      return
    }
    let closed = false
    let socket: WebSocket | undefined
    let reconnect: number, heartbeat: number, poll: number
    let version = -1
    let busy = false, pending = false
    const offline = () => setConnection('Offline')
    function dispose() {
      closed = true
      clearTimeout(reconnect)
      clearInterval(heartbeat)
      clearInterval(poll)
      socket?.close()
      window.removeEventListener('online', sync)
      window.removeEventListener('offline', offline)
      document.removeEventListener('visibilitychange', sync)
    }
    let session = ''
    async function sync() {
      if (closed || !session) return
      if (busy) { pending = true; return }
      busy = true
      try {
        const next: Room = await api(path, session)
        const at = performance.now()
        const items = await api(path + '/queue', session)
        if (closed || (next.playback_state?.version ?? 0) < version) return
        version = next.playback_state?.version ?? 0
        setRoom(next)
        setReceived(at)
        setQueue(items.filter((q: QueueItem) => q.status === 'queued'))
        setConnection('')
      } catch (e: any) {
        if (closed) return
        if (e.status === 401 || e.status === 403 || e.status === 404 || version < 0) {
          setError(e.message || 'Cannot connect to room')
          dispose()
        } else setConnection(navigator.onLine ? 'Reconnecting' : 'Offline')
      } finally {
        busy = false
        if (pending) { pending = false; void sync() }
      }
    }
    function connect() {
      if (closed) return
      const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/v1/' + path + '/ws')
      socket = ws
      ws.onopen = () => {
        ws.send(session)
        heartbeat = window.setInterval(() => { if (ws.readyState === 1) ws.send('ping') }, 20000)
      }
      ws.onmessage = event => { if (event.data !== 'pong') void sync() }
      ws.onclose = () => {
        clearInterval(heartbeat)
        if (!closed) reconnect = window.setTimeout(connect, 5000)
      }
    }
    // Defer until the effect survives React's development remount.
    const start = window.setTimeout(async () => {
      try {
        const auth = await api('telegram/session', '', { init_data: tg.initData })
        if (closed) return
        session = auth.token
        setUser(auth.user)
        setToken(session)
        refresh.current = sync
        window.addEventListener('online', sync)
        window.addEventListener('offline', offline)
        document.addEventListener('visibilitychange', sync)
        poll = window.setInterval(sync, 4000)
        void sync()
        if ('WebSocket' in window) {
          try { connect() }
          catch { console.info('BeatWave using room polling') }
        }
      } catch (e: any) { if (!closed) setError(e.message) }
    }, 0)
    return () => { clearTimeout(start); dispose() }
  }, [id])

  const request = (suffix: string, body?: unknown, method?: string) => api(path + suffix, token, body, method)
  return {room, user, queue, error, connection, received, refresh, request}
}
