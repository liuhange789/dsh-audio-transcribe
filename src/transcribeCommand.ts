import { stat } from 'node:fs/promises';
import path from 'node:path';
import { resolveTranscribeConfig } from './envConfig.js';
import { guardPath } from './pathGuard.js';
import { isSupportedExtension } from './formatWhitelist.js';
import { buildFormatRejectedMessage, buildFileNotFoundMessage, buildUnknownFailureMessage, buildTimeoutMessage, buildEngineFailedMessage, buildOutputUnreadableMessage, buildEngineMissingMessage } from './errors.js';
import { probeEngine } from './engineProbe.js';
import { createTempWorkspace } from './tempWorkspace.js';
import { resolveEngineSafePath, isAscii } from './safePathStrategy.js';
import { runWhisper } from './whisperEngine.js';
import { buildMarkdownResult } from './markdownResult.js';
import { createStatusHint } from './statusHint.js';
import type { CommandDefinition, CommandOutput, HintPort, LogFn, TranscribeEnvConfig } from './types.js';

export interface TranscribeCommandDeps {
  log: LogFn;
  hintPort: HintPort;
  env?: NodeJS.ProcessEnv;
  engineTimeoutMs?: number;
  engineArgPrefix?: string[];
}

export function createTranscribeCommand(deps: TranscribeCommandDeps): CommandDefinition {
  const { log, hintPort } = deps;
  const statusHint = createStatusHint(hintPort);

  const handler = async (args: { filePath: string; sessionWorkDir: string }): Promise<CommandOutput> => {
    return statusHint.withHint(async () => {
      const env = deps.env ?? process.env;
      const config: TranscribeEnvConfig = resolveTranscribeConfig(env);

      const guardResult = guardPath(args.filePath, args.sessionWorkDir, config.audioRoots);
      if (!guardResult.ok) {
        return { type: 'markdown' as const, content: guardResult.message };
      }

      if (!isSupportedExtension(guardResult.guarded.extension)) {
        return { type: 'markdown', content: buildFormatRejectedMessage(guardResult.guarded.extension) };
      }

      let fileSize: number;
      try {
        const info = await stat(guardResult.guarded.absolutePath);
        fileSize = info.size;
      } catch {
        return { type: 'markdown', content: buildFileNotFoundMessage(guardResult.guarded.absolutePath) };
      }

      const probe = await probeEngine(config, args.sessionWorkDir);
      if (!probe.ready) {
        return { type: 'markdown', content: probe.message };
      }

      const workspace = await createTempWorkspace(log);
      try {
        const safe = await resolveEngineSafePath(guardResult.guarded.absolutePath, workspace.dir, log);
        const warning = 'warning' in safe && safe.warning !== undefined ? `${safe.warning}\n\n` : '';

        const result = await runWhisper({
          enginePath: config.enginePath,
          modelPath: path.resolve(args.sessionWorkDir, config.modelPath),
          audioPath: safe.enginePath,
          outputPrefix: workspace.outputPrefix,
          workDir: workspace.dir,
          timeoutMs: deps.engineTimeoutMs,
          engineArgPrefix: deps.engineArgPrefix,
          log,
        });

        if (result.ok) {
          log('info', '[audio-transcribe] transcription finished', {
            sourceBytes: fileSize,
            degraded: safe.degraded,
            asciiSource: isAscii(guardResult.guarded.absolutePath),
          });
          return { type: 'markdown', content: warning + buildMarkdownResult(result.text) };
        }

        if (result.reason === 'timeout') {
          return { type: 'markdown', content: buildTimeoutMessage(deps.engineTimeoutMs ?? 300_000) };
        }
        if (result.reason === 'engine_missing') {

          return { type: 'markdown', content: buildEngineMissingMessage() };
        }
        if (result.ok === false && result.stderrTail === '(empty output file)') {
          return { type: 'markdown', content: buildOutputUnreadableMessage(`${workspace.outputPrefix}.txt`) };
        }
        return { type: 'markdown', content: buildEngineFailedMessage(result.stderrTail) };
      } catch (err) {
        log('error', '[audio-transcribe] unexpected pipeline error', {
          error: (err as Error).message,
          stack: (err as Error).stack,
        });
        return { type: 'markdown', content: buildUnknownFailureMessage((err as Error).message) };
      } finally {
        await workspace.cleanup();
      }
    });
  };

  return {
    command: 'transcribe',
    description: '本地音频转文字（whisper.cpp，音频不出本机）',
    parameter: 'filePath',
    handler,
  };
}

export { createStatusHint };