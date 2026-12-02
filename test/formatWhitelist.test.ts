import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractExtension, isSupportedExtension, supportedExtensionList } from '../src/formatWhitelist.ts';

describe('formatWhitelist', () => {
  it('accepts all supported extensions case-insensitively', () => {
    for (const ext of ['.mp3', '.MP3', '.Wav', '.WAV', '.m4a', '.M4A', '.ogg', '.OGG', '.flac', '.Flac']) {
      assert.ok(isSupportedExtension(ext), `${ext} should be supported`);
    }
  });

  it('rejects unsupported extensions', () => {
    for (const ext of ['.aac', '.wma', '.txt', '.mp4', '']) {
      assert.ok(!isSupportedExtension(ext), `${ext} should be rejected`);
    }
  });

  it('rejects files with no extension', () => {
    assert.equal(extractExtension('meeting-recording'), '');
    assert.equal(extractExtension('C:\\audio\\file-no-ext'), '');
    assert.ok(!isSupportedExtension(extractExtension('file-no-ext')));
  });

  it('rejects directories that end with a dot', () => {
    assert.equal(extractExtension('weird.'), '.');
    assert.ok(!isSupportedExtension('.'));
  });

  it('exposes the full supported list for user guidance', () => {
    assert.deepEqual(supportedExtensionList(), ['.mp3', '.wav', '.m4a', '.ogg', '.flac']);
  });
});