import { useCallback, useRef, useState } from 'react'
import { errorMessage } from './ai'

/** AI 호출 한 번의 상태(진행 중/오류)를 관리하고, 연타나 화면 전환을 안전하게 처리합니다. */
export function useTask() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const running = useRef(false)

  const run = useCallback(async <T,>(fn: () => Promise<T>): Promise<T | undefined> => {
    if (running.current) return undefined
    running.current = true
    setBusy(true)
    setError(null)
    try {
      return await fn()
    } catch (e) {
      setError(errorMessage(e))
      return undefined
    } finally {
      running.current = false
      setBusy(false)
    }
  }, [])

  return { busy, error, run, clearError: () => setError(null) }
}
