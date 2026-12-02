const HINT_MESSAGE = '正在本地转写音频...';
export function createStatusHint(hintPort) {
    const state = { cleared: true };
    async function withHint(fn) {
        hintPort.set(HINT_MESSAGE);
        state.cleared = false;
        try {
            return await fn();
        }
        finally {
            hintPort.clear();
            state.cleared = true;
        }
    }
    function clearAll() {
        if (!state.cleared) {
            hintPort.clear();
        }
        state.cleared = true;
    }
    return { withHint, clearAll };
}
