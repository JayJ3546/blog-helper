// 사진은 이 브라우저 안에서만 다룹니다. AI에게는 사진 파일이 아니라 "메모"만 보내요.
import { zipSync } from 'fflate'

export interface Photo {
  id: string
  name: string
  memo: string
  blob: Blob
  url: string
}

export const MAX_PHOTOS = 30
const MAX_SIDE = 1440 // 블로그 업로드에 알맞은 크기로 줄여서 메모리와 용량을 아낍니다

export async function loadPhoto(file: File): Promise<Photo> {
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error(`"${file.name}" 사진을 열 수 없어요. (HEIC 등 브라우저가 못 여는 형식일 수 있어요. JPG·PNG로 바꿔 올려 주세요.)`)
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', 0.85))
  if (!blob) throw new Error(`"${file.name}" 사진을 처리하지 못했어요.`)
  return { id: crypto.randomUUID(), name: file.name, memo: '', blob, url: URL.createObjectURL(blob) }
}

const safe = (s: string) => s.replace(/[\\/:*?"<>|\n\r]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 14)

export function photoFileName(i: number, memo: string): string {
  const n = String(i + 1).padStart(2, '0')
  const m = safe(memo)
  return m ? `${n}_${m}.jpg` : `${n}.jpg`
}

/** 순서 번호가 붙은 사진들과 배치표(글의 [사진N] 표시와 같은 번호)를 zip 하나로 묶어 내려받습니다. */
export async function downloadPhotoZip(photos: Photo[]) {
  const files: Record<string, Uint8Array> = {}
  const lines: string[] = ['[사진 배치표] 글 안의 [사진N] 표시와 번호가 같아요.', '']
  for (let i = 0; i < photos.length; i++) {
    const name = photoFileName(i, photos[i].memo)
    files[name] = new Uint8Array(await photos[i].blob.arrayBuffer())
    lines.push(`[사진${i + 1}] ${name} — ${photos[i].memo.trim() || '(메모 없음)'}`)
  }
  files['00_배치표.txt'] = new TextEncoder().encode(lines.join('\n') + '\n')
  const zip = zipSync(files, { level: 0 }) // JPG는 이미 압축돼 있어서 묶기만 합니다
  const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'blog-photos.zip'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

/** AI에게 보낼 사진 목록. 사진 내용은 AI가 볼 수 없으니, 메모에 없는 내용을 지어내지 못하게 안내합니다. */
export function photoPrompt(photos: Photo[]): string {
  const list = photos.map((p, i) => `[사진${i + 1}] ${p.memo.trim() || '(메모 없음)'}`).join('\n')
  return `사진 목록(촬영·업로드 순서 그대로):\n${list}`
}

export const PHOTO_FORMAT = `- 사용자가 사진 목록을 줬습니다. 사진은 직접 볼 수 없으니, 각 사진의 내용은 사용자가 적은 메모에 있는 것만 쓰고 메모에 없는 장면·사물·분위기를 지어내지 마세요. 메모가 없는 사진은 설명 없이 위치만 잡으세요.
- 블로그 글 본문에서 사진이 들어갈 자리에 "[사진1]"처럼 번호만 적은 줄을 따로 쓰세요. 모든 사진을 한 번씩, 번호 순서대로 쓰고, 사진 앞뒤 문단은 그 사진의 메모와 어울리게 쓰세요. 사진 설명 문장은 사진 줄 바로 아래에 이어 쓰세요. 릴스·클립·쓰레드에는 [사진N] 표시를 쓰지 마세요.`
