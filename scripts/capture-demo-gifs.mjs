/**
 * Capture PC + phone demo GIFs against a running host (npm run start:host).
 * Usage: node scripts/capture-demo-gifs.mjs
 */
import { chromium } from 'playwright';
import { mkdir, rm } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_DIR = join(ROOT, 'docs', 'demos');
const FRAMES_DIR = join(OUT_DIR, 'frames');
const PORT = Number(process.env.PORT || 3010);
const BASE_URL = process.env.DEMO_BASE_URL ?? `http://127.0.0.1:${PORT}`;
const FRAME_COUNT = 36;
const FRAME_MS = 100;

/**
 * @param {string} frameGlobDir
 * @param {string} outputGif
 */
function buildGif(frameGlobDir, outputGif) {
  return new Promise((resolve, reject) => {
    const py = spawn('python3', [
      '-c',
      `
import glob, sys
from PIL import Image
paths = sorted(glob.glob(sys.argv[1]))
if not paths:
    raise SystemExit('no frames in ' + sys.argv[1])
imgs = [Image.open(p).convert('P', palette=Image.Palette.ADAPTIVE, colors=256) for p in paths]
imgs[0].save(sys.argv[2], save_all=True, append_images=imgs[1:], duration=${FRAME_MS}, loop=0, optimize=True)
print('wrote', sys.argv[2], len(paths), 'frames')
`,
      join(frameGlobDir, '*.png'),
      outputGif,
    ], { stdio: 'inherit' });

    py.on('exit', (code) => {
      if (code === 0) {
        resolve(undefined);
      } else {
        reject(new Error(`gif build failed: ${outputGif}`));
      }
    });
  });
}

/**
 * @param {import('playwright').Page} page
 * @param {string} prefix
 */
async function captureFrames(page, prefix) {
  const dir = join(FRAMES_DIR, prefix);
  await mkdir(dir, { recursive: true });
  for (let i = 0; i < FRAME_COUNT; i += 1) {
    await page.screenshot({
      path: join(dir, `frame_${String(i).padStart(3, '0')}.png`),
      fullPage: false,
    });
    await page.waitForTimeout(FRAME_MS);
  }
}

async function startLocalHost() {
  const { startHost, tick, getLocator, getTickCount } = await import('../src/core/bootstrap.js');
  const { startWsHost } = await import('../src/net/WsHostServer.js');
  startHost({ initialPhase: 'travel' });
  await startWsHost({ port: PORT, getLocator, getTickCount, onTick: tick });

  const roadwork = getLocator().get('roadwork');
  roadwork.applyIntent('accelerate', { held: true });
  roadwork.applyIntent('turnStarboard', { held: true });
  for (let i = 0; i < 4000; i += 1) {
    tick(1 / 60);
  }

  console.log(`Started host on ${BASE_URL}`);
}

async function main() {
  let health = await fetch(`${BASE_URL}/`).catch(() => null);
  if (!health?.ok) {
    console.log(`No host at ${BASE_URL}, starting one…`);
    await startLocalHost();
    health = await fetch(`${BASE_URL}/`);
    if (!health.ok) {
      throw new Error(`Host not reachable at ${BASE_URL}`);
    }
  }

  const html = await health.text();
  if (!html.includes('Space Rocks')) {
    throw new Error(`${BASE_URL} is not Space Rocks (port conflict?) — set PORT=3010`);
  }

  await rm(FRAMES_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--use-gl=angle',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
    ],
  });

  const pcContext = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  });
  const phoneContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });

  const pcPage = await pcContext.newPage();
  const phonePage = await phoneContext.newPage();

  console.log('Loading PC host view…');
  await pcPage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
  await pcPage.waitForSelector('.travel-hud', { timeout: 20000 });
  await pcPage.waitForFunction(
    () => document.body.textContent?.includes('Ship AI linked'),
    { timeout: 20000 },
  );
  console.log('Loading phone crew view…');
  await phonePage.goto(`${BASE_URL}/phone.html`, { waitUntil: 'networkidle' });
  await phonePage.fill('#crew-callsign', 'Ripley');
  await phonePage.click('button.join-screen__submit');
  await phonePage.waitForSelector('.crew-status', { timeout: 15000 });
  console.log('Recording — PC thrust + turn…');
  await pcPage.bringToFront();
  await pcPage.focus('body');
  await pcPage.keyboard.down('ArrowUp');
  await pcPage.keyboard.down('ArrowRight');

  const thrustBtn = pcPage.locator('button', { hasText: 'Thrust' });
  const stbdBtn = pcPage.locator('button', { hasText: 'Stbd' });
  await thrustBtn.dispatchEvent('pointerdown');
  await stbdBtn.dispatchEvent('pointerdown');

  await Promise.all([
    pcPage.waitForFunction(
      () => {
        const el = document.querySelector('.travel-hud__progress');
        const pct = Number.parseInt(el?.textContent ?? '0', 10);
        return pct > 0;
      },
      { timeout: 15000 },
    ),
    phonePage.waitForFunction(
      () => {
        const el = document.querySelector('.crew-status__progress');
        const pct = Number.parseInt(el?.textContent ?? '0', 10);
        return pct > 0;
      },
      { timeout: 15000 },
    ),
  ]);

  await Promise.all([
    captureFrames(pcPage, 'pc'),
    captureFrames(phonePage, 'phone'),
  ]);

  await thrustBtn.dispatchEvent('pointerup');
  await stbdBtn.dispatchEvent('pointerup');
  await pcPage.keyboard.up('ArrowUp');
  await pcPage.keyboard.up('ArrowRight');

  await browser.close();

  const pcGif = join(OUT_DIR, 'pc-pilot.gif');
  const phoneGif = join(OUT_DIR, 'phone-crew.gif');

  console.log('Building GIFs…');
  await buildGif(join(FRAMES_DIR, 'pc'), pcGif);
  await buildGif(join(FRAMES_DIR, 'phone'), phoneGif);

  console.log(`Done:\n  ${pcGif}\n  ${phoneGif}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
