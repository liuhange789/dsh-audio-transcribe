import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { existsSync, mkdirSync, writeFileSync, rmSync, chmodSync } from 'node:fs';
import { createTempWorkspace } from '../src/tempWorkspace.ts';

const quietLog = () => {};
const collectingLog = (entries: Array<{ level: string; message: string }>) => (level: string, message: string) => {
  entries.push({ level, message });
};

describe('createTempWorkspace', () => {
  it('creates a unique directory under os.tmpdir() (no hardcoded /tmp)', async () => {
    const a = await createTempWorkspace(quietLog);
    const b = await createTempWorkspace(quietLog);
    try {
      assert.notEqual(a.dir, b.dir);
      assert.ok(a.dir.startsWith(os.tmpdir()), `workspace should live under os.tmpdir(): ${a.dir}`);
      assert.ok(existsSync(a.dir));
      assert.ok(a.outputPrefix.startsWith(a.dir));
    } finally {
      await a.cleanup();
      await b.cleanup();
    }
  });

  it('recursively deletes the directory on cleanup', async () => {
    const workspace = await createTempWorkspace(quietLog);
    writeFileSync(path.join(workspace.dir, 'nested.txt'), 'x', 'utf-8');
    assert.ok(existsSync(workspace.dir));
    await workspace.cleanup();
    assert.ok(!existsSync(workspace.dir));
  });

  it('swallows cleanup failures silently without throwing', async () => {
    const entries: Array<{ level: string; message: string }> = [];
    const workspace = await createTempWorkspace(collectingLog(entries));
    rmSync(workspace.dir, { recursive: true, force: true });
    await workspace.cleanup();
    assert.ok(!existsSync(workspace.dir));
  });

  it('cleanup is idempotent — second call does not throw', async () => {
    const workspace = await createTempWorkspace(quietLog);
    await workspace.cleanup();
    await workspace.cleanup();
    assert.ok(!existsSync(workspace.dir));
  });
});