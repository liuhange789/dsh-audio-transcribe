import { spawn, type ChildProcess } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { LogFn } from './types.js';

export const ENGINE_TIMEOUT_MS = 300_000;

export type EngineRunResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'timeout' | 'engine_failed' | 'engine_missing'; stderrTail: string };

function killTree(child: ChildProcess): void {
  if (child.pid === undefined || child.killed) return;
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  } else {
    try {
      child.kill('SIGTERM');
    } catch {
      // already gone
    }
    const grace = setTimeout(() => {
      try {
        child.kill('SIGKILL');
      } catch {
        // already gone
      }
    }, 2_000);
    grace.unref();
  }
}

export function runWhisper(options: {
  enginePath: string;
  modelPath: string;
  audioPath: string;
  outputPrefix: string;
  workDir: string;
  timeoutMs?: number;
  log?: LogFn;
  engineArgPrefix?: string[];
}): Promise<EngineRunResult> {
  const { enginePath, modelPath, audioPath, outputPrefix, workDir } = options;
  const timeoutMs = options.timeoutMs ?? ENGINE_TIMEOUT_MS;
  const log = options.log;
  const argPrefix = options.engineArgPrefix ?? [];

  return new Promise((resolve) => {
    let child: ChildProcess;
    try {
      child = spawn(enginePath, [...argPrefix, '-m', modelPath, '-f', audioPath, '-otxt', '-of', outputPrefix], {
        windowsHide: true,
        stdio: ['ignore', 'pipe', 'pipe'],
        cwd: workDir,
      });
    } catch (err) {
      resolve({ ok: false, reason: 'engine_failed', stderrTail: `spawn failed: ${(err as Error).message}` });
      return;
    }

    const stderrChunks: Buffer[] = [];
    child.stderr?.on('data', (chunk: Buffer) => stderrChunks.push(chunk));

    let timedOut = false;
    let settled = false;

    const finish = (result: EngineRunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(result);
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, timeoutMs);
    timer.unref();

    child.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'ENOENT') {
        finish({ ok: false, reason: 'engine_missing', stderrTail: '' });
      } else {
        finish({ ok: false, reason: 'engine_failed', stderrTail: `spawn error: ${err.message}` });
      }
    });

    child.once('exit', (code) => {
      if (timedOut) {
        finish({ ok: false, reason: 'timeout', stderrTail: '' });
        return;
      }
      if (code !== 0) {
        const stderrTail = Buffer.concat(stderrChunks).toString('utf-8').slice(-500);
        finish({ ok: false, reason: 'engine_failed', stderrTail });
        return;
      }
      const outputTxt = `${outputPrefix}.txt`;
      readFile(outputTxt, 'utf-8')
        .then((text) => {
          if (text.trim() === '') {
            finish({ ok: false, reason: 'engine_failed', stderrTail: '(empty output file)' });
            return;
          }
          finish({ ok: true, text });
        })
        .catch((err) => {
          log?.('debug', '[audio-transcribe] failed to read engine output', { outputTxt, error: (err as Error).message });
          finish({ ok: false, reason: 'engine_failed', stderrTail: `output unreadable: ${(err as Error).message}` });
        });
    });
  });
}

export function engineArgsFor(enginePath: string, modelPath: string, audioPath: string, outputPrefix: string): string[] {
  return ['-m', modelPath, '-f', audioPath, '-otxt', '-of', outputPrefix];
}

export function outputTxtPath(outputPrefix: string): string {
  return `${outputPrefix}.txt`.split(path.sep).join(path.sep);
}