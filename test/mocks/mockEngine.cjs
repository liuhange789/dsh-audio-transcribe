#!/usr/bin/env node
// Mock whisper.cpp engine for tests. Scenarios are selected via MOCK_ENGINE_SCENE env var:
//   ok        (default) — writes Chinese text to <of>.txt, echoes argv to stdout
//   slow      — sleeps 120s (longer than any test timeout)
//   fail      — exits with code 1 and stderr noise
//   empty     — writes an empty .txt file
const fs = require('fs');

const scene = process.env.MOCK_ENGINE_SCENE || 'ok';
const argv = process.argv.slice(2);

function findFlagValue(flag) {
  const index = argv.indexOf(flag);
  return index >= 0 ? argv[index + 1] : undefined;
}

const ofPrefix = findFlagValue('-of');
const afPath = findFlagValue('-f');
const mPath = findFlagValue('-m');

function writeOutput(text) {
  if (ofPrefix !== undefined) {
    fs.writeFileSync(ofPrefix + '.txt', text, 'utf-8');
  }
}

console.log('MOCK_ARGV ' + JSON.stringify(argv));

if (scene === 'slow') {
  setTimeout(() => {
    writeOutput('late output');
    process.exit(0);
  }, 120_000);
} else if (scene === 'fail') {
  process.stderr.write('whisper.cpp: error loading model ' + (mPath ?? '(none)') + '\n');
  process.exit(1);
} else if (scene === 'empty') {
  writeOutput('');
  process.exit(0);
} else {
  writeOutput('[00:00:00.000 --> 00:00:02.500]  这是一段中文转写测试文本。\n[00:00:02.500 --> 00:00:05.000]  第二行内容包含空格 与标点。\n');
  process.exit(0);
}