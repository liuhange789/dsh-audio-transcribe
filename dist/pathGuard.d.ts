import type { GuardedPath } from './types.js';
export type PathGuardResult = {
    ok: true;
    guarded: GuardedPath;
} | {
    ok: false;
    reason: 'path_invalid';
    message: string;
};
export declare function guardPath(rawInputPath: string, sessionWorkDir: string, allowedRoots: string[]): PathGuardResult;
export declare function defaultAllowedRoots(sessionWorkDir: string): string[];
