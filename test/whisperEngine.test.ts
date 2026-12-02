import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { runWhisper } from '../src/whisperEngine.ts';

const NODE_BIN = process.execPath;
const MOCK_ENGINE = path.resolve('test/mocks/mockEngine.cjs');
const quietLog = () => {};

let workDir: string;

beforeEach(() => {
  workDir = mkdtempSync(path.join(os.tmpdir(), 'whisper-engine-test-'));
});

afterEach(() => {
  rmSync(workDir, { recursive: true, force: true });
  delete process.env.MOCK_ENGINE_SCENE;
});

function fixtureAudio(name = 'audio.mp3'): string {
  const file = path.join(workDir, name);
  writeFileSync(file, Buffer.from('fake-audio-bytes'));
  return file;
}

describe('runWhisper with mock engine', () => {
  it('returns the transcribed Chinese text with argv passed as array (no shell)', async () => {
    process.env.MOCK_ENGINE_SCENE = 'ok';
    const audio = fixtureAudio();
    const result = await runWhisper({
      enginePath: NODE_BIN,
      engineArgPrefix: [MOCK_ENGINE],
      modelPath: MOCK_ENGINE,
      audioPath: audio,
      outputPrefix: path.join(workDir, 'output'),
      workDir,
      log: quietLog,
    });
    assert.ok(result.ok, `engine should succeed: ${result.ok ? '' : result.stderrTail}`);
    if (!result.ok) return;
    assert.ok(result.text.includes('这是一段中文转写测试文本。'));
    assert.ok(result.text.includes('第二行内容包含空格 与标点。'));
  });

  it('passes space-containing paths as a single array element (no word splitting)', async () => {
    process.env.MOCK_ENGINE_SCENE = 'ok';
    const audio = fixtureAudio('会议 录音 2026.m4a');
    const result = await runWhisper({
      enginePath: NODE_BIN,
      engineArgPrefix: [MOCK_ENGINE],
      modelPath: MOCK_ENGINE,
      audioPath: audio,
      outputPrefix: path.join(workDir, 'output'),
      workDir,
      log: quietLog,
    });
    assert.ok(result.ok);
  });

  it('times out and terminates the engine process after the timeout window', async () => {
    process.env.MOCK_ENGINE_SCENE = 'slow';
    const audio = fixtureAudio();
    const start = Date.now();
    const result = await runWhisper({
      enginePath: NODE_BIN,
      engineArgPrefix: [MOCK_ENGINE],
      modelPath: MOCK_ENGINE,
      audioPath: audio,
      outputPrefix: path.join(workDir, 'output'),
      workDir,
      timeoutMs: 1_500,
      log: quietLog,
    });
    const elapsed = Date.now() - start;
    assert.ok(!result.ok);
    if (result.ok) return;
    assert.equal(result.reason, 'timeout');
    assert.ok(elapsed < 60_000, `timeout should resolve promptly, took ${elapsed}ms`);
  });

  it('reports engine_failed with a stderr tail on non-zero exit', async () => {
    process.env.MOCK_ENGINE_SCENE = 'fail';
    const audio = fixtureAudio();
    const result = await runWhisper({
      enginePath: NODE_BIN,
      engineArgPrefix: [MOCK_ENGINE],
      modelPath: MOCK_ENGINE,
      audioPath: audio,
      outputPrefix: path.join(workDir, 'output'),
      workDir,
      log: quietLog,
    });
    assert.ok(!result.ok);
    if (result.ok) return;
    assert.equal(result.reason, 'engine_failed');
    assert.ok(result.stderrTail.includes('whisper.cpp: error'));
  });

  it('treats an empty output file as engine_failed', async () => {
    process.env.MOCK_ENGINE_SCENE = 'empty';
    const audio = fixtureAudio();
    const result = await runWhisper({
      enginePath: NODE_BIN,
      engineArgPrefix: [MOCK_ENGINE],
      modelPath: MOCK_ENGINE,
      audioPath: audio,
      outputPrefix: path.join(workDir, 'output'),
      workDir,
      log: quietLog,
    });
    assert.ok(!result.ok);
    if (result.ok) return;
    assert.equal(result.reason, 'engine_failed');
  });

  it('maps spawn ENOENT to engine_missing', async () => {
    const audio = fixtureAudio();
    const result = await runWhisper({
      enginePath: path.join(workDir, 'definitely-missing-engine.exe'),
      modelPath: MOCK_ENGINE,
      audioPath: audio,
      outputPrefix: path.join(workDir, 'output'),
      workDir,
      log: quietLog,
    });
    assert.ok(!result.ok);
    if (result.ok) return;
    assert.equal(result.reason, 'engine_missing');
  });
});