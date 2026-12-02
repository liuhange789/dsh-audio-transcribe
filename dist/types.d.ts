export type Disposer = () => void;
export interface DshLogger {
    info(message: string): void;
    warn(message: string): void;
    error(message: string): void;
    debug?(message: string): void;
}
export interface DshHostContext {
    logger?: DshLogger;
    log?(level: 'info' | 'warn' | 'error', message: string, fields?: Record<string, unknown>): void;
    on(eventName: string, handler: (...args: unknown[]) => unknown): Disposer;
    effect<T>(fn: () => Disposer | Promise<Disposer>): T;
    command?(definition: CommandDefinition): Disposer;
}
export type LogFn = (level: 'debug' | 'info' | 'warn' | 'error', message: string, fields?: Record<string, unknown>) => void;
export declare function createLog(ctx: DshHostContext, prefix: string): LogFn;
export interface CommandDefinition {
    command: string;
    description: string;
    parameter: string;
    handler(args: {
        filePath: string;
        sessionWorkDir: string;
    }): Promise<CommandOutput>;
}
export interface CommandOutput {
    type: 'markdown';
    content: string;
}
export interface TranscribeEnvConfig {
    enginePath: string;
    enginePathExplicit: boolean;
    modelPath: string;
    audioRoots: string[];
}
export interface GuardedPath {
    absolutePath: string;
    extension: string;
}
export interface TempWorkspace {
    dir: string;
    outputPrefix: string;
    cleanup(): Promise<void>;
}
export interface TranscribeResult {
    type: 'markdown';
    content: string;
}
export interface TranscribeFailure {
    type: 'markdown';
    content: string;
    reason: 'path_invalid' | 'file_not_found' | 'format_rejected' | 'engine_missing' | 'model_missing' | 'timeout' | 'engine_failed' | 'output_unreadable';
}
export type TranscribeOutcome = TranscribeResult | TranscribeFailure;
export interface HintPort {
    set(message: string): void;
    clear(): void;
}
