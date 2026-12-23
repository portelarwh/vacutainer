// Checklist por turno: base comum dos testes das telas do celular (chk-enviar, chk-parecer, chk-juntos, chk-concluir, chk-parecer-t5). Receptor v7 de verdade em Node,
// relógio controlado, dados e token fictícios, sem internet. CAPTURAS=pasta grava as telas; PARTE=nome[,nome] roda só essas; TEMPO=1 mostra a duração.
// Falha intermitente: cada parte que falha diz o passo (trecho do teste) e o estado de cada tela aberta por ela; a última linha repete parte e passo.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process'), { AsyncLocalStorage } = require('async_hooks');
const { receptor } = require('../receptor-sim.cjs'), H = require('../../scripts/html.cjs');
const ok = m => console.log('ok ' + m), RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', SITE = path.resolve(__dirname, '../../scripts/celular-site.mjs');
const T0 = Date.parse('2026-12-24T01:00:00Z');   // 22:00 do dia 23, 3º turno
const perfil = (c, n, enviar) => ({ c, n, celular: { op: true, man: true, ges: true, chk: true, enviar } });
const GENTE = { geradoEm: '2026-12-23T12:00:00.000Z', perfis: [perfil('OPER', 'Operador', false), perfil('LID', 'Líder', true)],
  gente: [['P1', 'Ana Fictícia', '3', 'OPER'], ['P2', 'Beto Fictício', '3', 'OPER'], ['P3', 'Ana Fictícia', '3', 'OPER'], ['P4', 'Caio Fictício', '1', 'OPER'], ['L1', 'Lia Fictícia', '3', 'LID'], ['L2', 'Nina Fictícia', '1', 'LID']].map(([id, n, t, p]) => ({ id, n, t, p })) };
const TURNOS = [{ c: '1', n: '1º turno', i: '06:00', f: '14:00' }, { c: '2', n: '2º turno', i: '14:00', f: '22:00' }, { c: '3', n: '3º turno', i: '22:00', f: '06:00' }];
const { itens, centerline, categorias } = require('../../docs/checklist-3-niveis/itens.json');
const MODELOS = { a: 'linha-modelos', v: 1, id: 'mod-1', rev: 1, geradoEm: '2026-12-23T12:00:00.000Z', cil: { categorias, itens: itens.map(i => ({ ...i, ativo: true })), centerline }, form: { modelos: [] } };

// onde parou: a linha do teste mais perto da falha e o comando naquela coluna (as linhas têm vários passos)
const passoDe = e => { const p = [...String(e && e.stack || '').matchAll(/\(?(\/[^\s():]+\.cjs):(\d+):(\d+)/g)].filter(x => !/node_modules/.test(x[1])), q = p.find(x => !/chk-telas-base/.test(x[1])) || p[0]; if (!q) return 'passo não identificado'; try { return path.basename(q[1]) + ':' + q[2] + ':' + q[3] + ' » ' + fs.readFileSync(q[1], 'utf8').split('\n')[q[2] - 1].slice(q[3] - 1).slice(0, 160); } catch (x) { return q[0]; } };
const estado = async m => { if (m.isClosed()) return 'fechada'; let t; try { return await Promise.race([new Promise((_, n) => { t = setTimeout(() => n(new Error('a tela não respondeu em 3 s')), 3000); }), m.evaluate(() => { const x = s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim().slice(0, 200) : null; }, f = document.activeElement;
  return { rota: location.hash, titulo: x('#c h1'), linha: x('#c header p'), msg: x('#tnMsg'), porque: x('#tnPorque'), pend: x('#tnPend'), folha: x('.ov'), recusado: x('[data-recusado]'), novos: document.querySelectorAll('[data-novo]').length, foco: f && (f.id || f.dataset.a || f.tagName), oculta: document.visibilityState, rede: navigator.onLine, travados: [...document.querySelectorAll('#c button:disabled')].map(b => b.dataset.a || b.id), relogio: new Date().toISOString() }; })]); } catch (e) { return 'sem estado: ' + String(e.message || e).split('\n')[0]; } finally { clearTimeout(t); } };

module.exports = async function rodar(nome, monta) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'chk-telas-')); execFileSync(process.execPath, [SITE, '--arquivo', path.join(tmp, 'Linha.html')], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(path.join(tmp, 'Linha.html')); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? LINHA : fs.readFileSync(H.FILE)); });
  const telas = new AsyncLocalStorage(); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    // modo: '' normal, 'cai' (não chega), 'perde' (grava e a resposta se perde), 'preso' (só a resposta de evento falha), 'semFoto' (a foto não sobe), 'v6' (sem checklist)
    const drive = () => { const R = receptor({ TOKEN: 'grava-ficticio', PASTA_ID: 'pasta-ficticia' }, { agora: T0 }), D = { R, modo: '', pedidos: [] };
      D.rota = async r => { const q = r.request(), post = q.method() === 'POST', o = post ? JSON.parse(q.postData()) : null; if (D.modo === 'cai') return r.abort(); if (post) D.pedidos.push(o);
        if (!post) { const g = R.get(); if (D.modo === 'v6') { delete g.chk; g.v = 6; } return r.fulfill({ json: g }); }
        if (D.modo === 'preso' && /^chk(Responder|Grupo|Editar)$/.test(o.acao)) return r.abort();
        if (D.modo === 'semFoto' && o.acao === 'chkFoto' && !o.chk.ler) return r.abort();
        if (D.foto && o.acao === 'chkFoto' && !o.chk.ler) return r.fulfill({ json: { ok: false, v: 7, erro: 'grande' } });
        const j = R.post(o); return D.modo === 'perde' && o.acao === 'chkEnviar' ? r.abort() : r.fulfill({ json: j }); };
      D.acoes = () => D.pedidos.map(o => o.acao).filter(a => /^chk/.test(a)); D.ids = () => ((R.pasta('Checklist/turno') || {}).arquivos || []).map(a => a.nome).filter(n => n !== 'indice.json').map(n => n.replace('.json', '')); D.doc = id => R.json('Checklist/turno/' + id + '.json'); return D; };
    const celular = async (D, { eu = 'L1', adm = eu === 'L1', w = 390, h = 844, ls = {}, agora = T0, html = null } = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', serviceWorkers: 'block' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.request().url() === RX ? D.rota(r) : (externos.push(r.request().url()), r.abort())); if (html) await ctx.route('**/Linha.html', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: html })); await ctx.clock.install({ time: new Date(agora) });
      const S = { 'linha.instalado': '1', 'linha.eu': eu, 'linha.gente': GENTE, 'linha.modelos': MODELOS, 'mt.cfg': { rev: 9e15, linha: 'Linha Fictícia', turnos: TURNOS, cats: [], maqs: [] }, 'linha.backup': { url: RX, token: 'grava-ficticio', auto: true, arq: true }, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: GENTE.geradoEm, cadRev: 7, adms: ['L1'] }, ...(adm ? { 'linha.gestao.adm': '1', 'linha.gestao.admId': 'L1' } : {}), ...ls };
      // pedidos a caminho: o relógio do teste anda muito mais rápido que o de verdade; sem esperar a resposta, uma pausa da máquina virava "O Drive demorou demais". Pedido preso de propósito (mais de 2 s) não segura
      const voo = new Map(); ctx.on('request', r => { if (r.url() === RX) voo.set(r, Date.now()); }); for (const n of ['requestfinished', 'requestfailed']) ctx.on(n, r => voo.delete(r));
      await ctx.addInitScript(s => { if (localStorage.getItem('teste')) return; localStorage.setItem('teste', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, S);
      const m = await ctx.newPage(); telas.getStore()?.push([eu, m, D]); m.setDefaultTimeout(8000); m.on('pageerror', e => erros.push(e.message));
      m.t = (f, ...a) => m.evaluate(async ([f, a]) => { try { const r = await VAC_LINHA_TURNO[f](...a); return r === undefined ? null : r; } catch (e) { return { recusou: e.erro || String(e), motivo: e.message }; } }, [f, a]);
      m.chegou = async () => { while ([...voo.values()].some(t => Date.now() - t < 2000)) await new Promise(r => setTimeout(r, 4)); }; m.menu = async () => { await m.goto(base + '/Linha.html'); await m.locator('#dados').waitFor(); }; m.chk = async () => { await m.click('[data-m="chk"]'); await m.locator('#c h1').waitFor(); };
      m.a = (a, x = '') => m.locator(`[data-a="${a}"]${x}`); m.h = t => m.locator('#c h1', { hasText: t }).waitFor(); m.sub = t => m.locator('#c header p', { hasText: t }).waitFor(); m.rota = () => m.evaluate(() => location.hash);
      m.diz = async re => { await ate(async () => re.test(await m.locator('#tnMsg').textContent({ timeout: 200 }).catch(() => '')), 'mensagem ' + re + ', veio: ' + await m.locator('#tnMsg').textContent({ timeout: 200 }).catch(() => '(nenhuma)')); };
      m.foto = async nome => { if (!process.env.CAPTURAS) return; for (const l of [390, 360]) { await m.setViewportSize({ width: l, height: h }); await m.setViewportSize({ width: l, height: Math.max(h, await m.evaluate(() => document.documentElement.scrollHeight)) }); for (const t of ['claro', 'escuro']) { await m.evaluate(t => { document.documentElement.dataset.tema = t; }, t); await m.screenshot({ path: path.join(process.env.CAPTURAS, nome + '-' + l + '-' + t + '.png') }); } } await m.setViewportSize({ width: w, height: h }); await m.evaluate(() => { delete document.documentElement.dataset.tema; }); };
      await m.menu(); await m.chk(); return m; };
    const ate = async (f, oque) => { for (let i = 0; i < 300; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 25)); } assert.fail('não aconteceu: ' + oque); };
    // sem rolagem lateral, alvos de 44 px e nada escondido atrás do rodapé fixo
    const cabe = async (m, onde) => { const r = await m.evaluate(() => { const V = [...document.querySelectorAll('#c button,#c input,#c textarea,#c summary,.ov button,.ov input:not([type=checkbox])')].filter(b => b.getClientRects().length && !b.closest('label.tn-p')).concat([...document.querySelectorAll('label.tn-p')]);
      return { larg: document.documentElement.scrollWidth - innerWidth, ruins: V.filter(b => { const q = b.getBoundingClientRect(); return q.height < 43.5 || q.width < 43.5; }).map(b => (b.dataset.a || b.id || b.tagName) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)), cortados: V.filter(b => b.scrollWidth > b.clientWidth + 1 && b.tagName === 'BUTTON').map(b => b.textContent) }; });
      assert.ok(r.larg <= 0, onde + ': rolagem lateral ' + r.larg); assert.deepEqual(r.ruins, [], onde + ': alvo menor que 44'); assert.deepEqual(r.cortados, [], onde + ': texto cortado'); const t = await m.evaluate(() => document.body.innerText); assert.ok(!/—|undefined|NaN|\[object/.test(t), onde + ': ' + (t.match(/.{0,30}(—|undefined|NaN|\[object).{0,30}/) || [''])[0]); };
    const cel = (m, eq, n) => m.locator(`[data-a="celula"][data-eq="${eq}"][data-n="${n}"]`), passo = async (m, n) => { await m.a('passo').click(); await ate(async () => await m.rota() === '#montar/' + n, 'passo ' + n); if (n < 4) await m.sub(n + ' de 3'); else await m.h('Dividir'); };
    const pronto = async x => { const D = drive(), m = await celular(D, x); await m.t('sincronizar'); await ate(() => D.R.json('Checklist/cadastro.json'), 'cadastro publicado'); await ate(async () => await m.a('novo').isEnabled(), 'botão de montar ligado'); D.pedidos.length = 0; return { D, m }; };
    const montaChk = async (m, { t = '3', cels = [['METRO', 1]] } = {}) => { await m.a('novo').click(); await m.sub('1 de 3'); for (const [e, n] of cels) await cel(m, e, n).click(); await passo(m, 2); await passo(m, 3); await m.a('turno', `[data-k="${t}"]`).click(); };
    // Voltar do Android com a folha aberta: fecha a folha, a tela é a mesma e o próximo Voltar anda uma tela
    const volta = async (m, onde) => { await m.locator('.ov').waitFor(); const r = await m.rota(), h1 = await m.locator('#c h1').innerText(), y = await m.evaluate(() => history.state && history.state.vacD); await m.evaluate(() => history.back()); await m.locator('.ov').waitFor({ state: 'detached' }); await new Promise(r => setTimeout(r, 120));
    assert.deepEqual([await m.rota(), await m.locator('#c h1').innerText(), await m.evaluate(() => history.state && history.state.vacD)], [r, h1, y], onde + ': só a folha fecha'); };
    const envia = async m => { await m.a('enviar').click(); await m.a('mandar').click(); };

    const partes = monta({ browser, base, LINHA, H, assert, ok, ate, cabe, celular, drive, pronto, monta: montaChk, envia, passo, cel, itens, TURNOS, GENTE, MODELOS, T0, volta });
    // no máximo 3 ao mesmo tempo; PARTE=nome roda uma só
    const fila = Object.entries(partes).filter(([n]) => !process.env.PARTE || process.env.PARTE.split(',').includes(n)), falhas = [], onde = []; await Promise.all([0, 1, 2].map(async () => { while (fila.length) { const [n, f] = fila.shift(), t = Date.now(); const L = []; try { await telas.run(L, f); } catch (e) { const passo = passoDe(e); falhas.push(n); onde.push(n + ' em ' + passo); console.error('FALHOU ' + n + ': ' + String(e.stack || e).slice(0, 1800) + '\n  passo: ' + passo); for (const [eu, m, D] of L) console.error('  tela ' + eu + ': ' + JSON.stringify(await estado(m)) + ' últimos pedidos: ' + D.acoes().slice(-6).join(' ')); } if (process.env.PARTE || process.env.TEMPO) console.log('   ' + n + ' ' + (Date.now() - t) + ' ms'); } }));
    try { assert.deepEqual(falhas, []); } catch (e) { e.onde = onde.join(' | '); throw e; } assert.deepEqual(erros, [], 'sem erro na página'); assert.deepEqual(externos, [], 'sem pedido externo'); console.log(nome + ' ok');
  } catch (e) { console.error(e.message || e); if (e.onde) console.error(nome + ' FALHOU: ' + e.onde); process.exitCode = 1; } finally { if (browser) await browser.close(); srv.close(); }
};
