import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createStatusHint } from '../src/statusHint.ts';

function makeHintPort() {
  const events: Array<{ kind: 'set' | 'clear'; message?: string }> = [];
  return {
    events,
    set(message: string) {
      events.push({ kind: 'set', message });
    },
    clear() {
      events.push({ kind: 'clear' });
    },
  };
}

describe('statusHint withHint pairing', () => {
  it('sets the hint before and clears it after a successful run', async () => {
    const port = makeHintPort();
    const hint = createStatusHint(port);
    const value = await hint.withHint(async () => 42);
    assert.equal(value, 42);
    assert.deepEqual(port.events, [
      { kind: 'set', message: '正在本地转写音频...' },
      { kind: 'clear' },
    ]);
  });

  it('clears the hint even when the handler throws', async () => {
    const port = makeHintPort();
    const hint = createStatusHint(port);
    await assert.rejects(
      hint.withHint(async () => {
        throw new Error('boom');
      }),
      /boom/,
    );
    assert.deepEqual(port.events, [
      { kind: 'set', message: '正在本地转写音频...' },
      { kind: 'clear' },
    ]);
  });

  it('does not expose a standalone set operation via clearAll — clearAll is the only manual channel and is idempotent', async () => {
    const port = makeHintPort();
    const hint = createStatusHint(port);
    hint.clearAll();
    hint.clearAll();
    assert.deepEqual(port.events, []);
  });

  it('clearAll clears a lingering hint exactly once and stays quiet afterwards', async () => {
    const port = makeHintPort();
    const hint = createStatusHint(port);

    const gate = { released: false };
    const run = hint.withHint(async () => {
      while (!gate.released) {
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      return 'done';
    });
    await new Promise((resolve) => setTimeout(resolve, 60));
    assert.equal(port.events.length, 1);

    hint.clearAll();
    assert.equal(port.events.length, 2);

    hint.clearAll();
    assert.equal(port.events.length, 2);

    gate.released = true;
    assert.equal(await run, 'done');
    assert.equal(port.events.length, 3);
  });
});