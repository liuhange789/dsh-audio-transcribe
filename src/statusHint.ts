import type { HintPort } from './types.js';

const HINT_MESSAGE = '正在本地转写音频...';

export function createStatusHint(hintPort: HintPort) {
  const state = { cleared: true };

  async function withHint<T>(fn: () => Promise<T>): Promise<T> {
    hintPort.set(HINT_MESSAGE);
    state.cleared = false;
    try {
      return await fn();
    } finally {
      hintPort.clear();
      state.cleared = true;
    }
  }

  function clearAll(): void {
    if (!state.cleared) {
      hintPort.clear();
    }
    state.cleared = true;
  }

  return { withHint, clearAll };
}