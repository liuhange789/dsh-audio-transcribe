import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resolveTranscribeConfig } from '../src/envConfig.ts';

const KEYS = ['WHISPER_CPP_PATH', 'WHISPER_MODEL_PATH', 'WHISPER_AUDIO_ROOTS'];
const saved: Record<string, string | undefined> = {};
for (const key of KEYS) saved[key] = process.env[key];

afterEach(() => {
  for (const key of KEYS) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
});

describe('resolveTranscribeConfig', () => {
  it('falls back to defaults when no env vars are set', () => {
    for (const key of KEYS) delete process.env[key];
    const config = resolveTranscribeConfig(process.env);
    assert.equal(config.enginePath, 'whisper');
    assert.equal(config.enginePathExplicit, false);
    assert.equal(config.modelPath, './models/ggml-base.bin');
    assert.deepEqual(config.audioRoots, []);
  });

  it('passes through non-ASCII model path verbatim', () => {
    const unicodePath = 'D:\\模型\\ggml-base.bin';
    process.env.WHISPER_MODEL_PATH = unicodePath;
    const config = resolveTranscribeConfig(process.env);
    assert.equal(config.modelPath, unicodePath);
  });

  it('passes through non-ASCII engine path verbatim', () => {
    const unicodePath = 'D:\\程序\\whisper-cli.exe';
    process.env.WHISPER_CPP_PATH = unicodePath;
    const config = resolveTranscribeConfig(process.env);
    assert.equal(config.enginePath, unicodePath);
    assert.equal(config.enginePathExplicit, true);
  });

  it('treats empty strings as unset', () => {
    process.env.WHISPER_CPP_PATH = '';
    process.env.WHISPER_MODEL_PATH = '';
    process.env.WHISPER_AUDIO_ROOTS = '';
    const config = resolveTranscribeConfig(process.env);
    assert.equal(config.enginePath, 'whisper');
    assert.equal(config.enginePathExplicit, false);
    assert.equal(config.modelPath, './models/ggml-base.bin');
    assert.deepEqual(config.audioRoots, []);
  });

  it('splits WHISPER_AUDIO_ROOTS by semicolon into an array', () => {
    process.env.WHISPER_AUDIO_ROOTS = 'C:\\Users\\hp\\Desktop; D:\\音频资料 ;';
    const config = resolveTranscribeConfig(process.env);
    assert.deepEqual(config.audioRoots, ['C:\\Users\\hp\\Desktop', 'D:\\音频资料']);
  });

  it('accepts explicit engine path', () => {
    process.env.WHISPER_CPP_PATH = '/usr/local/bin/whisper-cli';
    const config = resolveTranscribeConfig(process.env);
    assert.equal(config.enginePath, '/usr/local/bin/whisper-cli');
    assert.equal(config.enginePathExplicit, true);
  });
});