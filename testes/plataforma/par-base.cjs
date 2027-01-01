// Base dos testes do painel de paradas do operador (celular/painel): o Linha no navegador contra o receptor v9 em Node. Relógio do celular controlado, dados e token fictícios, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const { receptor } = require('../receptor-sim.cjs');
const ok = m => console.log('ok ' + m), RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', SITE = path.resolve(__dirname, '../../scripts/celular-site.mjs');
const T0 = Date.parse('2026-12-23T17:05:00Z'), MIN = 6e4;   // 14:05 de quarta, 2º turno (14:00 às 22:00)
const perfil = (c, x) => ({ c, n: c === 'OPER' ? 'Operador' : 'Líder', celular: { op: true, man: false, ges: false, chk: true, cad: true, enviar: false, ...x } });
const GENTE = { geradoEm: '2026-12-23T12:00:00.000Z', cadRev: 7, perfis: [perfil('OPER', { par: true }), perfil('LID', { man: true, ges: true })],
  gente: [{ id: 'P1', n: 'Ana Fictícia', t: '2', p: 'OPER' }, { id: 'P2', n: 'Beto Fictício', t: '2', p: 'OPER' }, { id: 'L1', n: 'Lia Fictícia', t: '2', p: 'LID' }] };
const J = (c, n, i, f) => ({ c, n, i, f, de: '2026-01-01', ate: '', dias: [], grade: [], p: [], junta: 30 });
const MAQS = [['MET', 'Metro'], ['FOR', 'Formadora'], ['ENV', 'Envasadora'], ['TAM', 'Tampadora'], ['ROT', 'Rotuladora'], ['EMB', 'Embaladora'], ['MET-01', 'Esteira do metro'], ['MET-02', 'Sensor de entrada'], ['ENV-01', 'Bomba de gel']].map(([c, n]) => ({ c, n }));
const MOTIVOS = ['Ajuste de máquina', 'Falha elétrica', 'Falha mecânica', 'Falta de operador', 'Falta de tampa', 'Limpeza', 'Setup', 'Tubo preso', 'Troca de rolo'];
const OPCFG = { linha: 'Linha Fictícia', unidade: 'mil', junta: 30, turnos: [J('1', '1º turno', '06:00', '14:00'), J('2', '2º turno', '14:00', '22:00'), J('3', '3º turno', '22:00', '06:00')], jornadas: [J('1', '1º turno', '06:00', '14:00'), J('2', '2º turno', '14:00', '22:00'), J('3', '3º turno', '22:00', '06:00')],
  turnosVig: [], cats: [{ c: '0001', n: 'Produto fictício', meta: 50, gel: 0 }], maqs: MAQS.map(x => x.n), maqsCod: Object.fromEntries(MAQS.map(x => [x.n, x.c])), motivos: MOTIVOS, pessoas: [], scrapGel: ['Outros'], rev: 5 };
const MANCFG = { linha: 'Linha Fictícia', maqs: MAQS, modos: [{ c: 'F1', n: 'Desgaste' }], pessoas: [], rev: 5 };
const PAINEL = { geradoEm: GENTE.geradoEm, cadRev: 7, botoes: { parada: '101', manutencao: '202', insumo: '303', outro: '' }, maqs: ['MET', 'FOR', 'ENV', 'TAM', 'ROT', 'EMB'] };

// fn({ drive, celular, ate, pagina }): monta o Linha, abre o navegador e confere no fim que não houve erro de JavaScript nem pedido à internet
async function comPainel(fn) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'par-painel-')), env = { ...process.env, LINHA_DRIVE_TOKEN: '', LINHA_DRIVE_URL: '', LINHA_DRIVE_TOKEN_LEITURA: '' };
  execFileSync(process.execPath, [SITE, '--arquivo', path.join(tmp, 'Linha.html')], { stdio: 'pipe', env });
  const LINHA = fs.readFileSync(path.join(tmp, 'Linha.html')); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((_q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    // modo: '' normal, 'cai' (não chega), 'perde' (grava e a resposta se perde), 'v8' (receptor que não anuncia registros)
    const drive = () => {
      const R = receptor({ TOKEN: 'grava-ficticio', PASTA_ID: 'pasta-ficticia' }, { agora: T0 }), D = { R, modo: '', pedidos: [], adianta: 0 };
      D.rota = async r => { const q = r.request(), post = q.method() === 'POST', o = post ? JSON.parse(q.postData()) : null;
        if (D.modo === 'cai') return r.abort(); if (D.relogio) R.sim.agora = await D.relogio() + D.adianta;
        if (!post) { const g = R.get(); if (D.modo === 'v8') { delete g.registros; g.v = 8; } return r.fulfill({ json: g }); }
        if (o.acao === 'regEnviar') D.pedidos.push(o); const j = o.acao === 'regEnviar' && D.troca ? { ok: true, v: 9, agora: new Date(R.sim.agora).toISOString(), resultados: o.reg.registros.map(x => ({ id: x.id, ok: true, ...D.troca })) } : R.post(o); return D.modo === 'perde' && o.acao === 'regEnviar' ? r.abort() : r.fulfill({ json: j }); };
      D.regs = (dia = '2026-12-23') => Object.values((R.json('Registros/' + dia + '.json') || { itens: {} }).itens); return D; };
    const celular = async (D, { eu = 'P1', maq = 'MET', ls = {}, t = T0, tela = { width: 360, height: 740 }, abre = true, tema = 'claro' } = {}) => {
      const ctx = await browser.newContext({ viewport: tela, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', serviceWorkers: 'block' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => D && r.request().url() === RX ? D.rota(r) : (externos.push(r.request().url()), r.abort()));
      await ctx.clock.install({ time: new Date(t) });
      const S = { 'linha.instalado': '1', 'linha.tema': JSON.stringify(tema), 'linha.eu': eu, 'linha.gente': GENTE, 'mt.cfg': OPCFG, 'mm.cfg': MANCFG, 'linha.painel': PAINEL, 'linha.par.maq': maq ? { [eu]: { c: maq, n: MAQS.find(x => x.c === maq).n } } : {},
        'linha.meta': { linha: 'Linha Fictícia', geradoEm: GENTE.geradoEm, cadRev: 7, adms: ['L1'] }, ...(D ? { 'linha.backup': { url: RX, token: 'grava-ficticio', auto: true, arq: true } } : {}), ...ls };
      await ctx.addInitScript(s => { if (location.protocol !== 'http:' || localStorage.getItem('teste')) return; localStorage.setItem('teste', '1'); for (const [k, v] of Object.entries(s)) if (v !== null) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, S);
      const m = await ctx.newPage(); m.on('pageerror', e => erros.push(e.message)); m.on('dialog', d => d.accept()); if (D) D.relogio = () => m.evaluate(() => Date.now()).catch(() => T0);
      m.abre = async () => { await m.goto(base + '/Linha.html'); await m.locator('#p, #vl > *').first().waitFor(); };
      m.tela = () => m.evaluate(() => document.querySelector('#p')?.dataset.tela || 'menu');
      m.regs = () => m.evaluate(() => JSON.parse(localStorage.getItem('linha.par') || '[]'));
      m.passa = async ms => { if (ms > MIN) { await m.clock.fastForward(ms - 2000); ms = 2000; } await m.clock.runFor(ms); };   // salto longo: cada relógio bate uma vez, como no celular que volta da tela apagada
      m.bt = b => m.locator(`[data-b="${b}"]`); m.volta = () => m.locator('[data-volta]'); m.desf = () => m.locator('[data-desf]');
      if (abre) await m.abre(); return m; };
    const ate = async (f, oque) => { for (let i = 0; i < 300; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 25)); } assert.fail('não aconteceu: ' + oque); };
    await fn({ browser, base, drive, celular, ate });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
}
module.exports = { comPainel, ok, T0, MIN, GENTE, OPCFG, MANCFG, PAINEL, MAQS };
