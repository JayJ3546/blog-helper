import { getPrompt } from './prompts'

export type Target = 'gemini' | 'claude' | 'chatgpt'

// 채팅 화면에서 쓰는 지침이라 태그 대신 사람이 읽는 순서로 답하게 합니다.
const CHAT_FORMAT = `[답변 방식]
- 사용자가 주제, 겪은 일·핵심 내용(메모), 사진 메모를 주면 블로그 초안을 씁니다.
- 먼저 초안을 쓰고(첫 줄은 제목), 그 아래에 "확인 필요" 목록을 한 줄에 하나씩 "- "로 씁니다. 없으면 "- 없음".
- 사용자가 준 정보에 없는 사실은 지어내지 말고 [확인필요]로 표시합니다.
- 표와 코드 블록은 쓰지 않습니다.`

export function buildInstruction(voiceGuide: string, rules: string): string {
  return [
    getPrompt(3),
    `[내 말투 가이드]\n${voiceGuide.trim() || '(아직 없음)'}`,
    `[내 작성 규칙]\n${rules.trim() || '(아직 없음)'}`,
    CHAT_FORMAT,
  ].join('\n\n')
}

export const TARGETS: Record<Target, { label: string; sub: string; steps: string[]; wrap: (body: string) => string; file: string }> = {
  gemini: {
    label: 'Gemini Gem',
    sub: '구독 없이 링크로 쓰기 좋아요',
    steps: [
      'gemini.google.com 에 로그인해서 Gem을 새로 만드는 화면을 열어요.',
      '이름을 정하고, 아래 지침 전체를 Gem의 "지침" 칸에 붙여넣어요.',
      '저장한 뒤 Gem을 열어 주제·메모·사진 메모를 보내면 초안이 나와요.',
      'Gem 공유 링크는 다시 퍼질 수 있어요. 무료로 나눌 때만 쓰고, 유료로 팔 땐 파일로 주세요.',
    ],
    wrap: (b) => b,
    file: 'gemini-gem-지침.txt',
  },
  claude: {
    label: 'Claude 프로젝트',
    sub: '프로젝트에 붙여넣어 쓰기',
    steps: [
      'Claude에서 새 프로젝트를 만들어요.',
      '프로젝트 지침 칸에 아래 지침 전체를 붙여넣어요.',
      '그 프로젝트 안에서 새 대화를 열고 주제·메모·사진 메모를 보내요.',
      '무료 플랜은 사용량 제한이 있어서 긴 대화는 중간에 막힐 수 있어요.',
    ],
    wrap: (b) => b,
    file: 'claude-프로젝트-지침.txt',
  },
  chatgpt: {
    label: 'ChatGPT 채팅',
    sub: '새 채팅 첫 메시지로 붙여넣기',
    steps: [
      '개인 계정에서는 나만의 GPT를 새로 만들 수 없어서, 새 채팅을 열어 첫 메시지로 붙여넣어요.',
      'ChatGPT가 "준비됐어요"라고 답하면 같은 채팅에서 주제·메모·사진 메모를 보내요.',
      '채팅이 길어져 지침을 잊는 것 같으면 새 채팅을 열고 다시 붙여넣어요.',
    ],
    wrap: (b) => `아래 지침을 지켜서 앞으로 블로그 초안을 써 주세요. 이해했으면 "준비됐어요"라고만 답해 주세요.\n\n${b}`,
    file: 'chatgpt-첫메시지.txt',
  },
}

export function buildKit(target: Target, voiceGuide: string, rules: string) {
  const t = TARGETS[target]
  const paste = t.wrap(buildInstruction(voiceGuide, rules))
  const file = `[${t.label} 사용법]\n${t.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\n----- 아래부터 붙여넣기 -----\n\n${paste}\n`
  return { paste, file }
}
