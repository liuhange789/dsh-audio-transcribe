import { access, stat } from 'node:fs/promises';
import path from 'node:path';
import { buildEngineMissingMessage, buildModelMissingMessage } from './errors.js';
import type { TranscribeEnvConfig } from './types.js';

export type ProbeResult =
  | { ready: true }
  | { ready: false; reason: 'engine_missing' | 'model_missing'; message: string };

async function pathExists(target: string): Promise<boolean> {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

async function isFile(target: string): Promise<boolean> {
  try {
    const info = await stat(target);
    return info.isFile();
  } catch {
    return false;
  }
}

function isWindows(): boolean {
  return process.platform === 'win32';
}

function windowsPathLookup(executable: string): string[] {
  const pathExt = (process.env.PATHEXT ?? '.EXE;.CMD;.BAT;.COM').split(';').filter((ext) => ext !== '');
  const dirs = (process.env.PATH ?? '').split(';').filter((entry) => entry !== '');
  const candidates: string[] = [executable];
  for (const dir of dirs) {
    if (dir === '') continue;
    candidates.push(`${dir}\\${executable}`);
    for (const ext of pathExt) {
      candidates.push(`${dir}\\${executable}${ext.toLowerCase()}`);
    }
  }
  return candidates;
}

export async function probeEngine(config: TranscribeEnvConfig, sessionWorkDir: string): Promise<ProbeResult> {
  const enginePath = config.enginePath;

  if (config.enginePathExplicit) {
    if (!(await pathExists(enginePath))) {
      return { ready: false, reason: 'engine_missing', message: buildEngineMissingMessage() };
    }
  } else if (isWindows()) {
    const found = await Promise.all(windowsPathLookup(enginePath).map((candidate) => pathExists(candidate)));
    if (!found.some((exists) => exists)) {
      return { ready: false, reason: 'engine_missing', message: buildEngineMissingMessage() };
    }
  } else {
    const dirs = (process.env.PATH ?? '').split(':').filter((entry) => entry !== '');
    const candidates = [enginePath, ...dirs.map((dir) => `${dir}/${enginePath}`)];
    const found = await Promise.all(candidates.map((candidate) => pathExists(candidate)));
    if (!found.some((exists) => exists)) {
      return { ready: false, reason: 'engine_missing', message: buildEngineMissingMessage() };
    }
  }

  const modelPath = path.resolve(sessionWorkDir, config.modelPath);
  if (!(await isFile(modelPath))) {
    return { ready: false, reason: 'model_missing', message: buildModelMissingMessage(config.modelPath) };
  }

  return { ready: true };
}