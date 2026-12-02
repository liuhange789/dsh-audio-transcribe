import { createLog, type Disposer, type DshHostContext } from './types.js';
import { createCommandPort } from './commandPort.js';
import { createTranscribeCommand } from './transcribeCommand.js';
import { createStatusHint } from './statusHint.js';

export const name = 'dsh-audio-transcribe' as const;
export const inject = ['logger'] as const;

const noopDisposer: Disposer = () => {};

export function apply(ctx: DshHostContext): Disposer {
  try {
    const log = createLog(ctx, 'audio-transcribe');
    const hintPort = {
      set(message: string) {
        ctx.log?.('info', message);
        ctx.logger?.info(message);
      },
      clear() {
        // host hint channel is best-effort; clear is idempotent
      },
    };
    const statusHint = createStatusHint(hintPort);

    const commandPort = createCommandPort(ctx, (message) => {
      log('warn', `[audio-transcribe] ${message}`);
    });

    const command = createTranscribeCommand({ log, hintPort });

    const unregister = commandPort.register(command);

    return () => {
      unregister();
      statusHint.clearAll();
    };
  } catch (err) {
    try {
      console.error(`[audio-transcribe] unexpected error during startup: ${(err as Error).message}`);
    } catch {
      // never throw out of apply
    }
    return noopDisposer;
  }
}

export default apply;