import type { TranscribeEnvConfig } from './types.js';
export type ProbeResult = {
    ready: true;
} | {
    ready: false;
    reason: 'engine_missing' | 'model_missing';
    message: string;
};
export declare function probeEngine(config: TranscribeEnvConfig, sessionWorkDir: string): Promise<ProbeResult>;
