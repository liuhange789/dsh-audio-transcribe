import { createStatusHint } from './statusHint.js';
import type { CommandDefinition, HintPort, LogFn } from './types.js';
export interface TranscribeCommandDeps {
    log: LogFn;
    hintPort: HintPort;
    env?: NodeJS.ProcessEnv;
    engineTimeoutMs?: number;
    engineArgPrefix?: string[];
}
export declare function createTranscribeCommand(deps: TranscribeCommandDeps): CommandDefinition;
export { createStatusHint };
