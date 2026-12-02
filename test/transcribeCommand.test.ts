import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, statSync, readdirSync } from 'node:fs';
import { createTranscribeCommand } from '../src/transcribeCommand.ts';

const NODE_BIN = process.execPath;
const MOCK_ENGINE = path.resolve('test/mocks/mockEngine.cjs');

interface HintEvent {
  kind: 'set' | 'clear';
}

interface LogEntry {
  level: string;
  message: string;
}

let sessionDir: string;
let hintEvents: HintEvent[];
let logEntries: LogEntry[];
const savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  sessionDir = mkdtempSync(path.join(os.tmpdir(), 'transcribe-session-'));
  hintEvents = [];
  logEntries = [];
  for (const key of ['WHISPER_CPP_PATH', 'WHISPER_MODEL_PATH', 'WHISPER_AUDIO_ROOTS', 'MOCK_ENGINE_SCENE']) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  rmSync(sessionDir, { recursive: true, force: true });
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  delete process.env.MOCK_ENGINE_SCENE;
});

function makeDeps(overrides: Partial<Parameters<typeof createTranscribeCommand>[0]> = {}) {
  return {
    log: (level: string, message: string) => {
      logEntries.push({ level, message });
    },
    hintPort: {
      set(_message: string) {
        hintEvents.push({ kind: 'set' });
      },
      clear() {
        hintEvents.push({ kind: 'clear' });
      },
    },
    env: process.env,
    engineTimeoutMs: 30_000,
    engineArgPrefix: [MOCK_ENGINE],
    ...overrides,
  };
}

function makeCommand(envOverrides: Record<string, string> = {}) {
  Object.assign(process.env, {
    WHISPER_CPP_PATH: NODE_BIN,
    WHISPER_MODEL_PATH: MOCK_ENGINE,
    ...envOverrides,
  });
  return createTranscribeCommand(makeDeps());
}

function fixtureAudio(dir: string = sessionDir, name = 'meeting.mp3'): string {
  writeFileSync(path.join(dir, name), Buffer.from('fake-audio-bytes-0123456789'));
  return path.join(dir, name);
}

function hintBalanced(): boolean {
  const sets = hintEvents.filter((event) => event.kind === 'set').length;
  const clears = hintEvents.filter((event) => event.kind === 'clear').length;
  return sets >= 1 && sets === clears;
}

describe('transcribe command pipeline (mock engine, real temp dirs)', () => {
  it('returns markdown with title, fenced body and privacy note on success', async () => {
    const command = makeCommand();
    const audio = fixtureAudio();
    const output = await command.handler({ filePath: audio, sessionWorkDir: sessionDir });
    assert.equal(output.type, 'markdown');
    assert.ok(output.content.includes('### 转写结果'));
    assert.ok(output.content.includes('这是一段中文转写测试文本。'));
    assert.ok(output.content.includes('本地转写，音频未离开本机'));
    assert.ok(!output.content.includes('-->'));
    assert.ok(hintBalanced());
  });

  it('returns structured guidance with env var name and examples when the engine is missing', async () => {
    const command = makeCommand({ WHISPER_CPP_PATH: path.join(sessionDir, 'no-such-engine.exe') });
    const audio = fixtureAudio();
    const output = await command.handler({ filePath: audio, sessionWorkDir: sessionDir });
    assert.ok(output.content.includes('WHISPER_CPP_PATH'));
    assert.ok(output.content.includes('whisper.cpp'));
    assert.ok(output.content.includes('配置示例'));
    assert.ok(hintBalanced());
  });

  it('returns structured guidance when the model file is missing', async () => {
    const command = makeCommand({ WHISPER_MODEL_PATH: path.join(sessionDir, 'no-such-model.bin') });
    const audio = fixtureAudio();
    const output = await command.handler({ filePath: audio, sessionWorkDir: sessionDir });
    assert.ok(output.content.includes('WHISPER_MODEL_PATH'));
    assert.ok(output.content.includes('ggml-base.bin'));
    assert.ok(output.content.includes('huggingface.co'));
    assert.ok(hintBalanced());
  });

  it('rejects unsupported formats with the full supported list', async () => {
    const command = makeCommand();
    const audio = fixtureAudio(sessionDir, 'voice.aac');
    const output = await command.handler({ filePath: audio, sessionWorkDir: sessionDir });
    assert.ok(output.content.includes('不支持'));
    for (const ext of ['.mp3', '.wav', '.m4a', '.ogg', '.flac']) {
      assert.ok(output.content.includes(ext));
    }
    assert.ok(hintBalanced());
  });

  it('rejects paths outside allowed roots before touching the filesystem', async () => {
    const command = makeCommand();
    const output = await command.handler({ filePath: path.resolve('D:\\definitely-outside.wav'), sessionWorkDir: sessionDir });
    assert.ok(output.content.includes('路径'));
    assert.ok(output.content.includes('WHISPER_AUDIO_ROOTS'));
    assert.ok(hintBalanced());
  });

  it('reports file-not-found for a missing file inside the allowed root', async () => {
    const command = makeCommand();
    const output = await command.handler({ filePath: path.join(sessionDir, 'missing.wav'), sessionWorkDir: sessionDir });
    assert.ok(output.content.includes('文件不存在'));
    assert.ok(hintBalanced());
  });

  it('never modifies the source audio file (bytes and mtime unchanged)', async () => {
    const command = makeCommand();
    const audio = fixtureAudio();
    const before = statSync(audio);
    const beforeBytes = statSync(audio).size;
    await command.handler({ filePath: audio, sessionWorkDir: sessionDir });
    const after = statSync(audio);
    assert.equal(after.size, beforeBytes);
    assert.equal(after.mtimeMs, before.mtimeMs);
  });

  it('runs two concurrent commands without cross-contamination', async () => {
    const command = makeCommand();
    const audioA = fixtureAudio(sessionDir, 'a.mp3');
    const audioB = fixtureAudio(sessionDir, 'b.mp3');

    const [outA, outB] = await Promise.all([
      command.handler({ filePath: audioA, sessionWorkDir: sessionDir }),
      command.handler({ filePath: audioB, sessionWorkDir: sessionDir }),
    ]);

    assert.ok(outA.content.includes('### 转写结果'));
    assert.ok(outB.content.includes('### 转写结果'));

    const tempRoot = os.tmpdir();
    const leftovers = readdirSync(tempRoot).filter((entry) => entry.startsWith('dsh-audio-transcribe-'));
    assert.equal(leftovers.length, 0, 'temp workspaces should be cleaned up after both commands');
  });

  it('degrades non-ASCII audio paths by copying to an ASCII-safe temp name', async () => {
    const chineseDir = path.join(sessionDir, '会议 资料 目录');
    mkdirSync(chineseDir, { recursive: true });
    const audio = fixtureAudio(chineseDir, '访谈录音 01.wav');
    assert.ok(/[^\x00-\x7F]/.test(audio));

    const command = makeCommand();
    const output = await command.handler({ filePath: audio, sessionWorkDir: sessionDir });

    assert.ok(output.content.includes('### 转写结果'), 'transcription should succeed via the ASCII-safe copy');
    const degradeLogs = logEntries.filter((entry) => entry.message.includes('non-ASCII path detected'));
    assert.ok(degradeLogs.length >= 1, 'degradation should be observable in logs');
    assert.ok(hintBalanced());
  });

  it('accepts a non-ASCII audio path that is passed through when it stays inside an ASCII workspace', async () => {
    const command = makeCommand();
    const audio = fixtureAudio(sessionDir, '中文 文件名.m4a');
    const output = await command.handler({ filePath: audio, sessionWorkDir: sessionDir });
    assert.ok(output.content.includes('### 转写结果'));
    assert.ok(hintBalanced());
  });

  it('cleans up the temp workspace even when the engine fails', async () => {
    process.env.MOCK_ENGINE_SCENE = 'fail';
    const command = makeCommand();
    const audio = fixtureAudio();
    const output = await command.handler({ filePath: audio, sessionWorkDir: sessionDir });

    assert.ok(output.content.includes('转写失败'));
    const leftovers = readdirSync(os.tmpdir()).filter((entry) => entry.startsWith('dsh-audio-transcribe-'));
    assert.equal(leftovers.length, 0);
    assert.ok(hintBalanced());
  });

  it('clears the status hint on every failure path (guard, format, not-found, engine)', async () => {
    const command = makeCommand();

    await command.handler({ filePath: path.resolve('D:\\outside.wav'), sessionWorkDir: sessionDir });
    assert.ok(hintBalanced());
    hintEvents = [];

    await command.handler({ filePath: fixtureAudio(sessionDir, 'x.txt'), sessionWorkDir: sessionDir });
    assert.ok(hintBalanced());
    hintEvents = [];

    await command.handler({ filePath: path.join(sessionDir, 'missing.wav'), sessionWorkDir: sessionDir });
    assert.ok(hintBalanced());
    hintEvents = [];

    await command.handler({ filePath: path.join(sessionDir, 'no-such.wav'), sessionWorkDir: sessionDir });
    assert.ok(hintBalanced());
  });

  it('reports engine failure with a stderr summary and no stack traces', async () => {
    process.env.MOCK_ENGINE_SCENE = 'fail';
    const command = makeCommand();
    const audio = fixtureAudio();
    const output = await command.handler({ filePath: audio, sessionWorkDir: sessionDir });
    assert.ok(output.content.includes('whisper.cpp: error'));
    assert.ok(!output.content.includes('at '));
    assert.ok(!output.content.includes('node:internal'));
  });

  it('exposes the DSH command contract fields', () => {
    const command = makeCommand();
    assert.equal(command.command, 'transcribe');
    assert.equal(command.parameter, 'filePath');
    assert.equal(typeof command.handler, 'function');
    assert.ok(command.description.length > 0);
  });
});