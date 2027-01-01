// GEL-DIA-PRODUCAO (A10), entrega 22, em modo normal (pasta fictícia): a pessoa lança o dia pelo total na Produção, marca "Sem scrap de gel neste dia",
// a resposta vai ao arquivo, a Gestão de Gel mostra o índice e o ganho do dia, e desmarcar volta a "—". 200.000 tubos do 360060: índice 100,00 e +11,232 kg. Só dados fictícios.
// FOTOS=<pasta> guarda as telas.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), lancamento = require('./producao-pronta.cjs'), { quieta } = lancamento, DIA = '2026-11-15';
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  const foto = n => process.env.FOTOS ? p.screenshot({ path: process.env.FOTOS + '/' + n + '.png' }) : null;
  const arquivo = () => p.evaluate(async d => { const j = JSON.parse(await (await (await window.fixtureDir.getFileHandle('oee-vacutainer-base.json')).getFile()).text()); return { lanc: (j.productionDays.find(x => x.date === d && !x.deleted) || {}).lancDia || null, ex: ((j.exports || {}).porDiaCatalogo || []).filter(x => x.dia === d && x.lancadoPorDia).map(x => x.gel || null), aud: (j.audit || j.auditLog || []).filter(a => a.field === 'scrap de gel do dia').length }; }, DIA);
  const espera = async (fn, t) => { for (let i = 0; i < 120; i++) { const r = await arquivo().catch(() => null); if (r && fn(r)) return r; await new Promise(r => setTimeout(r, 250)); } throw new Error('não chegou ao arquivo: ' + t + ' ' + JSON.stringify(await arquivo())); };
  /* o arquivo e a tela não mudam no mesmo instante: espera a tela dizer */
  const diz = (q, sel, re) => q.waitForFunction(([s, r, m]) => { const e = document.querySelector(s); return !!e && new RegExp(r, m).test(e.innerText); }, [sel, re.source, re.flags], { timeout: 15000 }).catch(async () => assert.match(await q.locator(sel).innerText(), re));
  /* só para a foto, num passo só: o scrollIntoViewIfNeeded do locator falha ("not attached") se a tela se redesenha no meio */
  const rola = async (q, sel) => { await q.locator(sel).waitFor(); await q.evaluate(s => document.querySelector(s).scrollIntoView({ block: 'center' }), sel); };
  const catalogo = async id => { await quieta(f); await f.locator('select[data-lancdia="catalogId"]').selectOption(id); await f.waitForFunction(id => (curDay().lancDia || {}).catalogId === id, id); await quieta(f); };
  await lancamento(f, DIA);
  assert.equal(await f.locator('[data-geldia]').count(), 0, 'por hora: sem o campo do dia');
  await f.locator('[data-modolanc="dia"]').click(); const conf = f.locator('.overlay', { hasText: 'Mudar o modo de lançamento?' }); await conf.waitFor(); await conf.locator('button.primary').click(); await f.waitForFunction(() => curDay().modoLanc === 'dia');
  await catalogo('cat_360056_2025-01-07'); assert.equal(await f.locator('[data-geldia]').count(), 0); console.log('ok catálogo sem gel: o campo não aparece');
  await catalogo('cat_360060_2025-01-07'); const q = f.locator('input[data-lancdia="good"]'); await q.fill('200'); await q.press('Tab');
  const c = f.locator('[data-geldia]'); await c.waitFor(); assert.equal(await c.isChecked(), false);
  /* a gravação da produção do dia redesenha a tela: acha e mede num passo só (entre o locator achar e o boundingBox medir, o nó saía da página e a caixa vinha nula) */
  const alt = await f.evaluate(() => document.querySelector('[data-geldia]').parentElement.getBoundingClientRect().height); assert.ok(alt >= 44, 'alvo de toque ' + alt);
  await espera(r => r.lanc && r.lanc.good === 200000 && !r.lanc.gel, 'produção do dia'); await diz(f, '#gelDia', /Índice de uso[\s\S]*—[\s\S]*falta responder/i); await quieta(f);
  await c.check(); const a = await espera(r => r.lanc.gel && r.ex[0] && r.ex[0].none, 'resposta'); assert.equal(a.lanc.gel.none, true); assert.ok(a.lanc.gel.em && a.lanc.gel.por); assert.deepEqual(a.ex, [{ none: true, em: a.lanc.gel.em, por: a.lanc.gel.por }]);
  await diz(f, '#gelDia', /100,00/); await diz(f, '.dia-gel', /Respondido por/); await quieta(f); await rola(f, '.dia-gel'); await foto('producao-1440');
  for (const w of [1024, 768]) { await p.setViewportSize({ width: w, height: 800 }); await f.waitForTimeout(300); assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'rolagem lateral em ' + w); await foto('producao-' + w); } await p.setViewportSize({ width: 1440, height: 900 });
  console.log('ok Produção: a resposta vai ao arquivo e ao export, e o quadro do dia sai com 100,00');
  await p.evaluate(() => { location.hash = '#/gel'; }); const g = await require('./quadro-pronto.cjs')(p, 'Módulo Gestão de Gel'); await g.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado() && !vacPagina.pendente() && GelProd.oee, null, { timeout: 60000 });
  await g.evaluate(async () => { await vacFicha.carregar(true); GelProd._p = null; GelProd.lendo = false; await GelProd.ler(); DV++; render(); });   /* o relógio do teste é fixo: lê agora, sem esperar o minuto */
  await g.waitForFunction(d => { const r = S.prodlog[d]; return r && r.turns._dia && r.turns._dia.none; }, DIA, { timeout: 60000 });
  const r = await g.evaluate(d => { ui.tab = 'prod'; ui.rgDate = d; ui.rgDraft = null; render(); const b = bomDay(S.prodlog[d], d); return [b.idx, b.saving, document.querySelector('#rgResult').innerText.replace(/\s+/g, ' '), document.querySelector('tr.dayrow').innerText.replace(/\s+/g, ' ')]; }, DIA);
  assert.ok(Math.abs(r[0] - 100) < 1e-6 && Math.abs(r[1] - 11.232) < 1e-6, JSON.stringify(r.slice(0, 2))); assert.match(r[2], /Índice de uso 100,00/); assert.match(r[3], /sem scrap.*Editar na Produção/i); await rola(g, 'tr.dayrow'); await foto('gel-1440'); console.log('ok Gestão de Gel: 100,00 e +11,232 kg, só leitura, com o atalho para a Produção');
  await p.evaluate(() => { location.hash = '#/oee'; }); const h = await require('./quadro-pronto.cjs')(p, 'Módulo Produção'); await h.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await lancamento(h, DIA); await h.locator('[data-geldia]').uncheck(); await espera(x => x.lanc && !x.lanc.gel && x.ex.length && !x.ex[0], 'desmarcar'); await diz(h, '#gelDia', /falta responder/); console.log('ok desmarcar tira a resposta do arquivo e do export');
  assert.deepEqual(erros, []); console.log('Resposta do gel no dia lançado pelo total, em modo normal: aprovado');
}).catch(e => { console.error(e.stack || e); process.exit(1); });
