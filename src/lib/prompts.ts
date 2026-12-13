// prompts 폴더의 .md 파일을 읽어옵니다. 파일 내용만 바꿔도 앱에 바로 반영돼요.
const files = import.meta.glob('../../prompts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>

export type PromptId = 1 | 2 | 3 | 4 | 5

export function getPrompt(id: PromptId): string {
  const hit = Object.entries(files).find(([path]) => {
    const name = path.split('/').pop() ?? ''
    return name.startsWith(`${id}-`)
  })
  if (!hit) return ''
  // <!-- 주석 --> 은 AI에게 보내지 않습니다.
  return hit[1].replace(/<!--[\s\S]*?-->/g, '').trim()
}
