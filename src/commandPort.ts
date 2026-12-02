import type { CommandDefinition, CommandOutput, Disposer, DshHostContext } from './types.js';

export interface CommandPort {
  register(definition: CommandDefinition): Disposer;
}

export function createCommandPort(ctx: DshHostContext, logFallback: (message: string) => void): CommandPort {
  const register = (definition: CommandDefinition): Disposer => {
    if (typeof ctx.command === 'function') {
      try {
        return ctx.command(definition);
      } catch (err) {
        logFallback(`command registration failed: ${(err as Error).message}`);
        return () => {};
      }
    }
    logFallback('host does not expose a command registration API; transcribe command not registered');
    return () => {};
  };

  return { register };
}

export type { CommandDefinition, CommandOutput };