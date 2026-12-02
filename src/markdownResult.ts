const PRIVACY_NOTE = '*本地转写，音频未离开本机。*';

function stripTimestampLines(text: string): string {
  const lines = text.split(/\r?\n/);
  const cleaned = lines.map((line) => line.replace(/^\[[\d:.]+\s*-->\s*[\d:.]+\]\s*/, ''));
  return cleaned.join('\n').trim();
}

export function buildMarkdownResult(transcribedText: string): string {
  const body = stripTimestampLines(transcribedText);
  return ['### 转写结果', '', '```', body, '```', '', '---', PRIVACY_NOTE].join('\n');
}

export { PRIVACY_NOTE, stripTimestampLines };