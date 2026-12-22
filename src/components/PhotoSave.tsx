import { useState } from 'react'
import { downloadPhotoZip, SAVE_BATCH, saveMode, savePhotos, type Photo } from '../lib/photos'
import { CopyButton, Notice } from './Common'

export default function PhotoSave({ photos, text }: { photos: Photo[]; text: string }) {
  const [mode] = useState(saveMode)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  // 저장한 묶음을 사진 id로 기억해서, 사진이나 순서가 바뀌면 다시 저장하도록 표시합니다.
  const [saved, setSaved] = useState<string[]>([])

  const starts = Array.from({ length: Math.ceil(photos.length / SAVE_BATCH) }, (_, i) => i * SAVE_BATCH)
  const keyOf = (start: number) => photos.slice(start, start + SAVE_BATCH).map((p) => p.id).join()

  const run = async (fn: () => Promise<boolean | void>, key?: string) => {
    setErr(null)
    setBusy(true)
    try {
      const ok = await fn()
      if (ok && key) setSaved((s) => [...s, key])
    } catch (e) {
      setErr(e instanceof Error ? e.message : '사진을 저장하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card">
      <b>네이버 블로그에 올리기</b>
      <ol style={{ paddingLeft: 20, margin: '10px 0' }}>
        <li>
          {mode === 'share' && '사진을 저장해요. 창이 뜨면 "이미지 저장"을 누르세요.'}
          {mode === 'files' && '사진을 저장해요. 갤러리의 다운로드 앨범에 들어가요.'}
          {mode === 'zip' && '사진을 내려받아 압축을 풀어요.'}
          <div className="row">
            {mode === 'zip' ? (
              <button className="btn" disabled={busy} onClick={() => run(() => downloadPhotoZip(photos))}>사진 순서대로 내려받기 (zip)</button>
            ) : (
              starts.map((s) => {
                const done = saved.includes(keyOf(s))
                const end = Math.min(s + SAVE_BATCH, photos.length)
                return (
                  <button key={s} className={done ? 'btn ghost' : 'btn'} disabled={busy} onClick={() => run(() => savePhotos(photos, s, mode), keyOf(s))}>
                    {starts.length > 1 ? `사진 ${s + 1}~${end} 저장` : '사진 모두 저장'}{done ? ' ✓' : ''}
                  </button>
                )
              })
            )}
          </div>
        </li>
        <li style={{ marginTop: 14 }}>
          글을 복사해서 네이버 글쓰기에 붙여넣어요.
          <div className="row"><CopyButton text={text} label="글 전체 복사" /></div>
        </li>
        <li style={{ marginTop: 14 }}>[사진1], [사진2] 자리마다 사진을 넣고, 그 글자는 지워요.</li>
      </ol>
      {err && <Notice kind="err">{err}</Notice>}
      {mode !== 'zip' && (
        <>
          <p className="muted" style={{ margin: 0 }}>다른 앱에 오래 다녀오면 올린 사진이 사라질 수 있어요. 사진부터 저장하고 넘어가세요.</p>
          <div className="row"><button className="btn plain" disabled={busy} onClick={() => run(() => downloadPhotoZip(photos))}>zip으로 내려받기</button></div>
        </>
      )}
    </div>
  )
}
