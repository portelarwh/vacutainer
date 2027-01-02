// Base dos testes do convite e da primeira entrada (entrega 9): a página publicada, montada com o endereço do receptor, contra o receptor v9 em Node.
// Relógio do receptor controlado; chaves, códigos e nomes fictícios; sem internet.
'use strict';
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const { receptor, codigo } = require('./receptor-sim.cjs');
const RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', DIA = 864e5, ok = m => console.log('ok ' + m);
const perfil = c => ({ c, n: c, celular: { op: true, man: true, ges: true, chk: true, enviar: c === 'LID' } });
const pessoas = [{ id: 'A1', n: 'Ada Fictícia', t: '1', p: 'LID' }, { id: 'P1', n: 'João Fictício', t: '1', p: 'OPER' }, { id: 'P2', n: 'Bia Fictícia', t: '1', p: 'OPER' }];
const mod = { pessoas: pessoas.map(({ id, n, t }) => ({ id, n, t })), fonte: { cadRev: 3 } };
const CADASTRO = { a: 'linha-cadastro', v: 1, id: 'cad-teste', meta: { linha: 'Linha Fictícia', geradoEm: new Date(Date.now() - DIA).toISOString(), cadRev: 3, adms: ['A1'] }, gente: pessoas, perfis: [perfil('OPER'), perfil('LID')],
  op: { ...mod, linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: '1', n: 'Turno 1', i: '06:00', f: '14:00' }], cats: [{ c: 'C1', n: 'Produto fictício', meta: 40, gel: 0 }], maqs: ['Máquina fictícia'], maqsCod: { 'Máquina fictícia': 'MF1' }, motivos: ['Setup'], motivosCod: { Setup: 'S1' }, scrapGel: ['Purga'], rev: 5 },
  man: { ...mod, linha: 'Linha Fictícia', maqs: [{ c: 'MF1', n: 'Máquina fictícia' }], modos: [], rev: 5 } };
const SEMENTE = { 'linha.meta': CADASTRO.meta, 'linha.gente': { geradoEm: CADASTRO.meta.geradoEm, cadRev: 3, gente: pessoas, perfis: CADASTRO.perfis }, 'mt.cfg': CADASTRO.op, 'mm.cfg': CADASTRO.man };

async function comPagina(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'convite-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../scripts/celular-site.mjs'), dir], { stdio: 'pipe', env: { ...process.env, LINHA_DRIVE_URL: RX, LINHA_DRIVE_TOKEN: '', LINHA_DRIVE_TOKEN_LEITURA: '' } });
  const html = fs.readFileSync(path.join(dir, 'index.html')); fs.rmSync(dir, { recursive: true, force: true });
  const pedidas = [], srv = http.createServer((q, r) => { pedidas.push(q.url); r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./plataforma/chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [], avisos = [];
    /* receptor pronto; D.modo: '' normal, 'cai' (não chega), 'perde' (grava e a resposta se perde), 'v8' (receptor ainda não atualizado) */
    const drive = ({ cadastro = true, adm = 'A1' } = {}) => {
      const props = { TOKEN: 'grava-ficticio', TOKEN_LEITURA: 'le-ficticio', PASTA_ID: 'x', ACESSO_ADM: adm }, R = receptor(props, { agora: Date.now() }), R8 = receptor(props, { agora: Date.now(), fonte: codigo('v8') }), D = { R, props, modo: '', pedidos: [] }; let n = 0;
      R.ctx.prepararAcesso(); D.textoAdm = props.ACESSO_CONVITE;
      const nu = (acao, ac, token, x) => { const r = R.post({ acao, token, aparelho: 'ap-teste', ac, ...x }); assert.equal(r.ok, true, JSON.stringify(r)); return r; };
      D.ativa = c => nu('acessoAtivar', { convite: c.id, codigo: c.codigo, senha: '7294', pedido: 'pedido-de-teste-' + String(++n).padStart(8, '0') });
      D.preparaAdm = () => (D.adm = D.ativa({ id: /Convite: (\w+)/.exec(D.textoAdm)[1], codigo: /Código: (\d{6})/.exec(D.textoAdm)[1] }));
      D.convida = (porId, papel) => nu('acessoConvidar', { porId, papel }, D.adm.chave).convite; D.lista = () => nu('acessoListar', {}, D.adm.chave).aparelhos; D.cancela = id => nu('acessoCancelar', { id }, D.adm.chave);
      if (cadastro) assert.equal(R.post({ token: 'grava-ficticio', nome: 'cadastro.json', sub: 'Gestao', conteudo: JSON.stringify(CADASTRO) }).ok, true);
      D.rota = async r => { const q = r.request(), o = q.method() === 'POST' ? JSON.parse(q.postData()) : null; if (D.modo === 'cai') return r.abort(); if (o) D.pedidos.push(o); const Q = D.modo === 'v8' ? R8 : R, j = o ? Q.post(o) : Q.get(); if (D.modo === 'perde' && o) return r.abort(); if (D.antes) await D.antes(o); return r.fulfill({ json: j }); };
      return D; };
    const celular = async (D, { ios = false, tela = false, ls = {} } = {}) => {
      const ctx = await browser.newContext({ ...devices[ios ? 'iPhone 13' : 'Pixel 7'], defaultBrowserType: undefined, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => (r.request().url() === RX ? D.rota(r) : (externos.push(r.request().url()), r.abort())));
      await ctx.addInitScript(([s, tela]) => { if (tela) Object.defineProperty(navigator, 'standalone', { get: () => true }); if (localStorage.getItem('teste')) return; localStorage.setItem('teste', '1'); localStorage.setItem('linha.instalado', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, [ls, tela]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('console', m => avisos.push(m.text())); p.on('dialog', d => { avisos.push(d.message()); d.accept(); });
      p.abre = (h = '') => p.goto(base + h); p.link = c => p.abre('#convite=' + c.id); p.ls = k => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k); p.tudo = () => p.evaluate(() => JSON.stringify(localStorage));
      p.entra = async (cod, senha = '7294', x = {}) => { if (x.conv) await p.fill('#acConv', x.conv); await p.fill('#acCod', cod); await p.fill('#acSen', senha); await p.click('#acOk'); };
      p.diz = async rx => { await p.waitForFunction(([s, f]) => new RegExp(s, f).test((document.getElementById('acMsg') || {}).textContent || ''), [rx.source, rx.flags], { timeout: 15000 }).catch(async () => assert.fail('esperava ' + rx + ', veio: ' + await p.innerText('#vl'))); };
      p.pronto = () => p.locator('h1', { hasText: /^Pronto/ }).waitFor({ timeout: 20000 }); p.comeca = async () => { await p.pronto(); await p.click('#volta'); await p.locator('#dados').waitFor(); };
      return p; };
    await fn({ base, drive, celular, pedidas, avisos, browser });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet'); ok('sem erro de JavaScript nem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
}
module.exports = { comPagina, ok, RX, DIA, CADASTRO, SEMENTE, pessoas };
