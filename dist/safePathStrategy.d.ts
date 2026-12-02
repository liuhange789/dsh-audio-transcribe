import type { LogFn } from './types.js';
declare function isAscii(value: string): boolean;
export type SafePathResult = {
    ok: true;
    enginePath: string;
    degraded: boolean;
} | {
    ok: true;
    enginePath: string;
    degraded: boolean;
    warning: string;
};
export declare function resolveEngineSafePath(audioPath: string, workspaceDir: string, log: LogFn): Promise<SafePathResult>;
export { isAscii };
