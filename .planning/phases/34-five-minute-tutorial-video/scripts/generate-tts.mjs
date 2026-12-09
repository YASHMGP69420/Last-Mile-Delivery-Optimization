import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';

const rootDir = process.cwd();
const outDir = fs.readFileSync(path.join(rootDir, '.planning/phases/34-five-minute-tutorial-video/output-dir.txt'), 'utf8').trim();
const audioDir = path.join(rootDir, outDir, 'composition/assets/audio');
const scriptsDir = path.join(audioDir, 'scripts');

const pythonBin = path.resolve(rootDir, 'brag-output/work/kokoro-venv/Scripts/python.exe');
const ffmpegBin = path.resolve(rootDir, 'brag-output/work/node_modules/ffmpeg-static/ffmpeg.exe');
const ffprobeBin = path.resolve(rootDir, 'brag-output/work/node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe');

if (!fs.existsSync(pythonBin)) throw new Error(`Missing Kokoro python: ${pythonBin}`);
if (!fs.existsSync(ffprobeBin)) throw new Error(`Missing ffprobe: ${ffprobeBin}`);

const env = {
  ...process.env,
  HYPERFRAMES_PYTHON: pythonBin,
  HYPERFRAMES_FFMPEG_PATH: ffmpegBin,
  HYPERFRAMES_FFPROBE_PATH: ffprobeBin,
};

const chaptersSpec = [
  { id: 'ch1-hook', num: 1, targetDuration: 25, leadIn: 0.8 },
  { id: 'ch2-control-center', num: 2, targetDuration: 35, leadIn: 0.8 },
  { id: 'ch3-csv-batch', num: 3, targetDuration: 45, leadIn: 0.8 },
  { id: 'ch4-optimizer', num: 4, targetDuration: 60, leadIn: 0.8 },
  { id: 'ch5-tracking', num: 5, targetDuration: 45, leadIn: 0.8 },
  { id: 'ch6-driver-hud', num: 6, targetDuration: 60, leadIn: 0.8 },
  { id: 'ch7-outro', num: 7, targetDuration: 30, leadIn: 0.8 },
];

function probeDuration(wavPath) {
  const out = execFileSync(ffprobeBin, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', wavPath], {
    encoding: 'utf8',
  });
  const parsed = JSON.parse(out);
  return Number(Number(parsed.format.duration).toFixed(3));
}

function synthesizeChapter(num, textFile, wavPath) {
  const relText = path.relative(rootDir, textFile);
  const relWav = path.relative(rootDir, wavPath);
  const cmd = `npx -y hyperframes tts --text-file "${relText}" --voice am_adam --output "${relWav}" --json`;
  console.log(`Synthesizing ch${num} -> ${relWav}`);
  const res = spawnSync(cmd, { env, encoding: 'utf8', shell: true });
  if (res.status !== 0) {
    throw new Error(`TTS failed for ch${num}: ${res.stderr || res.stdout}`);
  }
  return probeDuration(wavPath);
}

const results = [];
for (const spec of chaptersSpec) {
  const textFileRel = `scripts/ch${spec.num}.txt`;
  const textFileAbs = path.join(scriptsDir, `ch${spec.num}.txt`);
  const wavFile = `vo-ch${spec.num}.wav`;
  const wavAbs = path.join(audioDir, wavFile);

  if (!fs.existsSync(textFileAbs)) {
    throw new Error(`Missing narration script: ${textFileAbs}`);
  }

  const audioDuration = synthesizeChapter(spec.num, textFileAbs, wavAbs);
  const minSlot = Number((spec.leadIn + audioDuration + 1.5).toFixed(3));
  const duration = Math.max(spec.targetDuration, Math.ceil(minSlot));

  results.push({
    id: spec.id,
    file: wavFile,
    leadIn: spec.leadIn,
    audioDuration,
    minSlot,
    targetDuration: spec.targetDuration,
    duration,
    textFile: textFileRel,
  });
}

// Balance totalDuration into [295, 305] targeting 300.0s
let total = results.reduce((acc, r) => acc + r.duration, 0);
const TARGET_TOTAL = 300;

if (total > 304 || total < 296) {
  // Adjust slack proportionally where duration > minSlot
  const diff = TARGET_TOTAL - total;
  if (diff < 0) {
    // Need to shrink some padding
    let remainingToTrim = -diff;
    for (const r of results) {
      const slack = Math.max(0, r.duration - r.minSlot);
      const take = Math.min(slack, remainingToTrim);
      r.duration = Number((r.duration - take).toFixed(2));
      remainingToTrim -= take;
      if (remainingToTrim <= 0.01) break;
    }
  } else {
    // Distribute extra padding evenly
    const extraPer = Number((diff / results.length).toFixed(2));
    for (const r of results) {
      r.duration = Number((r.duration + extraPer).toFixed(2));
    }
  }
}

let cursor = 0;
const chapters = results.map((r) => {
  const start = Number(cursor.toFixed(3));
  const audioStart = Number((start + r.leadIn).toFixed(3));
  const duration = Number(r.duration.toFixed(3));
  cursor += duration;
  return {
    id: r.id,
    file: r.file,
    start,
    duration,
    audioStart,
    audioDuration: r.audioDuration,
    textFile: r.textFile,
  };
});

const totalDuration = Number(cursor.toFixed(3));
const manifest = { totalDuration, chapters };
const outJson = path.join(audioDir, 'voice-timings.json');
fs.writeFileSync(outJson, JSON.stringify(manifest, null, 2));

console.log('Generated voice-timings.json:');
console.table(chapters.map((c) => ({
  id: c.id,
  start: c.start,
  duration: c.duration,
  audioDuration: c.audioDuration,
  pad: Number((c.duration - (c.audioStart - c.start + c.audioDuration)).toFixed(2)),
})));
console.log('Total duration:', totalDuration);
