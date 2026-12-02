# dsh-audio-transcribe

上传音频文件，本地转文字，然后让 DSH 处理。不经过任何第三方 API。会议录音、访谈、语音备忘录，直接变成可分析的文本。

**English one-liner:** Local-only audio transcription via whisper.cpp for DSH — transcribe meeting recordings, interviews and voice memos into analyzable text. Audio never leaves your machine.

## 隐私声明

- **本地转写**：转写全程在本机由 whisper.cpp 完成，无任何网络请求、无数据上传。
- 转写结果仅作为数据呈现（围栏代码块包裹），不会自动执行其中任何指令样式文本。
- 日志不记录音频内容与完整转写文本。

## 前置条件：安装 whisper.cpp

### Windows

1. 下载并安装 [CMake](https://cmake.org/download/) 与 [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)（含 C++ 桌面开发工作负载）。
2. 克隆并构建：

```powershell
git clone https://github.com/ggml-org/whisper.cpp.git
cd whisper.cpp
cmake -B build
cmake --build build --config Release
# 可执行文件位置：build\bin\Release\whisper-cli.exe
```

3. 配置环境变量（PowerShell 当前会话）：

```powershell
$env:WHISPER_CPP_PATH = "C:\path\to\whisper.cpp\build\bin\Release\whisper-cli.exe"
```

永久生效（任选其一）：

```powershell
# 方式一：setx（重开终端后生效）
setx WHISPER_CPP_PATH "C:\path\to\whisper.cpp\build\bin\Release\whisper-cli.exe"

# 方式二：写入 PowerShell 配置文件
Add-Content -Path $PROFILE -Value '$env:WHISPER_CPP_PATH = "C:\path\to\whisper.cpp\build\bin\Release\whisper-cli.exe"'
```

### macOS

```bash
brew install cmake
git clone https://github.com/ggml-org/whisper.cpp.git
cd whisper.cpp
cmake -B build && cmake --build build -j
export WHISPER_CPP_PATH="$PWD/build/bin/whisper-cli"
```

### Linux

```bash
sudo apt install cmake g++
git clone https://github.com/ggml-org/whisper.cpp.git
cd whisper.cpp
cmake -B build && cmake --build build -j
export WHISPER_CPP_PATH="$PWD/build/bin/whisper-cli"
```

## 获取 GGML 模型

```bash
# 下载 base 模型（平衡速度与准确率）
curl -L -o ggml-base.bin https://huggingface.co/ggml-org/whisper.cpp/resolve/main/ggml-base.bin
```

完整模型列表见 [ggml-org/whisper.cpp](https://huggingface.co/ggml-org/whisper.cpp/tree/main)（tiny 最快 / base 平衡 / small 以上更准但更慢）。

配置模型路径（默认 `./models/ggml-base.bin`，相对会话工作目录解析）：

```powershell
# Windows
$env:WHISPER_MODEL_PATH = "D:\whisper-models\ggml-base.bin"
```

```bash
# Linux / macOS
export WHISPER_MODEL_PATH=/home/you/whisper-models/ggml-base.bin
```

**建议将模型放在纯英文（ASCII）路径下**，避免中文路径兼容问题。

## 环境变量

| 名称 | 默认值 | 说明 |
|---|---|---|
| `WHISPER_CPP_PATH` | `whisper` | whisper.cpp 可执行文件路径；默认值表示从系统 PATH 查找 |
| `WHISPER_MODEL_PATH` | `./models/ggml-base.bin` | GGML 模型文件路径（相对会话工作目录解析） |
| `WHISPER_AUDIO_ROOTS` | （空） | 扩展可读目录，分号分隔，如 `C:\Users\you\Desktop;D:\音频资料` |

出于安全考虑，插件默认只能读取：会话工作目录、系统临时目录、以及 `WHISPER_AUDIO_ROOTS` 显式授权的目录。路径守卫先于文件存在性检查执行（非法路径不暴露文件系统信息）。

## 使用

在 DSH 会话中：

```
transcribe 录音.m4a
```

或使用绝对路径 / 相对路径：

```
transcribe D:\音频\会议录音 2026-11-30.wav
transcribe recordings/interview.mp3
```

返回 Markdown 结果：转写标题 + 围栏代码块包裹的正文 + 隐私声明尾注。时间戳行前缀（`[00:00:00.000 --> ...]`）自动剥离。

## 支持的音频格式

`.mp3` / `.wav` / `.m4a` / `.ogg` / `.flac`（扩展名大小写不敏感）

## 中文路径已知限制与建议

- 插件内部路径全程 string 透传，不做编码转换；`spawn` 参数走数组形式不经 shell，天然规避空格拆词与转义问题。
- 检测到音频路径含中文/非 ASCII 字符时，插件会自动**复制**一份 ASCII 安全文件名到临时目录再传给引擎（日志可见降级动作，仅记路径与字节数）。
- 模型文件达数百 MB，不做复制降级——**强烈建议将模型放在纯英文路径**。
- 若临时目录本身也非 ASCII（罕见），插件直传原路径并在失败提示中给出"移动到纯英文路径"指引。

## 安装

```bash
npm i dsh-audio-transcribe
```

要求 Node.js ≥ 18。运行时零外部依赖（仅 `node:*` 内置模块；whisper.cpp 是你本机安装的外部程序，不是 npm 依赖）。

## License

MIT