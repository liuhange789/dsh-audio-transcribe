import { copyFile } from 'node:fs/promises';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import type { LogFn } from './types.js';

function isAscii(value: string): boolean {
  return /^[\x00-\x7F]*$/.test(value);
}

export type SafePathResult =
  | { ok: true; enginePath: string; degraded: boolean }
  | { ok: true; enginePath: string; degraded: boolean; warning: string };

export async function resolveEngineSafePath(
  audioPath: string,
  workspaceDir: string,
  log: LogFn,
): Promise<SafePathResult> {
  if (isAscii(audioPath)) {
    return { ok: true, enginePath: audioPath, degraded: false };
  }

  const suffix = randomBytes(6).toString('hex');
  const ext = path.extname(audioPath);
  const fallbackName = `audio-${suffix}${ext}`;

  if (isAscii(workspaceDir)) {
    const copyPath = path.join(workspaceDir, fallbackName);
    await copyFile(audioPath, copyPath);
    log('info', '[audio-transcribe] non-ASCII path detected, copied to ASCII-safe temp name', {
      originalPath: audioPath,
      copyPath,
    });
    return { ok: true, enginePath: copyPath, degraded: true };
  }

  log('warn', '[audio-transcribe] temp workspace is not ASCII-safe, passing original path through', {
    audioPath,
  });
  return {
    ok: true,
    enginePath: audioPath,
    degraded: true,
    warning:
      '检测到音频文件路径包含中文/特殊字符，且临时目录路径也非纯 ASCII。若转写失败，请将音频文件移动到纯英文路径后重试。',
  };
}

export { isAscii };