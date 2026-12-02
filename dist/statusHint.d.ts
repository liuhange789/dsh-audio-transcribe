import type { HintPort } from './types.js';
export declare function createStatusHint(hintPort: HintPort): {
    withHint: <T>(fn: () => Promise<T>) => Promise<T>;
    clearAll: () => void;
};
