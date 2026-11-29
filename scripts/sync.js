#!/usr/bin/env node
/**
 * One-shot data sync used by the local server's "同步" button.
 * Runs the stages sequentially and forwards all child output so the
 * server can report progress to the browser.
 */

'use strict';

const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const stages = [
  ['舰船与武器', 'scrape.js'],
  ['飞行器与地图', 'scrape-aircraft-maps.js'],
  ['中文详情', 'localize-zh.js'],
  ['武器槽位', 'enrich-slots.js'],
  ['锁定模块', 'add-locked-modules.js'],
  ['拼音索引', 'enrich-pinyin.js'],
];

let current = null;

function runStage(label, script) {
  return new Promise((resolve, reject) => {
    console.log(`##STAGE:${label}`);
    console.log(`\n=== ${label} / ${script} ===`);
    current = spawn(process.execPath, [path.join(ROOT, 'scripts', script)], {
      cwd: ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    current.stdout.on('data', (chunk) => process.stdout.write(chunk));
    current.stderr.on('data', (chunk) => process.stderr.write(chunk));
    current.on('error', reject);
    current.on('close', (code) => {
      current = null;
      if (code === 0) resolve();
      else reject(new Error(`${label} 退出码 ${code}`));
    });
  });
}

async function main() {
  for (const [label, script] of stages) {
    await runStage(label, script);
  }
  console.log('##DONE');
}

function stop() {
  if (current) current.kill('SIGTERM');
  process.exit(1);
}
process.on('SIGTERM', stop);
process.on('SIGINT', stop);

main().catch((error) => {
  console.error(`##ERROR:${error.message}`);
  process.exitCode = 1;
});
