import { createLog } from './types.js';
import { createCommandPort } from './commandPort.js';
import { createTranscribeCommand } from './transcribeCommand.js';
import { createStatusHint } from './statusHint.js';
export const name = 'dsh-audio-transcribe';
export const inject = ['logger'];
const noopDisposer = () => { };
export function apply(ctx) {
    try {
        const log = createLog(ctx, 'audio-transcribe');
        const hintPort = {
            set(message) {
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
    }
    catch (err) {
        try {
            console.error(`[audio-transcribe] unexpected error during startup: ${err.message}`);
        }
        catch {
            // never throw out of apply
        }
        return noopDisposer;
    }
}
export default apply;
