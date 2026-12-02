import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import type { LogFn, TempWorkspace } from './types.js';

export async function createTempWorkspace(log: LogFn): Promise<TempWorkspace> {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-audio-transcribe-'));
  return {
    dir,
    outputPrefix: path.join(dir, 'output'),
    async cleanup() {
      try {
        await rm(dir, { recursive: true, force: true });
      } catch (err) {
        log('debug', '[audio-transcribe] temp workspace cleanup failed silently', {
          dir,
          error: (err as Error).message,
        });
      }
    },
  };
}