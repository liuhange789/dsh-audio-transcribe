export function resolveTranscribeConfig(env = process.env) {
    const rawEngine = env.WHISPER_CPP_PATH;
    const enginePathExplicit = rawEngine !== undefined && rawEngine !== '';
    const enginePath = enginePathExplicit ? rawEngine : 'whisper';
    const rawModel = env.WHISPER_MODEL_PATH;
    const modelPath = rawModel !== undefined && rawModel !== '' ? rawModel : './models/ggml-base.bin';
    const rawRoots = env.WHISPER_AUDIO_ROOTS;
    const audioRoots = rawRoots !== undefined && rawRoots !== ''
        ? rawRoots
            .split(';')
            .map((entry) => entry.trim())
            .filter((entry) => entry !== '')
        : [];
    return { enginePath, enginePathExplicit, modelPath, audioRoots };
}
