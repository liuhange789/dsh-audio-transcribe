import type { LogFn } from './types.js';
export declare const ENGINE_TIMEOUT_MS = 300000;
export type EngineRunResult = {
    ok: true;
    text: string;
} | {
    ok: false;
    reason: 'timeout' | 'engine_failed' | 'engine_missing';
    stderrTail: string;
};
export declare function runWhisper(options: {
    enginePath: string;
    modelPath: string;
    audioPath: string;
    outputPrefix: string;
    workDir: string;
    timeoutMs?: number;
    log?: LogFn;
    engineArgPrefix?: string[];
}): Promise<EngineRunResult>;
export declare function engineArgsFor(enginePath: string, modelPath: string, audioPath: string, outputPrefix: string): string[];
export declare function outputTxtPath(outputPrefix: string): string;
