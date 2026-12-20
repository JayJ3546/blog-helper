import { useRef, useState } from 'react'
import { loadPhoto, MAX_PHOTOS, type Photo } from '../lib/photos'
import { Notice } from './Common'

export default function PhotoTray({ photos, setPhotos }: { photos: Photo[]; setPhotos: (fn: (p: Photo[]) => Photo[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [err, setErr] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const add = async (list: FileList | null) => {
    if (!list?.length) return
    setErr(null)
    setLoading(true)
    const room = MAX_PHOTOS - photos.length
    const files = Array.from(list).slice(0, room)
    const errors: string[] = []
    if (list.length > room) errors.push(`사진은 최대 ${MAX_PHOTOS}장까지예요. 앞의 ${room}장만 올렸어요.`)
    const done: Photo[] = []
    for (const f of files) {
      try {
        done.push(await loadPhoto(f))
      } catch (e) {
        errors.push(e instanceof Error ? e.message : '사진을 올리지 못했어요.')
      }
    }
    setPhotos((p) => [...p, ...done])
    setErr(errors.join('\n') || null)
    setLoading(false)
    if (fileRef.current) fileRef.current.value = ''
  }

  const move = (i: number, d: -1 | 1) =>
    setPhotos((p) => {
      const j = i + d
      if (j < 0 || j >= p.length) return p
      const n = [...p]
      ;[n[i], n[j]] = [n[j], n[i]]
      return n
    })
  const remove = (i: number) =>
    setPhotos((p) => {
      URL.revokeObjectURL(p[i].url)
      return p.filter((_, k) => k !== i)
    })
  const memo = (i: number, v: string) => setPhotos((p) => p.map((x, k) => (k === i ? { ...x, memo: v } : x)))

  return (
    <div className="field">
      <b style={{ display: "block" }}>사진 (선택)</b>
      <span className="hint">폰 사진을 올리고 한 줄씩 메모를 달아 주세요. 사진은 이 기기 안에서만 처리되고 AI에는 메모만 보내요. 글 안의 사진 순서는 아래 순서를 따라요.</span>
      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => add(e.target.files)} />
      <div className="row">
        <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()} disabled={loading || photos.length >= MAX_PHOTOS}>
          {loading ? '사진 줄이는 중…' : '사진 올리기'}
        </button>
        {photos.length > 0 && <span className="muted">{photos.length}장</span>}
      </div>
      {photos.length > 20 && <Notice kind="warn">사진이 20장을 넘으면 글이 길어지고 AI 사용량도 늘어요. 비슷한 컷은 줄이는 걸 추천해요.</Notice>}
      {err && <Notice kind="err">{err}</Notice>}
      <ol className="photos">
        {photos.map((p, i) => (
          <li key={p.id}>
            <img src={p.url} alt={`사진 ${i + 1}`} />
            <div className="photo-body">
              <span className="muted">사진{i + 1}</span>
              <input type="text" value={p.memo} onChange={(e) => memo(i, e.target.value)} placeholder="한 줄 메모 (예: 소금빵 단면)" />
              <div className="photo-btns">
                <button type="button" className="btn plain" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`사진${i + 1} 위로`}>위로</button>
                <button type="button" className="btn plain" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label={`사진${i + 1} 아래로`}>아래로</button>
                <button type="button" className="btn plain" onClick={() => remove(i)} aria-label={`사진${i + 1} 빼기`}>빼기</button>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
