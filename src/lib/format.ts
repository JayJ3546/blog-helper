// 코드가 정하는 "답변 형식"입니다.
// 프롬프트 파일(prompts/*.md)의 출력 형식 지시와 부딪히면, 화면이 깨지지 않도록 이 형식을 우선합니다.
// AI가 형식을 어겨도 화면은 깨지지 않고, 받은 글 전체를 그대로 보여줍니다.

export function extractTag(text: string, tag: string): string | null {
  const m = text.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))
  if (m) return m[1].trim()
  // 닫는 태그가 없을 때(답이 중간에 잘린 경우)에도 최대한 살립니다.
  const open = text.indexOf(`<${tag}>`)
  if (open >= 0) return text.slice(open + tag.length + 2).trim() || null
  return null
}

export function extractAll(text: string, tag: string): string[] {
  const out: string[] = []
  const re = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g')
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) out.push(m[1].trim())
  return out
}

/** 태그 줄을 빼고 남은 설명만 돌려줍니다. */
export function outsideTags(text: string, tags: string[]): string {
  let t = text
  for (const tag of tags) t = t.replace(new RegExp(`<${tag}>[\\s\\S]*?(</${tag}>|$)`, 'g'), '')
  return t.trim()
}

export function toList(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-*•·]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
}

const COMMON = `[화면 표시용 형식 규칙 — 위 지침과 충돌하면 이 규칙이 우선합니다]
- 답은 화면에 일반 글자로 그대로 표시됩니다. 표, 코드 블록(\`\`\`), 마크다운 제목(#)은 쓰지 마세요. 목록은 "- " 또는 "1. "로 쓰세요.
- 아래에 정해진 태그 이름은 글자 하나도 바꾸지 말고 그대로 쓰세요.`

export const FORMAT = {
  voice: `${COMMON}
- 완성한 말투 가이드 전체를 <말투가이드> 와 </말투가이드> 태그 사이에 넣으세요.
- 태그 밖에는 하고 싶은 말이 있을 때만 한두 줄로 쓰세요.`,

  interview: `${COMMON}
- 질문을 이어가는 동안에는 태그를 쓰지 말고, 한 번에 질문 하나만 하세요. 질문의 개수와 내용은 위 지침을 따르세요.
- 위 지침대로 질문을 모두 마쳤거나 사용자가 그만하자고 하면, 지금까지의 답을 모은 최종 작성 규칙을 <작성규칙> 과 </작성규칙> 태그 사이에 번호 목록으로 넣으세요. 이때는 질문을 더 하지 마세요.
- 이미 저장된 규칙이 있다면 그 내용을 반영해 하나의 완성된 목록으로 합치세요.`,

  write: `${COMMON}
- 블로그 초안 전체를 <초안> 과 </초안> 태그 사이에 넣으세요. 첫 줄은 제목으로 쓰세요.
- 사용자가 직접 확인해야 할 항목(사실 확인, 빠진 정보, 사진 위치 등)은 <확인필요> 와 </확인필요> 태그 사이에 한 줄에 하나씩 "- "로 쓰세요. 없으면 "- 없음"이라고 쓰세요.
- 두 태그 밖에는 아무것도 쓰지 마세요.`,

  split: `${COMMON}
- 먼저 포인트 배분을 <포인트배분> 과 </포인트배분> 태그 사이에 쓰세요. 포인트마다 한 줄씩 "번호. 내용 → 릴스/클립/쓰레드/블로그"로 쓰세요.
- 릴스(대본과 캡션)는 <릴스> 와 </릴스> 사이에, 클립 캡션은 <클립> 과 </클립> 사이에, 쓰레드 글은 <쓰레드> 와 </쓰레드> 사이에, 블로그 글은 <블로그> 와 </블로그> 사이에 넣으세요. 블로그 첫 줄은 제목, 마지막에 검색 키워드 후보를 한 줄로 쓰세요.
- 사용자가 직접 확인해야 할 항목은 <확인필요> 와 </확인필요> 사이에 한 줄에 하나씩 "- "로 쓰세요. 없으면 "- 없음"이라고 쓰세요.
- 다섯 태그 밖에는 아무것도 쓰지 마세요.`,

  update: `${COMMON}
- 제안 하나마다 아래 모양의 블록 하나로 쓰세요. 제안이 여러 개면 블록을 여러 개 쓰세요.
<수정안>
<제목>제안을 한 줄로 요약</제목>
<이유>초안과 최종본의 어떤 차이에서 나왔는지</이유>
<기존>고치려는 기존 규칙 문장을 한 글자도 바꾸지 말고 그대로. 새로 추가하는 규칙이면 비워 두세요</기존>
<변경>새 규칙 문장 또는 고친 규칙 문장</변경>
</수정안>
- 블록 밖에는 아무것도 쓰지 마세요. 제안할 게 없으면 <수정안> 없이 이유만 한두 줄로 쓰세요.`,
}
