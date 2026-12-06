// Capture a clean, high-DPI frame sequence of Wander for the demo video.
// Run: node scripts/capture.js
const path = require('path');
const fs = require('fs');
const { chromium } = require('/home/alpha/.opencode/mcp-servers/node_modules/playwright');

const OUT = path.join(__dirname, '..', '.frames');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const SEQ = 'dssddsddwawawdddssdsassdwdwwwawdasdssssssawaaawwaaasawwwwsssssdssdwwdsdsdwdsdd';
const KEYS = { w: 'ArrowUp', s: 'ArrowDown', a: 'ArrowLeft', d: 'ArrowRight' };

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: ['--headless=new', '--no-sandbox', '--use-gl=swiftshader'],
  });
  const context = await browser.newContext({
    viewport: { width: 420, height: 860 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  await page.goto('http://127.0.0.1:8090/splash.html?film=1', { waitUntil: 'networkidle' });
  await page.waitForSelector('.preview', { timeout: 15000 });
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, 'f000.png') });

  await page.getByRole('button', { name: /Play today's maze/i }).click();
  await page.waitForSelector('.board', { timeout: 15000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, 'f001.png') });

  let n = 2;
  for (const ch of SEQ) {
    await page.keyboard.press(KEYS[ch]);
    await page.screenshot({ path: path.join(OUT, 'f' + String(n).padStart(4, '0') + '.png') });
    n += 1;
  }

  await page.waitForTimeout(1200);
  await page.screenshot({ path: path.join(OUT, 'f' + String(n).padStart(4, '0') + '.png') });

  const text = await page.evaluate(() => document.body.innerText.replace(/\n+/g, ' | '));
  console.log(JSON.stringify({ frames: n + 1, solved: /MAZE SOLVED/i.test(text), text: text.slice(0, 240) }));

  await browser.close();
})();
