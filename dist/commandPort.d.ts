import type { CommandDefinition, CommandOutput, Disposer, DshHostContext } from './types.js';
export interface CommandPort {
    register(definition: CommandDefinition): Disposer;
}
export declare function createCommandPort(ctx: DshHostContext, logFallback: (message: string) => void): CommandPort;
export type { CommandDefinition, CommandOutput };
