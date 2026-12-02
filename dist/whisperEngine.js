import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
export const ENGINE_TIMEOUT_MS = 300_000;
function killTree(child) {
    if (child.pid === undefined || child.killed)
        return;
    if (process.platform === 'win32') {
        spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    }
    else {
        try {
            child.kill('SIGTERM');
        }
        catch {
            // already gone
        }
        const grace = setTimeout(() => {
            try {
                child.kill('SIGKILL');
            }
            catch {
                // already gone
            }
        }, 2_000);
        grace.unref();
    }
}
export function runWhisper(options) {
    const { enginePath, modelPath, audioPath, outputPrefix, workDir } = options;
    const timeoutMs = options.timeoutMs ?? ENGINE_TIMEOUT_MS;
    const log = options.log;
    const argPrefix = options.engineArgPrefix ?? [];
    return new Promise((resolve) => {
        let child;
        try {
            child = spawn(enginePath, [...argPrefix, '-m', modelPath, '-f', audioPath, '-otxt', '-of', outputPrefix], {
                windowsHide: true,
                stdio: ['ignore', 'pipe', 'pipe'],
                cwd: workDir,
            });
        }
        catch (err) {
            resolve({ ok: false, reason: 'engine_failed', stderrTail: `spawn failed: ${err.message}` });
            return;
        }
        const stderrChunks = [];
        child.stderr?.on('data', (chunk) => stderrChunks.push(chunk));
        let timedOut = false;
        let settled = false;
        const finish = (result) => {
            if (settled)
                return;
            settled = true;
            clearTimeout(timer);
            resolve(result);
        };
        const timer = setTimeout(() => {
            timedOut = true;
            killTree(child);
        }, timeoutMs);
        timer.unref();
        child.once('error', (err) => {
            if (err.code === 'ENOENT') {
                finish({ ok: false, reason: 'engine_missing', stderrTail: '' });
            }
            else {
                finish({ ok: false, reason: 'engine_failed', stderrTail: `spawn error: ${err.message}` });
            }
        });
        child.once('exit', (code) => {
            if (timedOut) {
                finish({ ok: false, reason: 'timeout', stderrTail: '' });
                return;
            }
            if (code !== 0) {
                const stderrTail = Buffer.concat(stderrChunks).toString('utf-8').slice(-500);
                finish({ ok: false, reason: 'engine_failed', stderrTail });
                return;
            }
            const outputTxt = `${outputPrefix}.txt`;
            readFile(outputTxt, 'utf-8')
                .then((text) => {
                if (text.trim() === '') {
                    finish({ ok: false, reason: 'engine_failed', stderrTail: '(empty output file)' });
                    return;
                }
                finish({ ok: true, text });
            })
                .catch((err) => {
                log?.('debug', '[audio-transcribe] failed to read engine output', { outputTxt, error: err.message });
                finish({ ok: false, reason: 'engine_failed', stderrTail: `output unreadable: ${err.message}` });
            });
        });
    });
}
export function engineArgsFor(enginePath, modelPath, audioPath, outputPrefix) {
    return ['-m', modelPath, '-f', audioPath, '-otxt', '-of', outputPrefix];
}
export function outputTxtPath(outputPrefix) {
    return `${outputPrefix}.txt`.split(path.sep).join(path.sep);
}
