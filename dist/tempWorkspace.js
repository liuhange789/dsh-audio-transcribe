import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
export async function createTempWorkspace(log) {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'dsh-audio-transcribe-'));
    return {
        dir,
        outputPrefix: path.join(dir, 'output'),
        async cleanup() {
            try {
                await rm(dir, { recursive: true, force: true });
            }
            catch (err) {
                log('debug', '[audio-transcribe] temp workspace cleanup failed silently', {
                    dir,
                    error: err.message,
                });
            }
        },
    };
}
