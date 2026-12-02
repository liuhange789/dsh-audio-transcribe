import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { guardPath } from '../src/pathGuard.ts';

const WORK_DIR = path.resolve('C:\\workdir-fixture');

describe('guardPath (guard before existence check — no fs calls allowed)', () => {
  it('allows paths inside the session work dir', () => {
    const result = guardPath(path.join(WORK_DIR, 'audio.mp3'), WORK_DIR, []);
    assert.ok(result.ok);
    if (result.ok) {
      assert.equal(result.guarded.absolutePath, path.join(WORK_DIR, 'audio.mp3'));
      assert.equal(result.guarded.extension, '.mp3');
    }
  });

  it('allows paths inside the system temp dir', () => {
    const tempFile = path.join(os.tmpdir(), 'recording.wav');
    const result = guardPath(tempFile, WORK_DIR, []);
    assert.ok(result.ok);
  });

  it('rejects paths outside all allowed roots with PATH_INVALID without touching the filesystem', () => {
    const outside = path.resolve('D:\\secrets\\outside.wav');
    const result = guardPath(outside, WORK_DIR, []);
    assert.ok(!result.ok);
    if (result.ok) return;
    assert.equal(result.reason, 'path_invalid');
    assert.ok(result.message.includes('WHISPER_AUDIO_ROOTS'));
  });

  it('resolves relative paths against the session work dir', () => {
    const result = guardPath('meeting.m4a', WORK_DIR, []);
    assert.ok(result.ok);
    if (result.ok) {
      assert.equal(result.guarded.absolutePath, path.join(WORK_DIR, 'meeting.m4a'));
    }
  });

  it('allows previously-outside paths once added via WHISPER_AUDIO_ROOTS', () => {
    const desktop = path.resolve('C:\\Users\\hp\\Desktop');
    const fileOnDesktop = path.join(desktop, 'memo.flac');
    const rejected = guardPath(fileOnDesktop, WORK_DIR, []);
    assert.ok(!rejected.ok);

    const allowed = guardPath(fileOnDesktop, WORK_DIR, [desktop]);
    assert.ok(allowed.ok);
  });

  it('normalizes Chinese and space-containing paths correctly', () => {
    const chinesePath = path.join(WORK_DIR, '会议 录音 2026.m4a');
    const result = guardPath(`会议 录音 2026.m4a`, WORK_DIR, []);
    assert.ok(result.ok);
    if (result.ok) {
      assert.equal(result.guarded.absolutePath, chinesePath);
      assert.equal(result.guarded.extension, '.m4a');
    }
  });

  it('rejects empty input', () => {
    const result = guardPath('', WORK_DIR, []);
    assert.ok(!result.ok);
    if (result.ok) return;
    assert.equal(result.reason, 'path_invalid');
  });

  it('performs no filesystem existence check — rejecting a path that does not exist returns the same result shape', () => {
    const inside = path.join(WORK_DIR, 'definitely-not-here.mp3');
    const result = guardPath(inside, WORK_DIR, []);
    assert.ok(result.ok);
    if (result.ok) {
      assert.equal(result.guarded.absolutePath, inside);
    }
  });
});