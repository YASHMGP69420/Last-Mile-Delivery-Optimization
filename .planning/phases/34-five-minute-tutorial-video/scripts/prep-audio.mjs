import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const rootDir = process.cwd();
const outDir = fs.readFileSync(path.join(rootDir, '.planning/phases/34-five-minute-tutorial-video/output-dir.txt'), 'utf8').trim();
const compAssets = path.join(rootDir, outDir, 'composition/assets');
const musicOutDir = path.join(compAssets, 'music');
const sfxOutDir = path.join(compAssets, 'sfx');
const audioOutDir = path.join(compAssets, 'audio');

const ffmpegBin = path.resolve(rootDir, 'brag-output/work/node_modules/ffmpeg-static/ffmpeg.exe');
const ffprobeBin = path.resolve(rootDir, 'brag-output/work/node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe');

if (!fs.existsSync(ffmpegBin)) throw new Error(`Missing ffmpeg: ${ffmpegBin}`);
if (!fs.existsSync(ffprobeBin)) throw new Error(`Missing ffprobe: ${ffprobeBin}`);

const skillAssets = 'C:/Users/Yash/.gemini/config/skills/brag/assets';
const vol1 = path.join(skillAssets, 'music/happy-beats-business-moves-vol-1-by-ende-dot-app.mp3');
const vol11 = path.join(skillAssets, 'music/happy-beats-business-moves-vol-11-by-ende-dot-app.mp3');

if (!fs.existsSync(vol1)) throw new Error(`Missing music track: ${vol1}`);
if (!fs.existsSync(vol11)) throw new Error(`Missing music track: ${vol11}`);

fs.mkdirSync(musicOutDir, { recursive: true });
fs.mkdirSync(sfxOutDir, { recursive: true });
fs.mkdirSync(audioOutDir, { recursive: true });

const bedOut = path.join(musicOutDir, 'music-bed-305s.mp3');
console.log('Stitching 305s music bed ->', path.relative(rootDir, bedOut));

// Crossfade vol1 (163.96s) + vol11 (87.60s) + vol1 (163.96s) -> ~409s, then trim to 305s with 4s fade-out
execFileSync(
  ffmpegBin,
  [
    '-y',
    '-i', vol1,
    '-i', vol11,
    '-i', vol1,
    '-filter_complex',
    '[0:a][1:a]acrossfade=d=3:c1=tri:c2=tri[a01];[a01][2:a]acrossfade=d=3:c1=tri:c2=tri,atrim=0:305,afade=t=out:st=301:d=4[aout]',
    '-map', '[aout]',
    '-c:a', 'libmp3lame',
    '-b:a', '192k',
    '-ar', '48000',
    bedOut,
  ],
  { stdio: 'inherit' },
);

function probeDuration(filePath) {
  const out = execFileSync(ffprobeBin, ['-v', 'error', '-show_entries', 'format=duration', '-of', 'json', filePath], {
    encoding: 'utf8',
  });
  return Number(Number(JSON.parse(out).format.duration).toFixed(3));
}

const sfxToCopy = [
  { src: path.join(skillAssets, 'sfx/interface/click_002.ogg'), name: 'click_002.ogg' },
  { src: path.join(skillAssets, 'sfx/interface/bong_001.ogg'), name: 'bong_001.ogg' },
  { src: path.join(skillAssets, 'sfx/interface/select_008.ogg'), name: 'select_008.ogg' },
  { src: path.join(skillAssets, 'sfx/interface/switch_004.ogg'), name: 'switch_004.ogg' },
  { src: path.join(skillAssets, 'sfx/impact/impactSoft_medium_001.ogg'), name: 'impactSoft_medium_001.ogg' },
  { src: path.join(skillAssets, 'sfx/impact/impactBell_heavy_000.ogg'), name: 'impactBell_heavy_000.ogg' },
];

const sfxManifest = {
  'music-bed-305s.mp3': probeDuration(bedOut),
};

for (const item of sfxToCopy) {
  if (!fs.existsSync(item.src)) throw new Error(`Missing SFX source: ${item.src}`);
  const dest = path.join(sfxOutDir, item.name);
  fs.copyFileSync(item.src, dest);
  sfxManifest[item.name] = probeDuration(dest);
}

const manifestPath = path.join(audioOutDir, 'sfx-manifest.json');
fs.writeFileSync(manifestPath, JSON.stringify(sfxManifest, null, 2));
console.log('Audio assets staged:', sfxManifest);
