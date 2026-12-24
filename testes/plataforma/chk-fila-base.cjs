// Base dos testes da fila do checklist por turno: o Linha no navegador contra o receptor em Node (v7, ou o v6 real de testes/amostras/receptor-v6.gs,
// cópia do CELULAR/receptor-drive.gs de 21/12/2026). Relógio do celular controlado, dados e token fictícios, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const { receptor } = require('../receptor-sim.cjs'), H = require('../../scripts/html.cjs');
const ok = m => console.log('ok ' + m), V6 = fs.readFileSync(path.resolve(__dirname, '../amostras/receptor-v6.gs'), 'utf8'), RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', SITE = path.resolve(__dirname, '../../scripts/celular-site.mjs');
const T0 = Date.parse('2026-12-24T01:00:00Z');   // 22:00 do dia 23, 3º turno
const perfil = (c, enviar) => ({ c, n: c, celular: { op: true, man: true, ges: true, chk: true, enviar } });
const GENTE = { geradoEm: '2026-12-23T12:00:00.000Z', perfis: [perfil('OPER', false), perfil('LID', true)],
  gente: [{ id: 'P1', n: 'Ana Fictícia', t: '3', p: 'OPER' }, { id: 'P2', n: 'Beto Fictício', t: '3', p: 'OPER' }, { id: 'L1', n: 'Lia Fictícia', t: '3', p: 'LID' }] };
const BASE = ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'];
const DOC = (id, x = {}) => ({ a: 'linha-checklist', v: 1, id, nome: 'Metro do turno', dia: '2026-12-23', turno: '3', prazo: '2026-12-24T05:00:00-03:00', modo: 'livre', criadoEm: '2026-12-24T00:59:00Z', pessoas: ['P1', 'P2'],
  lista: BASE.concat('MET-01', 'MET-02', 'MET-03').map(i => ({ id: i, cat: i.slice(0, 3), o: 'Atividade ' + i, min: 5, nivel: 1, equip: 'METRO', gmp: false })), ...x });

// fn({ drive, celular, aba, pronto, … }): monta o Linha, abre o navegador e confere no fim que não houve erro de JavaScript nem pedido à internet
async function comLinha(fn) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chk-fila-')), env = { ...process.env, LINHA_DRIVE_TOKEN: 'token-gravacao-ficticio', LINHA_DRIVE_URL: '', LINHA_DRIVE_TOKEN_LEITURA: '' };
  execFileSync(process.execPath, [SITE, tmp], { stdio: 'pipe', env }); execFileSync(process.execPath, [SITE, '--arquivo', path.join(tmp, 'Linha.html')], { stdio: 'pipe', env });
  const LINHA = fs.readFileSync(path.join(tmp, 'Linha.html')), pagina = fs.readFileSync(path.join(tmp, 'index.html'), 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
  const PLATAFORMA = fs.readFileSync(H.FILE), REGRAS = H.current().text('celular/turno-regras');
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? LINHA : PLATAFORMA); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];

    // Drive novo com receptor v7; modo: '' normal, 'cai' (não chega), 'perde' (grava e a resposta se perde), 'semLer' (só a leitura falha), 'v6' (o .gs da versão 6, no mesmo projeto)
    const drive = () => {
      const props = { TOKEN: 'grava-ficticio', PASTA_ID: 'pasta-ficticia' }, R = receptor(props, { agora: T0 }), R6 = receptor(props, { agora: T0, fonte: V6 }), D = { R, props, modo: '', pedidos: [] };
      D.rota = async r => { const q = r.request(), post = q.method() === 'POST', o = post ? JSON.parse(q.postData()) : null;
        if (D.modo === 'cai' || (D.modo === 'semLer' && post && o.acao === 'chkLer')) return r.abort(); if (post) D.pedidos.push(o);
        const Q = D.modo === 'v6' ? R6 : R; if (!post) return r.fulfill({ json: Q.get() });
        if (D.antes && await D.antes(o, r)) return;   // o gancho pode responder no lugar do receptor
        const j = Q.post(o); if (D.modo === 'perde' && /^chk(Responder|Grupo|Enviar)$/.test(o.acao)) return r.abort(); return r.fulfill({ json: j }); };
      D.acoes = () => D.pedidos.map(o => o.acao).filter(a => /^chk/.test(a)); D.doc = id => R.json('Checklist/turno/' + id + '.json'); return D; };
    const celular = async (D, { eu = 'P1', adm = false, ls = {} } = {}) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', serviceWorkers: 'block' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.request().url() === RX ? D.rota(r) : (externos.push(r.request().url()), r.abort()));
      await ctx.clock.install({ time: new Date(T0) });
      const S = { 'linha.instalado': '1', 'linha.eu': eu, 'linha.gente': GENTE, 'linha.backup': { url: RX, token: 'grava-ficticio', auto: true, arq: true }, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: GENTE.geradoEm, cadRev: 7, adms: ['L1'] }, ...(adm ? { 'linha.gestao.adm': '1', 'linha.gestao.admId': 'L1' } : {}), ...ls };
      await ctx.addInitScript(s => { if (localStorage.getItem('teste')) return; localStorage.setItem('teste', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, S);
      return aba(ctx); };
    const aba = async ctx => {
      const m = await ctx.newPage(); m.on('pageerror', e => erros.push(e.message)); m.on('dialog', d => d.accept());
      // t('nome', ...args): chama a API e volta o resultado, ou {recusou, motivo} quando ela rejeita
      m.t = (f, ...a) => m.evaluate(async ([f, a]) => { try { const r = await VAC_LINHA_TURNO[f](...a); return r === undefined ? null : r; } catch (e) { return { recusou: e.erro || String(e), motivo: e.message }; } }, [f, a]);
      m.sit = async (id, item) => m.evaluate(async ([id, item]) => VAC_TURNO_REGRAS.situacao(await VAC_LINHA_TURNO.abrir(id)).porItem[item], [id, item]);
      m.abre = async () => { await m.goto(base + '/Linha.html'); await m.locator('#dados').waitFor(); }; await m.abre(); return m; };
    const ate = async (f, oque) => { for (let i = 0; i < 400; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 25)); } assert.fail('não aconteceu: ' + oque); };
    const respostas = (D, id = 'chk-1') => D.doc(id).respostas.map(r => r.item + ':' + r.v + ':' + r.porId);
    // Drive com cadastro publicado e checklists enviados pela líder
    const pronto = async (...ids) => { const D = drive(), l = await celular(D, { eu: 'L1', adm: true }); let k = 0;
      for (const id of ids) { const r = await l.t('enviarDoc', DOC(id, { turno: String(3 - k++) })); assert.equal(r.ok, true, JSON.stringify(r)); } return { D, l }; };

    await fn({ browser, base, pagina, REGRAS, drive, celular, aba, ate, pronto, respostas });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
}
module.exports = { comLinha, ok, DOC, GENTE, T0, V6, R_OK: (item, x = {}) => ({ acao: 'responder', item, v: 'ok', ...x }) };
