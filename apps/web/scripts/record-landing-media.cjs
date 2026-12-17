/**
 * Registra video e screenshot della landing dal designer in esecuzione.
 *
 * Prerequisiti: Playwright con Chromium (`npx playwright install chromium`) e ffmpeg nel PATH.
 * Uso, dalla radice del repository:
 *   npm run preview                       (in un altro terminale: build + anteprima su :4173)
 *   node apps/web/scripts/record-landing-media.cjs [http://localhost:4173/]
 * I file vengono scritti in apps/web/src/pages/home/assets, in tema chiaro e scuro.
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');

const BASE = (process.argv[2] ?? 'http://localhost:4173/').replace(/\/?$/, '/');
const URL = BASE + 'designer';
const ASSETS = path.join(__dirname, '../src/pages/home/assets');
const VIEW = { width: 1600, height: 900 };
const DSF = 1.25;
const ffmpeg = (...args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });

const CURSOR = `
(() => {
  const install = () => {
    if (document.getElementById('__cursor')) return;
    const c = document.createElement('div');
    c.id = '__cursor';
    c.innerHTML = '<svg width="22" height="26" viewBox="0 0 22 26"><path d="M2 2 L2 21 L7 16.5 L10.5 24 L14 22.5 L10.6 15.2 L17.5 15.2 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    Object.assign(c.style, { position: 'fixed', left: '-40px', top: '-40px', zIndex: 2147483647, pointerEvents: 'none', transition: 'transform 120ms', transformOrigin: '2px 2px', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.35))' });
    document.documentElement.appendChild(c);
    const move = (e) => { c.style.left = e.clientX - 2 + 'px'; c.style.top = e.clientY - 2 + 'px'; };
    for (const t of ['mousemove', 'pointermove', 'dragover', 'drag']) window.addEventListener(t, move, true);
    window.addEventListener('mousedown', () => (c.style.transform = 'scale(0.82)'), true);
    window.addEventListener('mouseup', () => (c.style.transform = ''), true);
    window.addEventListener('dragend', () => (c.style.transform = ''), true);
    window.addEventListener('drop', () => (c.style.transform = ''), true);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install); else install();
})();`;

const BUILD_DIAGRAM = {
  version: 1, name: 'Audit ordini',
  nodes: [
    { id: 't1', type: 'manualTrigger', name: 'nuovo-ordine', position: { x: 0, y: 150 }, payload: '{ "id": "O-$n", "importo": 120 }' },
    { id: 'm1', type: 'microservice', name: 'order-service', position: { x: 260, y: 110 },
      inputs: [{ id: 'i1', name: 'ordini' }], outputs: [{ id: 'o1', name: 'out' }], sharedCode: '',
      handlers: { i1: "async (message, { emit }) => {\n  emit('out', { ...message, stato: 'nuovo' });\n}" } },
    { id: 'k1', type: 'topic', name: 'orders', position: { x: 560, y: 150 }, retention: 10 },
    { id: 'd1', type: 'database', name: 'auditDb', position: { x: 560, y: 330 }, initialData: '{}' },
  ],
  edges: [
    { id: 'e1', kind: 'message', source: { nodeId: 't1', portId: 'out' }, target: { nodeId: 'm1', portId: 'i1' } },
    { id: 'e2', kind: 'message', source: { nodeId: 'm1', portId: 'o1' }, target: { nodeId: 'k1', portId: 'in' } },
  ],
};

async function record(browser, scene, scheme, outDir) {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: scene.startsWith('shot') ? 2 : DSF, colorScheme: scheme });
  await ctx.addInitScript(CURSOR);
  const p = await ctx.newPage();
  await p.goto(URL);
  await p.evaluate((d) => {
    localStorage.clear();
    if (d) localStorage.setItem('ark-lab:designer:diagram', JSON.stringify(d));
  }, scene === 'build' ? BUILD_DIAGRAM : null);
  await p.reload();
  await p.waitForSelector('.react-flow__node');
  await p.waitForTimeout(800);

  // Cursore: parte da un punto neutro.
  let pos = { x: 640, y: 700 };
  await p.mouse.move(pos.x, pos.y);
  const center = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  const glide = async (to, ms = 600) => {
    const steps = Math.max(8, Math.round(ms / 16));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      await p.mouse.move(pos.x + (to.x - pos.x) * e, pos.y + (to.y - pos.y) * e);
      await p.waitForTimeout(16);
    }
    pos = to;
  };
  const click = async (loc, ms) => { await glide(await center(loc), ms); await p.waitForTimeout(120); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); };
  const dragTo = async (from, to, ms = 900) => {
    await glide(await center(from)); await p.waitForTimeout(150); await p.mouse.down();
    await glide(await center(to), ms);
    for (let i = 0; i < 3; i++) { await p.waitForTimeout(60); await glide(await center(to), 80); }
    await p.waitForTimeout(150); await p.mouse.up();
  };
  const node = (name) => p.locator('.react-flow__node', { hasText: name }).first();

  // Screencast fotogramma per fotogramma.
  const frames = [];
  const dir = path.join(outDir, `${scene}-${scheme}-frames`);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(p);
  cdp.on('Page.screencastFrame', async (f) => {
    const file = path.join(dir, String(frames.length).padStart(5, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  const start = async () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 });

  if (scene === 'sim') {
    await p.selectOption('#sim-speed', '2');
    await start(); await p.waitForTimeout(700);
    await click(p.getByRole('button', { name: 'Avvia' }));
    await p.waitForTimeout(2200);
    await click(node('nuovo-ordine').locator('button'));
    await p.waitForTimeout(2600);
    await click(p.getByRole('tab', { name: 'Messaggi' }), 700);
    await p.waitForTimeout(2400);
    await click(p.getByRole('tab', { name: 'Database' }), 500);
    await p.waitForTimeout(2600);
    await click(p.getByRole('button', { name: 'Pausa' }), 700);
    await p.waitForTimeout(900);
  } else if (scene === 'build') {
    // Spazio libero a destra del topic: zoom indietro e vista spostata a sinistra (prima della registrazione).
    await p.locator('.react-flow__controls-zoomout').click(); await p.waitForTimeout(250);
    const cv0 = await p.locator('.react-flow').boundingBox();
    await p.mouse.move(cv0.x + cv0.width - 40, cv0.y + 40); await p.mouse.down();
    await p.mouse.move(cv0.x + cv0.width - 150, cv0.y + 60, { steps: 10 }); await p.mouse.up();
    await p.mouse.move(pos.x, pos.y); await p.waitForTimeout(400);
    await start(); await p.waitForTimeout(700);
    // 1. Trascina un microservizio dalla libreria sopra al database.
    const lib = p.getByRole('button', { name: /Microservizio/ }).first();
    const topic = await node('orders').boundingBox(), db = await node('auditDb').boundingBox();
    const cv = await p.locator('.react-flow').boundingBox();
    const drop = { x: Math.min(topic.x + topic.width + 150, cv.x + cv.width - 130), y: topic.y - 30 };
    await glide(await center(lib)); await p.waitForTimeout(150);
    await p.mouse.down(); await glide(drop, 1100); await p.waitForTimeout(120); await p.mouse.up();
    await p.waitForTimeout(700);
    // 2. Rinomina.
    const nameField = p.getByLabel('Nome', { exact: true });
    await click(nameField, 700); await p.keyboard.press('ControlOrMeta+A'); await p.keyboard.type('audit-service', { delay: 70 });
    await p.waitForTimeout(500);
    // 3. Collega topic -> nuovo servizio e servizio -> database.
    await dragTo(node('orders').locator('.react-flow__handle-right'), node('audit-service').locator('.react-flow__handle-left'));
    await p.waitForTimeout(500);
    await dragTo(node('audit-service').locator('.react-flow__handle-bottom'), node('auditDb').locator('.react-flow__handle').first());
    await p.waitForTimeout(500);
    // 4. Scrive la funzione dell'ingresso.
    await click(node('audit-service'), 700); await p.waitForTimeout(400);
    const create = p.getByRole('button', { name: /Crea funzione/ });
    await create.scrollIntoViewIfNeeded(); await click(create, 800); await p.waitForTimeout(600);
    // Scorre il pannello fino all'editor, con la rotella.
    for (let i = 0; i < 8; i++) { await p.mouse.wheel(0, 70); await p.waitForTimeout(40); }
    await p.waitForTimeout(300);
    const line = p.locator('.cm-line').nth(2);
    await click(line, 600); await p.keyboard.press('End'); await p.keyboard.press('Shift+Home');
    await p.keyboard.type('db.auditDb.set(message.id, message);', { delay: 55 });
    const code = await p.locator('.cm-content').innerText();
    if (!code.includes('db.auditDb.set(message.id, message);')) throw new Error('codice non inserito: ' + code);
    await p.waitForTimeout(700);
    // 5. Simula.
    await click(node('nuovo-ordine').locator('button'), 900); await p.waitForTimeout(500);
    await click(node('nuovo-ordine').locator('button'), 200); await p.waitForTimeout(300);
    const step = p.getByRole('button', { name: 'Step' });
    for (let i = 0; i < 6; i++) { await click(step, i ? 150 : 900); await p.waitForTimeout(450); }
    await click(p.getByRole('tab', { name: 'Database' }), 800);
    await p.waitForTimeout(3000);
  } else if (scene === 'shot-rest') {
    // Esempio: billing-service chiede l'autorizzazione a payment-gateway; si seleziona il collegamento REST.
    const step = p.getByRole('button', { name: 'Step' });
    for (let i = 0; i < 8 && !(await p.locator('.react-flow__edge-text', { hasText: 'POST · 1' }).count()); i++) {
      await step.click(); await p.waitForTimeout(200);
    }
    await p.locator('.react-flow__edge[aria-label="Chiamate REST da billing-service a payment-gateway"]').click({ force: true });
    await p.getByRole('tab', { name: 'Eventi' }).click();
    // Avvicina la vista ai due servizi coinvolti, con la rotella sul punto tra i due.
    const billing = await node('billing-service').boundingBox(), gateway = await node('payment-gateway').boundingBox();
    await p.mouse.move((billing.x + gateway.x + gateway.width) / 2, (billing.y + gateway.y + gateway.height) / 2);
    for (let i = 0; i < 5; i++) { await p.mouse.wheel(0, -120); await p.waitForTimeout(80); }
    await p.waitForTimeout(300);
    const cv = await p.locator('.react-flow').boundingBox(), g2 = await node('payment-gateway').boundingBox();
    // Sposta la vista perché i due servizi stiano al centro del canvas, lontano dalla minimappa.
    const dx = cv.x + cv.width * 0.62 - (g2.x + g2.width), dy = cv.y + cv.height * 0.52 - (g2.y + g2.height / 2);
    await p.mouse.move(cv.x + 30, cv.y + 30); await p.mouse.down();
    await p.mouse.move(cv.x + 30 + dx, cv.y + 30 + dy, { steps: 12 }); await p.mouse.up();
    await p.evaluate(() => document.getElementById('__cursor')?.remove());
    await p.mouse.move(VIEW.width / 2, 20); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(outDir, `rest-${scheme}.png`) });
  } else if (scene === 'shot-trigger') {
    // Esempio: il trigger manuale «pagamento» collegato anche a POST /pagamenti di payment-gateway.
    const handle = (name, id) => node(name).locator(`[data-handleid="${id}"]`);
    const from = await center(handle('pagamento', 'out')), to = await center(handle('payment-gateway', 'r1'));
    await p.mouse.move(from.x, from.y); await p.mouse.down();
    await p.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 8 });
    await p.mouse.move(to.x, to.y, { steps: 8 }); await p.mouse.up();
    await p.waitForTimeout(300);
    await node('pagamento').click();
    await p.locator('#trigger-payload').fill('{ "ordine": "P-$n", "importo": 80 }');
    await p.getByRole('button', { name: 'Invia ora' }).click();
    const step = p.getByRole('button', { name: 'Step' });
    for (let i = 0; i < 6 && !(await p.getByText('201 Created').count()); i++) { await step.click(); await p.waitForTimeout(200); }
    await p.getByRole('tab', { name: 'Eventi' }).click();
    // Vista centrata tra il trigger e payment-gateway, lontano dalla minimappa.
    const trigger = await node('pagamento').boundingBox(), gateway = await node('payment-gateway').boundingBox();
    await p.mouse.move((trigger.x + gateway.x + gateway.width) / 2, (trigger.y + gateway.y) / 2);
    await p.mouse.wheel(0, -100);
    await p.waitForTimeout(300);
    const cv = await p.locator('.react-flow').boundingBox(), t2 = await node('pagamento').boundingBox(), g2 = await node('payment-gateway').boundingBox();
    const dx = cv.x + cv.width / 2 - (t2.x + g2.x + g2.width) / 2, dy = cv.y + cv.height * 0.4 - (t2.y + g2.y + g2.height) / 2;
    await p.mouse.move(cv.x + 30, cv.y + 30); await p.mouse.down();
    await p.mouse.move(cv.x + 30 + dx, cv.y + 30 + dy, { steps: 12 }); await p.mouse.up();
    await node('pagamento').click();
    await p.evaluate(() => document.getElementById('__cursor')?.remove());
    await p.mouse.move(VIEW.width / 2, 20); await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(outDir, `trigger-${scheme}.png`) });
  } else if (scene === 'shot-code' || scene === 'shot-run') {
    if (scene === 'shot-run') {
      await p.getByRole('button', { name: 'Step' }).click();
      await node('nuovo-ordine').locator('button').click();
      for (let i = 0; i < 4; i++) { await p.getByRole('button', { name: 'Step' }).click(); await p.waitForTimeout(200); }
      await p.evaluate(() => document.getElementById('__cursor')?.remove());
      await p.waitForTimeout(400);
      const c = await p.locator('.react-flow').boundingBox();
      await p.screenshot({ path: path.join(outDir, `run-${scheme}.png`), clip: { x: c.x, y: c.y, width: c.width, height: c.height } });
    } else {
      await node('order-service').click(); await p.waitForTimeout(300);
      await p.locator('.cm-editor').first().scrollIntoViewIfNeeded();
      await p.evaluate(() => document.getElementById('__cursor')?.remove()); await p.waitForTimeout(400);
      const c = await p.locator('.react-flow').boundingBox();
      const label = await p.getByText('Logica (JavaScript)').boundingBox();
      const ed = await p.locator('.cm-editor').first().boundingBox();
      const x = ed.x - 16, y = label.y - 14;
      await p.screenshot({ path: path.join(outDir, `code-${scheme}.png`), clip: { x, y, width: ed.width + 32, height: ed.y + ed.height + 8 - y } });
    }
  }
  if (frames.length) {
    await cdp.send('Page.stopScreencast');
    await p.waitForTimeout(300);
    const end = frames[frames.length - 1].t + 0.6;
    const list = frames.map((f, i) => `file '${f.file}'\nduration ${((frames[i + 1]?.t ?? end) - f.t).toFixed(4)}`).join('\n') + `\nfile '${frames[frames.length - 1].file}'\n`;
    fs.writeFileSync(path.join(outDir, `${scene}-${scheme}.txt`), list);
    console.log(scene, scheme, frames.length, 'frames', (end - frames[0].t).toFixed(1), 's');
  }
  await ctx.close();
}

/** Codifica i fotogrammi in MP4 (H.264) e ricava l'anteprima WebP dal primo fotogramma. */
function encode(tmp, name) {
  const mp4 = path.join(ASSETS, `demo-${name}.mp4`);
  ffmpeg('-f', 'concat', '-safe', '0', '-i', path.join(tmp, `${name}.txt`), '-vf', 'fps=30,scale=1600:-2:flags=lanczos,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-movflags', '+faststart', '-an', mp4);
  ffmpeg('-ss', '0.2', '-i', mp4, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '78', path.join(ASSETS, `demo-${name}.webp`));
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ark-lab-media-'));
  const browser = await chromium.launch();
  try {
    for (const scheme of ['light', 'dark']) {
      for (const scene of ['sim', 'build']) {
        await record(browser, scene, scheme, tmp);
        encode(tmp, `${scene}-${scheme}`);
      }
      for (const [scene, name] of [['shot-code', 'code'], ['shot-run', 'run'], ['shot-rest', 'rest'], ['shot-trigger', 'trigger']]) {
        await record(browser, scene, scheme, tmp);
        ffmpeg('-i', path.join(tmp, `${name}-${scheme}.png`), '-c:v', 'libwebp', '-quality', '82', path.join(ASSETS, `shot-${name}-${scheme}.webp`));
      }
    }
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log('Media aggiornati in', ASSETS);
})();
