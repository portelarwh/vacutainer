// Operação no celular: duas abas fotografam o quadro do mesmo turno (QUADRO-DUAS-ABAS, 25/12/2026). A foto que esta aba não mostrou só é trocada com resposta da pessoa.
// Dados fictícios, relógio fixo e sem rede externa.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const TURNO = (id, dono, x = {}) => ({ id, data: '2026-12-18', turno: 'T1', operador: 'Ana Fictícia', operadorId: dono, cat: 'C1', lote: 'L1', op: '', fechado: false, slots: [{ de: '06:00', ate: '07:00', i: 360, min: 60, real: 40, par: [{ id: 'q1', min: 5, mot: 'x', maq: '', obs: '' }] }, { de: '07:00', ate: '08:00', i: 420, min: 60, real: null, par: [] }], scrapModo: 'total', scrapTotal: null, scrapMaq: {}, gel: { aplicadoKg: null, itens: {} }, foto: null, obs: '', criadoEm: '2026-12-18T09:00:00.000Z', ...x });
const GENTE = { geradoEm: '2026-12-17T12:00:00.000Z', perfis: [{ c: 'OPER', n: 'Operador', celular: { op: true, man: true, ges: true, chk: true, enviar: false } }], gente: [{ id: 'P1', n: 'Ana Fictícia', t: '1', p: 'OPER' }] };
const LS = { 'linha.instalado': '1', 'linha.eu': 'P1', 'linha.gente': GENTE, 'mt.cfg': { rev: 9e15, linha: 'Linha Fictícia', turnos: [{ c: 'T1', n: '1º turno', i: '06:00', f: '14:00' }], cats: [], maqs: [] }, 'mt.turnos': [TURNO('t1', 'P1')] };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'quadro-abas-')), arq = path.join(tmp, 'Linha.html'); let browser;
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' }); const app = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); }), erros = [], externos = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')()); const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html';
    for (const semTrava of [false, true]) {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }); await ctx.clock.setFixedTime(new Date('2026-12-18T10:20:00-03:00'));
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(([s, L]) => { if (!localStorage.getItem('teste.ini')) { localStorage.setItem('teste.ini', '1'); for (const k in L) localStorage.setItem(k, typeof L[k] === 'string' ? L[k] : JSON.stringify(L[k])); } if (s) Object.defineProperty(Navigator.prototype, 'locks', { get: () => undefined, configurable: true }); }, [semTrava, LS]);
      const entra = async p => { await p.waitForSelector('[data-m="op"], [data-continua], #foto', { state: 'attached' }); if (await p.locator('[data-m="op"]').count()) await p.click('[data-m="op"]'); await p.waitForSelector('main', { state: 'attached' }); if (!await p.locator('#foto').count()) { const x = p.locator('[data-continua="t1"], #lancar').first(); await x.click({ timeout: 5000 }).catch(async e => { throw Error(await p.locator('body').innerText()); }); } };
      const abrir = async () => { const p = await ctx.newPage(); p.falas = []; p.sim = true; p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => { p.falas.push(d.message()); return p.sim ? d.accept() : d.dismiss(); }); await p.goto(base); await entra(p); await p.locator('#foto').waitFor({ state: 'attached' }); return p; };
      const cor = p => p.evaluate(async () => { const b = await FotoDB.ler('f' + TURNOS[0].id); if (!b) return ''; const i = await createImageBitmap(b), c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 1, 1); const [r, v, a] = g.getImageData(0, 0, 1, 1).data; return r > 150 ? 'vermelha' : v > 150 ? 'verde' : a > 150 ? 'azul' : 'outra'; });
      const tira = async (p, c) => { const b64 = await p.evaluate(c => { const k = document.createElement('canvas'); k.width = k.height = 20; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 20, 20); return k.toDataURL('image/png').split(',')[1]; }, c); await p.locator('#foto').setInputFiles({ name: 'q.png', mimeType: 'image/png', buffer: Buffer.from(b64, 'base64') }); await p.waitForTimeout(500); };
      const a = await abrir(), b = await abrir(), OUTRA = /já tem outra foto do quadro/;
      await tira(a, '#f00'); assert.equal(await cor(a), 'vermelha'); assert.ok(!a.falas.some(x => OUTRA.test(x)), 'a primeira não pergunta');
      await tira(a, '#0f0'); assert.equal(await cor(a), 'verde'); assert.ok(!a.falas.some(x => OUTRA.test(x)), 'trocar a própria não pergunta');
      b.sim = false; await tira(b, '#00f'); assert.ok(b.falas.some(x => OUTRA.test(x)), 'pergunta antes de trocar a que não viu'); assert.equal(await cor(b), 'verde', 'Cancelar deixa a guardada');
      b.falas.length = 0; await tira(b, '#00f'); assert.ok(!b.falas.some(x => OUTRA.test(x)), 'a guardada passou a aparecer: trocar é decisão da pessoa'); assert.equal(await cor(b), 'azul');
      a.falas.length = 0; a.sim = false; await tira(a, '#f00'); assert.ok(a.falas.some(x => OUTRA.test(x)), 'a da outra aba, com o turno já com foto, também pergunta'); assert.equal(await cor(a), 'azul');
      await tira(b, '#0f0'); a.falas.length = 0; a.sim = true; await tira(a, '#f00'); assert.ok(a.falas.some(x => OUTRA.test(x))); assert.equal(await cor(a), 'vermelha', 'OK troca');
      /* as duas no mesmo instante: só uma entra sem pergunta */
      const n = await abrir(), o = await abrir(); await n.evaluate(() => FotoDB.abrir().then(d => new Promise(r => { const t = d.transaction('fotos', 'readwrite'); t.objectStore('fotos').clear(); t.oncomplete = r; }))); await n.reload(); await o.reload();
      for (const p of [n, o]) { await entra(p); await p.locator('#foto').waitFor({ state: 'attached' }); p.falas.length = 0; p.sim = false; }
      if (!semTrava) { await Promise.all([tira(n, '#f00'), tira(o, '#00f')]); assert.equal([n, o].filter(p => p.falas.some(x => OUTRA.test(x))).length, 1, 'uma das duas pergunta'); }
      await ctx.close(); console.log('ok quadro em duas abas: pergunta antes de trocar a foto que esta aba não mostrou' + (semTrava ? ', sem Web Locks' : ''));
    }
    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
  } finally { if (browser) await browser.close(); srv.close(); }
  console.log('ok linha-quadro-abas');
})().catch(e => { console.error(e.message ? e.stack.slice(0, 2500) : e); process.exit(1); });
