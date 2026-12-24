// Apoio dos testes dos avisos do Linha (avisos-man-lista, avisos-man-app): página publicada servida aqui, receptor do Drive simulado,
// relógio e fuso fixos. Dados fictícios. CAPTURAS=<pasta> grava as telas.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-AVISOS/exec', GRAVA = 'grava-ficticio', CAP = process.env.CAPTURAS || '';
const jor = (c, i, f) => ({ c, n: 'Turno ' + c, i, f, de: '2026-01-01', ate: '', dias: [1, 2, 3, 4, 5], junta: 30, grade: [], p: [] });
const JOR = [jor('T1', '06:00', '14:30'), jor('T2', '14:30', '23:00'), jor('T3', '23:00', '06:00')];
const PESSOAS = [{ id: '9002', n: 'João', t: 'T1' }, { id: '9003', n: 'Bia', t: 'T2' }, { id: '9004', n: 'Caio', t: 'T3' }, { id: '9005', n: 'Rui', t: '' }];
const CFGM = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }], modos: [{ c: 'M1', n: 'Desgaste' }], pessoas: PESSOAS, rev: 9e15 };
const CFGO = { linha: 'Linha 3', unidade: 'mil', junta: 30, turnos: JOR, jornadas: JOR, turnosVig: [], cats: [{ c: 'C1', n: 'Produto', meta: 50, gel: 0 }], maqs: ['Máquina 1'], motivos: ['Falha'], scrapGel: ['Outros'], pessoas: PESSOAS, rev: 9e15 };
const at = (id, o) => ({ id, tec: 'João', tecId: '9002', eq: 'EQ1', mf: 'M1', mfTxt: '', parou: false, ini: '2026-12-14T08:00', fim: '2026-12-14T08:40', sint: 'Falha', causa: 'x', acao: 'y', pecas: '', sit: 'concluida', comPend: false, motivoPend: '', pontos: [], troca: false, pecasT: [], obs: '', fotos: [], osId: '', tipo: 'corretiva', cond: 'linha', criadoEm: '2026-12-14T11:00:00.000Z', atualizadoEm: '2026-12-14T11:40:00.000Z', enviado: false, ...o });
const rot = (id, o) => ({ id, data: '2026-12-14', tec: 'João', tecId: '9002', linhas: [{ id: 'l1', cat: 'limpeza', tipo: 'outros', min: 30, ini: '09:00' }], fechada: false, enviado: false, criadoEm: '2026-12-14T12:00:00.000Z', atualizadoEm: '2026-12-14T12:30:00.000Z', ...o });

async function montar() {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'lin-avisos-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const pagina = fs.readFileSync(path.join(site, 'index.html')); fs.rmSync(site, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { if (q.url.split('?')[0] !== '/') { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(pagina); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const browser = await chromium.launch(require('./chromium.cjs')()), base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
  /* o: hora (relógio de São Paulo), ls (o que muda no aparelho), w/h, tema, R (receptor simulado; liga o backup), corpos (pedidos), livre (relógio anda) */
  const abrir = async (o = {}) => {
    const ctx = await browser.newContext({ viewport: { width: o.w || 390, height: o.h || 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', colorScheme: o.tema || 'light' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
    if (o.R) await ctx.route(URL_RX + '*', r => { const q = r.request(); let j; if (q.method() === 'GET') j = o.R.get(); else { const c = JSON.parse(q.postData()); j = o.R.post(c); (o.corpos || []).push({ ...c, resp: j }); } return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
    if (o.init) await ctx.addInitScript(o.init[0], o.init[1]);
    await ctx.clock.install({ time: new Date((o.hora || '2026-12-14T14:05') + ':00-03:00') });
    const ls = { 'linha.instalado': '1', 'linha.eu.depois': '1', 'mm.cfg': CFGM, 'mt.cfg': CFGO, 'mm.tec': '"João"', 'mm.tecId': '"9002"', ...(o.R ? { 'linha.backup': { url: URL_RX, token: GRAVA, ap: 'cel1', auto: true, arq: true }, 'linha.bk': { ok: '2026-12-14', em: '2026-12-14T17:00:00.000Z' } } : {}), ...(o.ls || {}) };
    await ctx.addInitScript(s => { if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); for (const [k, v] of Object.entries(s)) if (v != null) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, ls);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(base); await p.locator('.mods2').waitFor(); return p;
  };
  const man = async p => { await p.click('[data-m="man"]'); await p.locator('#novo').waitFor(); };
  const foto = async (p, nome) => { if (!CAP) return; fs.mkdirSync(CAP, { recursive: true });
    for (const tema of ['light', 'dark']) for (const [w, h] of [[360, 640], [390, 844]]) { await p.emulateMedia({ colorScheme: tema }); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(80); await p.screenshot({ path: path.join(CAP, `${nome}-${w}-${tema === 'light' ? 'claro' : 'escuro'}.png`) }); }
    await p.emulateMedia({ colorScheme: 'light' }); await p.setViewportSize({ width: 390, height: 844 }); };
  /* sem rolagem lateral, alvo de 44 px e nada cortado dentro de s */
  const medir = (p, s) => p.evaluate(s => { const c = document.querySelector(s), V = [...c.querySelectorAll('button')].filter(e => e.offsetParent); return { lat: document.documentElement.scrollWidth - innerWidth, baixos: V.filter(e => e.getBoundingClientRect().height < 44).map(e => e.textContent.trim()), corta: [c, ...c.querySelectorAll('*')].filter(e => e.offsetParent && getComputedStyle(e).overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 1).map(e => e.id || e.className) }; }, s);
  return { abrir, base, man, foto, medir, erros, externos, fim: async () => { await browser.close(); srv.close(); } };
}
const novoReceptor = () => receptor({ TOKEN: GRAVA, TOKEN_LEITURA: 'le-ficticio', PASTA_ID: 'x' });
module.exports = { montar, novoReceptor, at, rot, JOR, PESSOAS, CFGM, CFGO, GRAVA, URL_RX };
