export const FAILURE_REASONS = {
    pathInvalid: 'path_invalid',
    fileNotFound: 'file_not_found',
    formatRejected: 'format_rejected',
    engineMissing: 'engine_missing',
    modelMissing: 'model_missing',
    timeout: 'timeout',
    engineFailed: 'engine_failed',
    outputUnreadable: 'output_unreadable',
};
export function buildPathInvalidMessage(rawInput) {
    return [
        '### 路径不可访问',
        '',
        `路径 \`${rawInput}\` 不在允许访问的目录范围内。出于安全考虑，本插件只能读取：`,
        '',
        '- 会话工作目录内的文件',
        '- 系统临时目录内的文件',
        '- 通过 `WHISPER_AUDIO_ROOTS` 环境变量显式授权的目录',
        '',
        '如需访问其他目录（如桌面、文档），请设置环境变量：',
        '',
        '```',
        'WHISPER_AUDIO_ROOTS=C:\\Users\\你的用户名\\Desktop;D:\\音频资料',
        '```',
        '',
        '多个目录用分号分隔。设置后重启 DSH 会话生效。',
    ].join('\n');
}
export function buildFileNotFoundMessage(absolutePath) {
    return [
        '### 文件不存在',
        '',
        `文件 \`${absolutePath}\` 不存在，请检查路径是否正确。`,
    ].join('\n');
}
export function buildFormatRejectedMessage(extension) {
    return [
        '### 不支持的音频格式',
        '',
        `扩展名 \`${extension}\` 不受支持。当前支持的音频格式：`,
        '',
        '- `.mp3`',
        '- `.wav`',
        '- `.m4a`',
        '- `.ogg`',
        '- `.flac`',
        '',
        '提示：`.aac`、`.wma` 等格式可先转换为上述任一格式再转写。',
    ].join('\n');
}
export function buildEngineMissingMessage() {
    return [
        '### 转写引擎未安装或不可用',
        '',
        '本插件依赖本地 [whisper.cpp](https://github.com/ggml-org/whisper.cpp) 引擎，未检测到可执行文件。',
        '',
        '**环境变量说明：**',
        '',
        '- `WHISPER_CPP_PATH`：whisper.cpp 可执行文件的完整路径（默认 `whisper`，表示从系统 PATH 查找）',
        '',
        '**配置示例：**',
        '',
        '```powershell',
        '# Windows PowerShell',
        '$env:WHISPER_CPP_PATH = "C:\\whisper.cpp\\build\\bin\\Release\\whisper-cli.exe"',
        '```',
        '',
        '```bash',
        '# Linux / macOS',
        'export WHISPER_CPP_PATH=/usr/local/bin/whisper-cli',
        '```',
        '',
        '安装步骤参见插件 README（`npm i dsh-audio-transcribe` 后可查看完整安装指引）。',
    ].join('\n');
}
export function buildModelMissingMessage(modelPath) {
    return [
        '### 模型文件缺失',
        '',
        `未找到 Whisper GGML 模型文件 \`${modelPath}\`。`,
        '',
        '**环境变量说明：**',
        '',
        '- `WHISPER_MODEL_PATH`：GGML 模型文件路径（默认 `./models/ggml-base.bin`，相对会话工作目录解析）',
        '',
        '**获取模型：**',
        '',
        '```bash',
        '# 从 whisper.cpp 官方模型列表下载 base 模型',
        '# https://huggingface.co/ggml-org/whisper.cpp/tree/main',
        'curl -L -o ggml-base.bin https://huggingface.co/ggml-org/whisper.cpp/resolve/main/ggml-base.bin',
        '```',
        '',
        '```powershell',
        '# Windows 配置示例',
        '$env:WHISPER_MODEL_PATH = "D:\\whisper-models\\ggml-base.bin"',
        '```',
        '',
        '建议将模型放在纯英文（ASCII）路径下，避免中文路径兼容问题。',
    ].join('\n');
}
export function buildTimeoutMessage(timeoutMs) {
    return [
        '### 转写超时',
        '',
        `转写在 ${Math.round(timeoutMs / 1000)} 秒内未完成，引擎进程已终止。`,
        '',
        '建议：',
        '',
        '- 音频文件较大时，转录耗时与音频时长成正比，请耐心分批处理',
        '- 检查模型大小（base 模型较快，large 模型较慢）',
        '- 系统负载过高时也会导致转写变慢',
    ].join('\n');
}
export function buildEngineFailedMessage(stderrTail) {
    const lines = [
        '### 转写失败',
        '',
        'whisper.cpp 引擎执行失败，退出时输出了错误信息。',
    ];
    if (stderrTail.trim() !== '') {
        lines.push('', '**引擎错误输出（截尾 500 字符）：**', '', '```', stderrTail.trim().slice(-500), '```');
    }
    lines.push('', '请确认 whisper.cpp 安装正常、模型与音频格式匹配。');
    return lines.join('\n');
}
export function buildOutputUnreadableMessage(outputPath) {
    return [
        '### 转写结果不可读',
        '',
        `引擎已运行，但无法读取输出文件 \`${outputPath}\`（可能为空或编码异常）。`,
        '',
        '请确认 whisper.cpp 版本支持 `-otxt` 输出参数，且磁盘可写。',
    ].join('\n');
}
export function buildUnknownFailureMessage(stderrTail) {
    const lines = ['### 转写失败', '', '发生未预期的错误。'];
    if (stderrTail.trim() !== '') {
        lines.push('', '引擎错误输出摘要：', '', '```', stderrTail.trim().slice(-500), '```');
    }
    return lines.join('\n');
}
