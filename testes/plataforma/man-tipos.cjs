// Manutenção 0.8 (plataforma 3.2.45): tipo e condição do atendimento chegam em Equipamentos. Demonstração, dados fictícios. O que prova:
//  1. Emergência e Corretiva viram OS corretiva (a emergência, com prioridade alta); Preventiva vira OS preventiva; Melhoria vira OS de melhoria;
//  2. a condição (linha parada, só o equipamento parado, tudo rodando) entra no detalhe e nos dados da OS; linha parada dá prioridade alta;
//  3. pacote de app antigo (sem tipo nem condição) continua virando OS corretiva, como antes;
//  4. a prévia mostra o tipo e a OS que vai nascer; importar de novo não duplica;
//  5. nenhum erro de JavaScript e nenhum pedido à internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-08T10:00:00'));
    await page.goto(base + '/?demo=1#/equip?aba=os'); const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => document.readyState === 'complete'); await page.waitForTimeout(1500);
    const r = await f.evaluate(() => {
      const cod = (typeof eqs === 'function' ? eqs() : [])[0].codigo;
      const P = (id, extra) => ({ a: 'manutencao', v: 1, id, eq: cod, eqn: '', mf: '', mfn: '', parou: false, ini: '2026-12-08T06:10', fim: '2026-12-08T06:55', dur: 45, sint: 'Sintoma ' + id, causa: '', acao: 'Ação ' + id, pecas: [], sit: 'concluida', tec: 'Fulano', tecId: '', obs: '', ...extra });
      const casos = { emerg: P('t-em', { tipo: 'emergencia', cond: 'linha', parou: true }), corr: P('t-co', { tipo: 'corretiva', cond: 'equip' }), prev: P('t-pr', { tipo: 'preventiva', cond: 'roda' }), mel: P('t-me', { tipo: 'melhoria', cond: 'equip' }), emergSemLinha: P('t-em2', { tipo: 'emergencia', cond: 'equip' }), antigo: P('t-an', {}) };
      const out = {}; for (const [k, p] of Object.entries(casos)) { const prev = EqImp.prevHtml(EqImp.plano(p)); const id = EqImp.aplicar(p), o = Store.data.os.find(x => x.id === id), id2 = EqImp.aplicar(p); out[k] = { tipo: o.tipo, prio: o.prioridade, desc: o.descricao, dados: o.origem.dados, prev, mesma: id2 === id }; }
      return out;
    });
    assert.deepEqual(['emerg', 'corr', 'prev', 'mel', 'emergSemLinha', 'antigo'].map(k => r[k].tipo), ['corretiva', 'corretiva', 'preventiva', 'melhoria', 'corretiva', 'corretiva']);
    assert.deepEqual(['emerg', 'corr', 'prev', 'mel', 'emergSemLinha', 'antigo'].map(k => r[k].prio), ['alta', 'media', 'media', 'media', 'alta', 'media'], 'emergência e linha parada: prioridade alta');
    assert.match(r.emerg.desc, /Tipo: Emergência \(não planejada\)/); assert.match(r.emerg.desc, /Durante o serviço: linha parada/); assert.match(r.prev.desc, /Tipo: Preventiva \(planejada\)/); assert.match(r.mel.desc, /só o equipamento parado/);
    assert.equal(r.emerg.dados.tipoCelular, 'emergencia'); assert.equal(r.emerg.dados.condicao, 'linha'); assert.equal(r.prev.dados.condicao, 'roda');
    assert.doesNotMatch(r.antigo.desc, /Tipo:/); assert.equal(r.antigo.dados.tipoCelular, null, 'app antigo: sem tipo, como antes');
    assert.match(r.prev.prev, /Preventiva \(planejada\)[\s\S]*OS preventiva/); assert.match(r.mel.prev, /OS melhoria/); assert.ok(Object.values(r).every(x => x.mesma), 'importar de novo não duplica');
    console.log('ok tipo do atendimento → tipo da OS (emergência e corretiva: corretiva; preventiva; melhoria); emergência e linha parada: prioridade alta');
    console.log('ok condição no detalhe e nos dados da OS; app antigo sem tipo continua corretiva; prévia mostra o tipo; reimportar não duplica');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet'); console.log('ok sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
