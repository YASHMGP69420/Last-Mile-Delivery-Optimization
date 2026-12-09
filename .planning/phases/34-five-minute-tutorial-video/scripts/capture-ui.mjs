import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { chromium, request } from 'playwright';

const rootDir = process.cwd();
const outDir = fs.readFileSync(path.join(rootDir, '.planning/phases/34-five-minute-tutorial-video/output-dir.txt'), 'utf8').trim();
const capDir = path.join(rootDir, outDir, 'composition/assets/captures');
fs.mkdirSync(capDir, { recursive: true });

const API_BASE = 'http://127.0.0.1:5004';
const CLIENT_BASE = 'http://127.0.0.1:5173';

async function isUp(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForHealth(url, timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isUp(url)) return;
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function killTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      execSync(`taskkill /pid ${child.pid} /T /F`, { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch {
    // ignore already exited
  }
}

async function waitForLeafletTiles(page) {
  await page.waitForSelector('.leaflet-container', { timeout: 15000 });
  await page.waitForFunction(() => {
    const tiles = Array.from(document.querySelectorAll('img.leaflet-tile'));
    return tiles.length > 0 && tiles.every((img) => img.complete && img.naturalWidth > 0);
  }, { timeout: 25000 }).catch(() => {
    console.warn('Warning: some leaflet tiles did not finish loading within 25s');
  });
  await page.waitForTimeout(500);
}

function getPngDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error(`Invalid PNG: ${filePath}`);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bytes: buf.length,
  };
}

const spawnedChildren = [];

async function main() {
  const serverAlreadyUp = await isUp(`${API_BASE}/api/v1/healthz`);
  const clientAlreadyUp = await isUp(CLIENT_BASE);

  if (!serverAlreadyUp) {
    console.log('Starting SmartRoute server (NODE_ENV=test, DEMO_MODE=true)...');
    const srv = spawn('npm', ['run', 'dev', '--workspace=server'], {
      cwd: rootDir,
      shell: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: '5004',
        DEMO_MODE: 'true',
        ENABLE_DEMO_LOGIN: 'true',
      },
    });
    spawnedChildren.push(srv);
  }

  if (!clientAlreadyUp) {
    console.log('Starting SmartRoute client (VITE_ENABLE_DEMO_LOGIN=true)...');
    const cli = spawn('npm', ['run', 'dev', '--workspace=client'], {
      cwd: rootDir,
      shell: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        VITE_ENABLE_DEMO_LOGIN: 'true',
      },
    });
    spawnedChildren.push(cli);
  }

  await waitForHealth(`${API_BASE}/api/v1/healthz`, 45000);
  await waitForHealth(CLIENT_BASE, 45000);
  console.log('Both API (:5004) and Client (:5173) are healthy.');

  const apiCtx = await request.newContext({ baseURL: API_BASE });
  const initialAdminRes = await apiCtx.post('/api/v1/auth/demo-login', { data: { role: 'ADMIN' } });
  if (!initialAdminRes.ok()) throw new Error(`Initial demo-login failed: ${initialAdminRes.status()}`);
  const initialAdmin = (await initialAdminRes.json()).data;

  console.log('Resetting Bhubaneswar demo dataset...');
  const delRes = await apiCtx.delete('/api/v1/admin/demo-data', {
    headers: { Authorization: `Bearer ${initialAdmin.token}` },
  });
  if (!delRes.ok()) throw new Error(`DELETE demo-data failed: ${delRes.status()}`);

  const impRes = await apiCtx.post('/api/v1/admin/demo-data/import', {
    headers: { Authorization: `Bearer ${initialAdmin.token}` },
  });
  if (!impRes.ok()) throw new Error(`POST demo-data/import failed: ${impRes.status()}`);

  const freshAdmin = (await (await apiCtx.post('/api/v1/auth/demo-login', { data: { role: 'ADMIN' } })).json()).data;
  const freshDriver = (await (await apiCtx.post('/api/v1/auth/demo-login', { data: { role: 'DRIVER' } })).json()).data;

  if (!freshAdmin.user?.isDemoData || !freshDriver.user?.isDemoData) {
    throw new Error('Demo user isolation check failed: isDemoData !== true');
  }

  const browser = await chromium.launch({ headless: true });
  const captures = [];
  const domTextSnippets = [];

  async function recordCapture(page, filename, route) {
    const outPath = path.join(capDir, filename);
    await page.screenshot({ path: outPath, fullPage: false });
    const dims = getPngDimensions(outPath);
    const bodyText = await page.evaluate(() => document.body.innerText.slice(0, 4000));
    domTextSnippets.push({ filename, text: bodyText });
    captures.push({ filename, route, ...dims });
    console.log(`Captured ${filename} (${dims.width}x${dims.height}, ${Math.round(dims.bytes / 1024)} KB)`);
  }

  try {
    // 1. Admin 1920x1080 context
    const adminCtx = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
    });
    await adminCtx.addInitScript(({ token, refreshToken, user }) => {
      localStorage.setItem('smartroute-theme', 'dark');
      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
    }, freshAdmin);

    const adminPage = await adminCtx.newPage();

    // Control Center
    await adminPage.goto(`${CLIENT_BASE}/admin/control-center`, { waitUntil: 'domcontentloaded' });
    await adminPage.waitForSelector('main', { timeout: 15000 });
    await adminPage.waitForTimeout(1200);
    await recordCapture(adminPage, 'admin-control-center.png', '/admin/control-center');

    // Fleets & Hubs
    await adminPage.goto(`${CLIENT_BASE}/admin/fleets`, { waitUntil: 'domcontentloaded' });
    await adminPage.waitForSelector('main', { timeout: 15000 });
    await adminPage.waitForTimeout(900);
    const hubsTab = adminPage.locator('[data-testid="tab-hubs"]');
    if (await hubsTab.isVisible().catch(() => false)) {
      await hubsTab.click();
      await adminPage.waitForTimeout(800);
    }
    await recordCapture(adminPage, 'admin-fleet-hubs.png', '/admin/fleets');

    // Deliveries CSV Dry-Run
    await adminPage.goto(`${CLIENT_BASE}/admin/deliveries`, { waitUntil: 'domcontentloaded' });
    await adminPage.waitForSelector('button:has-text("Import CSV manifest")', { timeout: 15000 });
    await adminPage.waitForTimeout(700);
    await adminPage.click('button:has-text("Import CSV manifest")');
    await adminPage.waitForSelector('button:has-text("Load Sample Manifest")', { timeout: 10000 });
    await adminPage.click('button:has-text("Load Sample Manifest")');
    await adminPage.waitForSelector('text=sample_bhubaneswar_manifest.csv', { timeout: 10000 }).catch(() => {});
    await adminPage.waitForTimeout(1200);
    await recordCapture(adminPage, 'admin-deliveries-csv-dryrun.png', '/admin/deliveries');

    // Batches
    await adminPage.goto(`${CLIENT_BASE}/admin/batches`, { waitUntil: 'domcontentloaded' });
    await adminPage.waitForSelector('main', { timeout: 15000 });
    await adminPage.waitForTimeout(1000);
    await recordCapture(adminPage, 'admin-batches.png', '/admin/batches');

    // Optimizer Before / After / Dispatched
    await adminPage.goto(`${CLIENT_BASE}/admin/optimizer`, { waitUntil: 'domcontentloaded' });
    await waitForLeafletTiles(adminPage);
    await recordCapture(adminPage, 'admin-optimizer-before.png', '/admin/optimizer');

    const optBtn = adminPage.locator('button[data-testid^="optimize-batch-"]').first();
    if (await optBtn.isVisible().catch(() => false)) {
      await optBtn.click();
      await adminPage.waitForSelector('button[data-testid^="dispatch-route-"]', { timeout: 25000 }).catch(() => {});
      await waitForLeafletTiles(adminPage);
      await adminPage.waitForTimeout(800);
    }
    await recordCapture(adminPage, 'admin-optimizer-after.png', '/admin/optimizer');

    const dispatchBtn = adminPage.locator('button[data-testid^="dispatch-route-"]').first();
    if (await dispatchBtn.isVisible().catch(() => false)) {
      await dispatchBtn.click();
      await adminPage.waitForTimeout(900);
      const confirmBtn = adminPage.locator('button:has-text("Confirm Dispatch"), button:has-text("Dispatch Route")').last();
      if (await confirmBtn.isVisible().catch(() => false)) {
        await confirmBtn.click().catch(() => {});
        await adminPage.waitForTimeout(1000);
      }
      await waitForLeafletTiles(adminPage);
    }
    await recordCapture(adminPage, 'admin-optimizer-dispatched.png', '/admin/optimizer');

    // Live Tracking
    await adminPage.goto(`${CLIENT_BASE}/admin/tracking`, { waitUntil: 'domcontentloaded' });
    await waitForLeafletTiles(adminPage);
    await adminPage.waitForTimeout(800);
    await recordCapture(adminPage, 'admin-live-tracking.png', '/admin/tracking');

    // Analytics
    await adminPage.goto(`${CLIENT_BASE}/admin/analytics`, { waitUntil: 'domcontentloaded' });
    await adminPage.waitForSelector('[data-testid="charts-container"]', { timeout: 15000 }).catch(() => {});
    await adminPage.waitForTimeout(1200);
    await recordCapture(adminPage, 'admin-analytics.png', '/admin/analytics');

    await adminCtx.close();

    // 2. Driver Handheld 430x932@3x context
    const driverCtx = await browser.newContext({
      viewport: { width: 430, height: 932 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    await driverCtx.addInitScript(({ token, refreshToken, user }) => {
      localStorage.setItem('smartroute-theme', 'dark');
      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken);
      localStorage.setItem('user', JSON.stringify(user));
    }, freshDriver);

    const driverPage = await driverCtx.newPage();

    // Driver Cockpit
    await driverPage.goto(`${CLIENT_BASE}/driver`, { waitUntil: 'domcontentloaded' });
    await driverPage.waitForTimeout(1400);
    const clockInBtn = driverPage.locator('button:has-text("Clock in")').first();
    if (await clockInBtn.isVisible().catch(() => false)) {
      await clockInBtn.click();
      await driverPage.waitForTimeout(600);
      const odoInput = driverPage.locator('input[type="number"]').first();
      if (await odoInput.isVisible().catch(() => false)) {
        await odoInput.fill('42150');
      }
      const saveShiftBtn = driverPage.locator('button:has-text("Save & clock in")').first();
      if (await saveShiftBtn.isVisible().catch(() => false)) {
        await saveShiftBtn.click();
        await driverPage.waitForTimeout(1200);
      }
    }
    await recordCapture(driverPage, 'driver-cockpit.png', '/driver');

    // Driver Vehicle Check
    await driverPage.goto(`${CLIENT_BASE}/driver/vehicle-check`, { waitUntil: 'domcontentloaded' });
    await driverPage.waitForTimeout(1100);
    await recordCapture(driverPage, 'driver-vehicle-check.png', '/driver/vehicle-check');

    // Driver Route Map
    await driverPage.goto(`${CLIENT_BASE}/driver/route`, { waitUntil: 'domcontentloaded' });
    await waitForLeafletTiles(driverPage);
    await recordCapture(driverPage, 'driver-route-map.png', '/driver/route');

    // Driver Deliveries + POD Modal
    await driverPage.goto(`${CLIENT_BASE}/driver/deliveries`, { waitUntil: 'domcontentloaded' });
    await driverPage.waitForTimeout(1200);
    const podBtn = driverPage.locator('button:has-text("Complete Stop (POD)")').first();
    if (await podBtn.isVisible().catch(() => false)) {
      await podBtn.click();
      await driverPage.waitForSelector('[data-testid="pod-modal"]', { timeout: 10000 });
      const otpTab = driverPage.locator('button:has-text("OTP")').first();
      if (await otpTab.isVisible().catch(() => false)) {
        await otpTab.click().catch(() => {});
      }
      await driverPage.waitForSelector('[data-testid="pod-otp-field"]', { timeout: 5000 }).catch(() => {});
      await driverPage.waitForTimeout(600);
    }
    await recordCapture(driverPage, 'driver-pod-modal.png', '/driver/deliveries');

    await driverCtx.close();

    // PII sanity scan: ensure no real non-demo email addresses leaked into captured DOM text
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    const foundEmails = new Set();
    for (const snip of domTextSnippets) {
      const matches = snip.text.match(emailRegex) || [];
      for (const m of matches) {
        if (!m.endsWith('@smartroute.local') && !m.endsWith('@example.in')) {
          foundEmails.add(m);
        }
      }
    }

    const piiDetected = foundEmails.size > 0;
    const manifest = {
      capturedAt: new Date().toISOString(),
      piiDetected,
      unexpectedEmails: Array.from(foundEmails),
      demoDataset: 'Bhubaneswar (isDemoData: true)',
      captures,
    };
    fs.writeFileSync(path.join(capDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    console.log('Capture manifest written. piiDetected =', piiDetected);
  } finally {
    await browser.close();
    await apiCtx.dispose();
    for (const child of spawnedChildren) {
      killTree(child);
    }
  }
}

main().catch((err) => {
  console.error(err);
  for (const child of spawnedChildren) {
    killTree(child);
  }
  process.exit(1);
});
