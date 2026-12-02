import type { TranscribeEnvConfig } from './types.js';

export function resolveTranscribeConfig(env: NodeJS.ProcessEnv = process.env): TranscribeEnvConfig {
  const rawEngine = env.WHISPER_CPP_PATH;
  const enginePathExplicit = rawEngine !== undefined && rawEngine !== '';
  const enginePath = enginePathExplicit ? (rawEngine as string) : 'whisper';

  const rawModel = env.WHISPER_MODEL_PATH;
  const modelPath = rawModel !== undefined && rawModel !== '' ? rawModel : './models/ggml-base.bin';

  const rawRoots = env.WHISPER_AUDIO_ROOTS;
  const audioRoots =
    rawRoots !== undefined && rawRoots !== ''
      ? (rawRoots as string)
          .split(';')
          .map((entry) => entry.trim())
          .filter((entry) => entry !== '')
      : [];

  return { enginePath, enginePathExplicit, modelPath, audioRoots };
}