// Revisa una página pública en cinco anchos a la vez, con un Chrome sin sesión. Nunca envía formularios.
// Uso: node verificar.mjs URL [carpeta-de-capturas]   (Node 22+; CHROME_PATH si Chrome no está en su sitio habitual)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const [url, salida = 'capturas'] = process.argv.slice(2);
if (!/^(https?|file):\/\//.test(url ?? '')) {
  console.error('Uso: node verificar.mjs URL [carpeta-de-capturas]');
  process.exit(2);
}
const chrome = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((f) => f && fs.existsSync(f));
if (!chrome) {
  console.error('No encuentro Chrome. Indica su ruta en CHROME_PATH.');
  process.exit(2);
}

// Densidades reales: las líneas entre secciones solo salen con píxeles fraccionados.
const MEDIDAS = [[360, 800, 3], [390, 844, 3], [412, 915, 2.625], [768, 1024, 2], [1366, 768, 1.25]];
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

function revisar() {
  const visible = (e) => e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
  const nombre = (e) => (e.innerText || e.alt || e.id || e.className || e.tagName).toString().trim().slice(0, 50);
  const avisos = [];
  const sobra = document.documentElement.scrollWidth - document.documentElement.clientWidth;
  if (sobra > 1) avisos.push(`desplazamiento lateral de ${sobra}px`);
  const h1 = document.querySelectorAll('h1').length;
  if (h1 !== 1) avisos.push(`hay ${h1} H1`);
  for (const e of document.querySelectorAll('h1,h2,h3,h4,p,a,button,label')) {
    const s = getComputedStyle(e);
    if (visible(e) && e.clientWidth > 1 && s.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1) avisos.push(`texto cortado: "${nombre(e)}"`);
  }
  for (const e of document.images) if (visible(e) && e.complete && !e.naturalWidth) avisos.push(`imagen rota: ${e.src.split('/').pop()}`);
  for (const e of document.querySelectorAll('a[href^="#"]')) {
    const id = decodeURIComponent(e.getAttribute('href').slice(1));
    if (visible(e) && id && !id.startsWith('elementor-action') && !document.getElementById(id)) avisos.push(`enlace sin destino: #${id}`);
  }
  const wsp = [...document.querySelectorAll('.floating-wpp, .btn-wsp')].filter(visible);
  if (wsp.length > 1) avisos.push(`${wsp.length} botones de WhatsApp: ${wsp.map((e) => '#' + e.id).join(', ')}`);
  for (const e of wsp) {
    const r = e.getBoundingClientRect();
    const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (t && !e.contains(t) && !wsp.some((o) => o.contains(t))) avisos.push(`algo tapa WhatsApp: ${t.tagName} ${t.id || t.className}`);
  }
  for (const e of document.querySelectorAll('.hs-form-field input:not([type=hidden],[type=checkbox],[type=radio]), .hs-form-field select')) {
    if (visible(e) && e.getBoundingClientRect().width < 150) avisos.push(`campo muy estrecho: ${e.name} (${Math.round(e.getBoundingClientRect().width)}px)`);
  }
  const y = [...document.querySelectorAll('.elementor > .e-con')].filter(visible).map((e) => e.getBoundingClientRect().top + scrollY).filter((v) => v > 5);
  return { avisos: [...new Set(avisos)], uniones: y, alto: document.documentElement.scrollHeight, formularios: document.querySelectorAll('form').length };
}

// Una línea es un color más claro que los dos lados de la unión.
async function hayLinea(b64) {
  const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
  const c = new OffscreenCanvas(i.width, i.height).getContext('2d');
  c.drawImage(i, 0, 0);
  const px = Array.from({ length: i.height }, (_, y) => [...c.getImageData(i.width >> 1, y, 1, 1).data]);
  const [a, b] = [px[0], px.at(-1)];
  return px.some((p) => [0, 1, 2].some((k) => p[k] > Math.max(a[k], b[k]) + 8));
}

async function medir([ancho, alto, densidad]) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'verificar-'));
  const proceso = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${perfil}`,
    '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', 'about:blank'], { stdio: 'ignore' });
  const fin = new Promise((r) => proceso.once('exit', r));
  try {
    const archivo = path.join(perfil, 'DevToolsActivePort');
    for (let i = 0; i < 50 && !fs.existsSync(archivo); i++) await pausa(200);
    await pausa(200);
    const puerto = fs.readFileSync(archivo, 'utf8').split('\n')[0];
    const pestana = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((t) => t.type === 'page');
    const ws = new WebSocket(pestana.webSocketDebuggerUrl);
    await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
    let n = 0;
    const espera = new Map();
    ws.onmessage = ({ data }) => {
      const m = JSON.parse(data);
      const p = espera.get(m.id);
      if (p) { espera.delete(m.id); m.error ? p[1](new Error(m.error.message)) : p[0](m.result); }
    };
    const cdp = (method, params = {}) => new Promise((r, x) => { espera.set(++n, [r, x]); ws.send(JSON.stringify({ id: n, method, params })); });
    const evaluar = async (expression) => {
      const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const foto = async (clip) => (await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { scale: 1, ...clip } })).data;

    await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: densidad, mobile: ancho < 1000 });
    const nav = await cdp('Page.navigate', { url });
    if (nav.errorText) throw new Error(nav.errorText);
    await pausa(5000);
    // Recorre la página para cargar imágenes, formularios y animaciones de entrada.
    await evaluar(`(async()=>{const s=document.createElement('style');s.textContent='#cookiez-banner,[id*=cookie-banner]{display:none!important}';document.head.append(s);
      for(let y=0;y<document.documentElement.scrollHeight;y+=500){scrollTo({top:y,behavior:'instant'});await new Promise(r=>setTimeout(r,120))}await new Promise(r=>setTimeout(r,1500))})()`);
    const r = await evaluar(`(${revisar})()`);
    await evaluar(`document.head.insertAdjacentHTML('beforeend','<style>.floating-wpp,.usil-boton-flotante{visibility:hidden!important}</style>')`);
    const cortes = [];
    for (const y of r.uniones) cortes.push([y, await foto({ x: 3, y: Math.floor(y) - 3, width: 4, height: 6 })]);
    fs.writeFileSync(path.join(salida, `${ancho}.png`), Buffer.from(await foto({ x: 0, y: 0, width: ancho, height: Math.min(r.alto, 12000), scale: 1 / densidad }), 'base64'));
    await cdp('Page.navigate', { url: 'about:blank' });
    await pausa(300);
    for (const [y, b64] of cortes) if (await evaluar(`(${hayLinea})(${JSON.stringify(b64)})`)) r.avisos.push(`línea clara entre secciones a ${Math.round(y)}px`);
    await cdp('Browser.close').catch(() => {});
    return { ancho, ...r };
  } catch (e) {
    return { ancho, fallo: e.message };
  } finally {
    await Promise.race([fin, pausa(3000)]);
    proceso.kill();
    try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
  }
}

fs.mkdirSync(salida, { recursive: true });
const resultados = await Promise.all(MEDIDAS.map(medir));
for (const r of resultados) {
  if (r.fallo) console.log(`❌ ${r.ancho}px: no se pudo revisar (${r.fallo})`);
  else console.log(`${r.avisos.length ? '⚠️' : '✅'} ${r.ancho}px, ${r.uniones.length} uniones y ${r.formularios} formularios revisados${r.avisos.map((a) => '\n   - ' + a).join('')}`);
}
console.log(`Capturas en ${path.resolve(salida)}. Míralas: esto no compara con Figma ni prueba el envío.`);
process.exit(resultados.some((r) => r.fallo || r.avisos.length) ? 1 : 0);
