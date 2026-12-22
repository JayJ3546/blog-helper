// 다른 앱에 다녀오는 사이 폰이 페이지를 다시 불러와도 쓰던 내용이 남도록 합니다.
// 탭을 닫으면 지워지는 sessionStorage를 쓰고, 사진은 용량이 커서 IndexedDB에 둡니다.
import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import type { Photo } from './photos'

const PREFIX = 'blogHelper.tmp.'

export function useSticky<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = sessionStorage.getItem(PREFIX + key)
      return raw === null ? initial : (JSON.parse(raw) as T)
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      sessionStorage.setItem(PREFIX + key, JSON.stringify(value))
    } catch {
      /* 저장 공간이 없으면 화면에만 유지 */
    }
  }, [key, value])
  return [value, setValue]
}

type SavedPhoto = Omit<Photo, 'url'>
interface Entry {
  at: number
  photos: SavedPhoto[]
}
const KEEP_MS = 24 * 60 * 60 * 1000

/** 이 탭의 사진 묶음 이름. 새로고침해도 같고, 새 탭에서는 새로 만들어집니다. */
function tabId(): string {
  const k = PREFIX + 'tab'
  let id = sessionStorage.getItem(k)
  if (!id) {
    id = crypto.randomUUID()
    sessionStorage.setItem(k, id)
  }
  return id
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open('blogHelper', 1)
    r.onupgradeneeded = () => r.result.createObjectStore('photos')
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

async function loadSaved(): Promise<SavedPhoto[]> {
  const db = await openDb()
  return new Promise((res, rej) => {
    const id = tabId()
    let mine: SavedPhoto[] = []
    const tx = db.transaction('photos', 'readwrite')
    const cur = tx.objectStore('photos').openCursor()
    cur.onsuccess = () => {
      const c = cur.result
      if (!c) return
      const e = c.value as Entry
      if (c.key === id) mine = e.photos
      else if (Date.now() - e.at > KEEP_MS) c.delete() // 닫힌 탭이 남긴 오래된 사진 정리
      c.continue()
    }
    tx.oncomplete = () => {
      db.close()
      res(mine)
    }
    tx.onabort = tx.onerror = () => {
      db.close()
      rej(tx.error)
    }
  })
}

async function saveAll(photos: Photo[]) {
  const db = await openDb()
  const entry: Entry = { at: Date.now(), photos: photos.map(({ id, name, memo, blob }) => ({ id, name, memo, blob })) }
  const tx = db.transaction('photos', 'readwrite')
  if (photos.length) tx.objectStore('photos').put(entry, tabId())
  else tx.objectStore('photos').delete(tabId())
  tx.oncomplete = tx.onabort = () => db.close()
}

export function useStickyPhotos(): [Photo[], Dispatch<SetStateAction<Photo[]>>] {
  const [photos, setPhotos] = useState<Photo[]>([])
  const ready = useRef(false)

  useEffect(() => {
    let live = true
    loadSaved()
      .then((saved) => {
        if (!live) return
        ready.current = true
        if (saved.length) setPhotos((now) => [...saved.map((p) => ({ ...p, url: URL.createObjectURL(p.blob) })), ...now])
      })
      .catch(() => {
        /* IndexedDB를 못 쓰는 환경에서는 화면에만 유지 */
      })
    return () => {
      live = false
    }
  }, [])

  useEffect(() => {
    if (!ready.current) return
    // 메모를 한 글자 칠 때마다 저장하지 않도록 잠깐 모았다가 저장합니다.
    const save = () => void saveAll(photos).catch(() => {})
    const t = setTimeout(save, 300)
    const flush = () => {
      if (document.visibilityState === 'hidden') save()
    }
    document.addEventListener('visibilitychange', flush)
    return () => {
      clearTimeout(t)
      document.removeEventListener('visibilitychange', flush)
    }
  }, [photos])

  return [photos, setPhotos]
}
