import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchLogs, type LogFilters, type RequestLogEntry } from '../../shared/api'

export function useLogStream(initialFilters: LogFilters) {
  const [entries, setEntries] = useState<RequestLogEntry[]>([])
  const [filters, setFilters] = useState<LogFilters>(initialFilters)
  const [paused, setPaused] = useState(false)
  const [connected, setConnected] = useState(false)
  const [reconnectKey, setReconnectKey] = useState(0)
  const esRef = useRef<EventSource | null>(null)
  const pendingRef = useRef<RequestLogEntry[]>([])

  // Refetch na montagem e a cada mudança de filtro; a captura continua rodando no servidor.
  // O setState acontece num callback de promise (assíncrono), não síncrono no corpo do efeito.
  useEffect(() => {
    let active = true
    void fetchLogs(filters).then((data) => {
      if (active) setEntries(data)
    })
    return () => {
      active = false
    }
  }, [filters])

  const load = useCallback(async () => {
    const data = await fetchLogs(filters)
    setEntries(data)
  }, [filters])

  // SSE: abre/reabre ao montar, ao alternar a pausa ou sempre que a conexão cai.
  useEffect(() => {
    const es = new EventSource('/_panel/stream')
    esRef.current = es
    es.onopen = () => setConnected(true)
    es.onerror = () => {
      setConnected(false)
      es.close()
      esRef.current = null
      setReconnectKey((key) => key + 1) // re-run deste effect -> novo EventSource
    }
    es.addEventListener('log', (event) => {
      try {
        const msg = JSON.parse(typeof event.data === 'string' ? event.data : '')
        if (msg.type !== 'log') return
        if (Array.isArray(msg.entries)) {
          setEntries(msg.entries)
          return
        }
        const entry = msg.entry as RequestLogEntry | undefined
        if (!entry) return
        if (paused) {
          // Congela a tela: acumula sem renderizar, para não perder as linhas ao retomar.
          pendingRef.current = [entry, ...pendingRef.current].slice(0, 100)
          return
        }
        setEntries((cur: RequestLogEntry[]) => {
          const next = [entry, ...cur].slice(0, 100)
          return next
        })
      } catch {
        // ignora mensagens malformadas
      }
    })
    return () => {
      es.close()
      esRef.current = null
    }
  }, [paused, reconnectKey])

  const pause = useCallback(() => setPaused(true), [])
  const resume = useCallback(() => {
    setPaused(false)
    pendingRef.current = []
    void load() // retomando, busca do servidor traz as linhas perdidas enquanto esteve pausado
  }, [load])

  return { entries, filters, setFilters, paused, connected, pause, resume }
}
