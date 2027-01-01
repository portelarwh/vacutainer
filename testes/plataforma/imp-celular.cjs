// Plataforma 3.2.40 · IMP-CEL, 07 Importação via celular (pedido do responsável, 07/12/2026). Dados fictícios, com os códigos do cadastro
// da demonstração. Prova, ponta a ponta:
//  1. celular (página publicada, Linha 0.13): menu › Enviar para a plataforma lista só o que ainda não foi enviado (turno fechado e
//     atendimento completo; turno aberto e atendimento incompleto não vão), deixa tirar item, gera o QR e o arquivo com o MESMO conteúdo
//     (pacote 'linha-plataforma' com os turnos e atendimentos no formato do envio de cada módulo) e só marca como enviado no "A plataforma
//     leu tudo"; Reenviar (7 dias) mostra os já enviados;
//  2. plataforma: Importações tem o cartão 07; a leitura põe os itens na caixa de entrada (sem gravar base nenhuma); receber de novo não
//     duplica; a Produção grava o turno num clique (hora a hora, parada e scrap no Lançamento) e Equipamentos cria a OS; cada item fica
//     Gravado com quem e quando; QR de outro tipo é recusado com o motivo;
//  3. "Não estou na lista": a Administração manda ao app a lista de todos os usuários quando a lista da área é menor.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'imp-cel-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u.startsWith('/plataforma')) { r.setHeader('Content-Type', 'text/html; charset=utf-8'); return r.end(html); }
    const f = path.join(dir, u === '/' ? 'index.html' : u.slice(1));
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', tipos[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [], hoje = new Date('2026-12-07T15:00:00-03:00'), dia = '2026-12-07';

    // ---------- 1) celular ----------
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true }); await ctx.addInitScript(() => { try { if (!localStorage.getItem('linha.backup')) localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); } catch (e) {} }); /* backup do Drive (2.5.0) vem ligado de fábrica; este teste não trata dele */
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    const cfgOp = { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: '1º Turno', i: '06:00', f: '14:00' }], cats: [{ c: '360060', n: 'Produto fictício', meta: 40, gel: 0 }],
      maqs: ['Tullip A'], maqsCod: { 'Tullip A': 'EQ01' }, motivos: ['Falha mecânica'], motivosCod: { 'Falha mecânica': 'FME' }, scrapGel: [], fonte: { cadRev: 5 }, rev: 7 };
    const cfgMan = { linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Tullip A' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], fonte: { cadRev: 5 }, rev: 8 };
    const slots = [{ de: '06:00', ate: '07:00', real: 41, par: [{ min: 12, mot: 'Falha mecânica', maq: 'Tullip A', obs: 'correia' }] }, { de: '07:00', ate: '08:00', real: null, par: [] }];
    const turno = (id, fechado, extra) => ({ id, data: dia, turno: 'T1', operador: 'Técnico Fictício', operadorId: '', cat: '360060', lote: '6264985', op: '19457510', fechado, fechadoEm: fechado ? dia + 'T17:05:00.000Z' : null,
      slots, scrapModo: 'total', scrapTotal: 230, scrapMaq: {}, gel: { aplicadoKg: null, itens: {} }, obs: 'turno lançado pela manutenção (férias)', ...extra });
    const at = (id, extra) => ({ id, tec: 'Técnico Fictício', tecId: '', eq: 'EQ01', mf: 'MF01', mfTxt: '', parou: true, tipo: 'corretiva', ini: dia + 'T08:00', fim: dia + 'T08:40', sint: 'ruído', causa: 'rolamento', acao: 'troca do rolamento', pecas: 'rolamento 6204\n', sit: 'concluida', obs: '', criadoEm: dia + 'T11:00:00.000Z', enviado: false, ...extra });
    const semente = { 'linha.instalado': '1', 'mt.cfg': cfgOp, 'mm.cfg': cfgMan, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-06T10:00:00.000Z', cadRev: 5 }, 'mt.operador': 'Técnico Fictício', 'mm.tec': 'Técnico Fictício',
      'mt.turnos': [turno('tnovo', true), turno('taberto', false), turno('tjafoi', true, { enviadoEm: dia + 'T18:00:00.000Z' })],
      'mm.atend': [at('anovo', { osId: 'OS-DE-TESTE', fotos: [{ etq: 'Antes', leg: 'Folga' }] }), at('ajafoi', { enviado: true }), at('aincompleto', { tec: '' })] };
    await ctx.addInitScript(s => { try { delete Navigator.prototype.canShare; } catch (e) {} if (!localStorage.getItem('ic.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('ic.semente', '1'); } }, semente);
    const cel = await ctx.newPage(); cel.on('pageerror', e => erros.push('celular: ' + e.message)); cel.on('dialog', d => d.accept());
    await cel.addInitScript(() => (window.VAC_TUDO = true)); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await cel.clock.setFixedTime(hoje); await cel.goto(base);
    await cel.click('#dados'); assert.match(await cel.locator('#envp').innerText(), /2 novo\(s\)/, 'o menu conta o que ainda não foi enviado (sem o incompleto)');
    await cel.click('#envp');
    assert.equal(await cel.locator('[data-env]').count(), 3, 'um turno e dois atendimentos ainda não enviados');
    assert.equal(await cel.locator('[data-env="mm:aincompleto"]').isDisabled(), true, 'atendimento incompleto não vai');
    assert.match(await cel.locator('#vl').innerText(), /1 turno\(s\) aberto\(s\) não vão/);
    assert.match(await cel.locator('#envQR').innerText(), /Gerar QR \(2\)/);
    await cel.uncheck('[data-env="mt:tnovo"]'); assert.match(await cel.locator('#envQR').innerText(), /Gerar QR \(1\)\s*0 turno/, 'dá para tirar item');
    await cel.waitForTimeout(350);   /* TOQUE-DUPLO-TIPO: o segundo toque na mesma caixa em menos de 300 ms não conta */
    await cel.check('[data-env="mt:tnovo"]'); assert.match(await cel.locator('#envQR').innerText(), /Gerar QR \(2\)/);
    console.log('ok celular: lista só o que não foi enviado (turno aberto e atendimento incompleto não vão) e deixa tirar item');

    await cel.click('#envQR'); await cel.waitForFunction(() => /^Parte/.test(document.getElementById('qrk').textContent));
    assert.match(await cel.locator('#envres').innerText(), /1 turno\(s\), 1 atendimento\(s\) e 0 rotina\(s\)/);
    const [dl] = await Promise.all([cel.waitForEvent('download'), cel.click('#txArq')]); const arq = fs.readFileSync(await dl.path(), 'utf8'), P = JSON.parse(arq);
    assert.match(dl.suggestedFilename(), /^linha-para-plataforma-2026-12-07\.json$/);
    assert.equal(P.a, 'linha-plataforma'); assert.equal(P.origem.n, 'Técnico Fictício');
    assert.deepEqual(P.mt.map(x => x.id), ['tnovo']); assert.deepEqual(P.mm.map(x => x.id), ['anovo']);
    const t = P.mt[0], m = P.mm[0];
    assert.deepEqual([t.a, t.d, t.t, t.c, t.l, t.o, t.u, t.f, t.st, t.cr, t.cadRev], ['meu-turno', dia, 'T1', '360060', '6264985', '19457510', 'mil', true, 230, 7, 5]);
    assert.deepEqual(t.s, [['06:00', '07:00', 41], ['07:00', '08:00', null]], 'hora vazia vai vazia (não vira zero)');
    assert.deepEqual(t.p, [['06:00', 12, 'FME', 'Falha mecânica', 'EQ01', 'Tullip A', 'correia']], 'parada com os códigos do cadastro');
    assert.deepEqual([m.a, m.eq, m.eqn, m.mf, m.mfn, m.dur, m.sit, m.cr, m.cadRev], ['manutencao', 'EQ01', 'Tullip A', 'MF01', 'Desgaste', 40, 'concluida', 8, 5]);
    assert.deepEqual(m.pecas, ['rolamento 6204']);
    assert.equal(m.osId, 'OS-DE-TESTE'); assert.equal(m.apId, 'anovo'); assert.deepEqual(m.fotos, [{ etq: 'Antes', leg: 'Folga' }]);
    // o QR leva o mesmo conteúdo do arquivo (partes "MT1:id:k/n:" de 450 caracteres, deflate-raw)
    const partes = await cel.evaluate(async p => VAC_LINHA_ENV.partesQR(p, 450), P);
    assert.match(await cel.locator('#qrk').innerText(), new RegExp(partes.length > 1 ? `de ${partes.length}$` : '^Parte única$'), 'o QR da tela tem as mesmas partes');
    const b64 = partes.map(s => /^MT1:[A-Za-z0-9]+:\d+\/\d+:(.*)$/s.exec(s)[1]).join('');
    assert.equal(b64[0], 'Z'); assert.deepEqual(JSON.parse(zlib.inflateRawSync(Buffer.from(b64.slice(1), 'base64')).toString('utf8')), P);
    assert.equal(await cel.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos')).find(x => x.id === 'tnovo').enviadoEm || null), null, 'gerar o QR não marca nada');
    console.log(`ok celular: QR (${partes.length} parte(s)) e arquivo com o mesmo pacote: turno e atendimento no formato de cada módulo`);

    await cel.click('#envOk'); await cel.locator('#envfim').waitFor();
    const est = await cel.evaluate(() => ({ t: JSON.parse(localStorage.getItem('mt.turnos')), a: JSON.parse(localStorage.getItem('mm.atend')) }));
    assert.ok(est.t.find(x => x.id === 'tnovo').enviadoEm, 'turno marcado como enviado'); assert.equal(est.a.find(x => x.id === 'anovo').enviado, true);
    assert.equal(est.t.find(x => x.id === 'taberto').enviadoEm, undefined); assert.equal(est.a.find(x => x.id === 'aincompleto').enviado, false);
    await cel.click('#volta'); await cel.click('#dados'); assert.doesNotMatch(await cel.locator('#envp').innerText(), /novo/, 'nada novo depois de enviado');
    await cel.click('#envp'); assert.equal(await cel.locator('#envvazio').count(), 0, 'o incompleto continua na lista');
    await cel.click('[data-ev="todos"]'); assert.equal(await cel.locator('[data-env^="mt:"]').count(), 2, 'Reenviar (7 dias) mostra os turnos já enviados');
    assert.match(await cel.locator('#vl').innerText(), /enviado em 07\/12\/2026/);
    console.log('ok celular: só marca como enviado no "A plataforma leu tudo"; Reenviar (7 dias) mostra os já enviados');

    // ---------- 2) plataforma ----------
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(hoje); await page.goto(base + 'plataforma?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    const importacoes = async () => { await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor(); };
    await importacoes();
    const card = page.locator('.import-row', { hasText: 'Importação via celular' });
    assert.match(await card.innerText(), /^07/, 'cartão 07 em Importações'); await card.getByRole('button').click();
    const adm = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await adm.waitForSelector('#impCel', { timeout: 30000 }); await adm.evaluate(() => localStorage.removeItem(vacCelCaixa.chave()));
    // QR de outro tipo: recusado com o motivo
    await adm.setInputFiles('#icArq', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ a: 'linha-dados', mt: [], mm: [] })) });
    await adm.waitForFunction(() => /Transmissão entre celulares/.test(document.getElementById('icRes').innerText));
    const antes = await adm.evaluate(() => JSON.stringify(Store.data));
    await adm.setInputFiles('#icArq', { name: 'linha.json', mimeType: 'application/json', buffer: Buffer.from(arq) });
    await adm.waitForSelector('#icOk'); assert.match(await adm.locator('#icOk').innerText(), /1 turno\(s\) e 1 atendimento\(s\) · 2 novo\(s\)/);
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 2); assert.equal(await adm.evaluate(() => JSON.stringify(Store.data)), antes, 'a leitura não grava a base da Administração');
    await adm.setInputFiles('#icArq', { name: 'linha.json', mimeType: 'application/json', buffer: Buffer.from(arq) });
    await adm.waitForFunction(() => /2 já estava/.test((document.getElementById('icOk') || {}).innerText || '')); assert.equal(await adm.locator('#icTab tr[data-k]').count(), 2, 'receber de novo não duplica');
    assert.match(await adm.locator('[data-impir="cel-oee"]').innerText(), /Gravar na Produção \(1\)/); assert.match(await adm.locator('[data-impir="cel-equip"]').innerText(), /Gravar em Equipamentos \(1\)/);
    console.log('ok plataforma: cartão 07; leitura vai para a caixa de entrada (sem gravar base), sem duplicar; QR de outro tipo recusado');

    // Produção: um clique grava o turno
    await adm.click('[data-impir="cel-oee"]');
    const oee = await (await page.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await oee.waitForSelector('#cxTab', { timeout: 30000 });
    assert.match(await oee.locator('#cxTab').innerText(), /07\/12\/2026 · turno T1[\s\S]*Técnico Fictício[\s\S]*Pendente/i);
    await oee.click('[data-cxv]'); assert.match(await oee.locator('#cxPrev').innerText(), /Hora a hora \(1 de 2 preenchidas/);
    await oee.evaluate(() => db().downtimeCodes.filter(c => c.code === 'FME').forEach(c => { c.allowsManualDuration = true; }));   /* o cadastro do cenário não permite duração manual no FME; o celular lança só a duração (como em mt-celular) */
    // Com produção prévia, a gravação em lote preserva os valores e pede revisão.
    await oee.evaluate(d => {
      const X=CelImp.plano(vacCelCaixa.lista('mt')[0].p);
      if(!X.day) Actions.createDay(d,X.L,pontoOee(X.L));
      const ps=CelImp.plano(X.P).ps;
      ps.intervals.find(i=>!i.deleted && i.start%1440===360).good=12000;
    },dia);
    await oee.click('#cxTodos');
    assert.match(await oee.locator('#cxTab').innerText(), /dados locais diferentes.*produção por hora/i);
    await oee.click('[data-cxg]'); await oee.waitForFunction(() => /Gravado/i.test(document.getElementById("cxTab").innerText));
    const g = await oee.evaluate(d => { const day = db().productionDays.find(x => !x.deleted && x.date === d && x.lineId === 'line_vac'), ps = day.shifts.find(s => !s.deleted && s.snap.code === 'T1');
      const iv = ps.intervals.find(i => !i.deleted && ((i.start % 1440) + 1440) % 1440 === 360), ev = (day.events || []).filter(e => !e.deleted && e.intervalId === iv.id && +e.minutes === 12);
      return { good: iv.good, ev: ev.length, scrap: ps.scrap, resp: ps.responsible, nota: /\[Meu Turno tnovo\]/.test(ps.note || '') }; }, dia);
    assert.deepEqual(g, { good: 41000, ev: 1, scrap: 230, resp: 'Técnico Fictício', nota: true }, 'hora a hora em tubos, parada, scrap, operador e a marca do celular');
    await oee.click('[data-close]');
    console.log('ok Produção: lote preserva o conflito e confirmação individual lança hora a hora (41 mil), a parada de 12 min, o scrap e o operador');

    // turno esquecido de 7 dias atrás, lançado pela barra de data do celular: grava no dia dele, sem mexer em hoje
    { const d7 = '2026-11-30', dias = () => oee.evaluate(D => D.map(d => { const x = db().productionDays.find(y => !y.deleted && y.date === d && y.lineId === 'line_vac'), s = x && x.shifts.find(y => !y.deleted && y.snap.code === 'T1'); return s ? s.intervals.filter(i => !i.deleted).map(i => [((i.start % 1440) + 1440) % 1440, i.good]) : null; }), [d7, dia]), hojeAntes = (await dias())[1];
      await importacoes(); await card.getByRole('button').click(); await adm.waitForSelector('#icArq', { state: 'attached' });
      await adm.setInputFiles('#icArq', { name: 'atrasado.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...P, mm: [], rt: [], mt: [{ ...t, id: 'tatrasado', d: d7, p: [], s: [['06:00', '07:00', 33], ['07:00', '08:00', null]], editadoEm: dia + 'T17:20:00.000Z' }] })) });
      await adm.waitForFunction(() => /1 novo/.test((document.getElementById('icOk') || {}).innerText || '')); await adm.click('[data-impir="cel-oee"]'); await oee.waitForSelector('#cxTab', { timeout: 30000 }); const linha = oee.locator('#cxTab tr', { hasText: '30/11/2026' }).first(); assert.match(await linha.innerText(), /turno T1/i);
      await linha.locator('[data-cxg]').click(); await oee.waitForFunction(() => vacCelCaixa.lista('mt').find(i => i.p.id === 'tatrasado').st === 'gravado');
      const [velho, agora] = await dias(); assert.equal(velho.find(i => i[0] === 360)[1], 33000); assert.ok([null, undefined, ''].includes(velho.find(i => i[0] === 420)[1]), 'hora vazia não vira zero'); assert.deepEqual(agora, hojeAntes, 'hoje não muda'); await oee.click('[data-close]');
      console.log('ok Produção: turno de 7 dias atrás entra no dia dele e não mexe em hoje'); }

    // Equipamentos: um clique cria a OS
    await importacoes(); await card.getByRole('button').click(); await adm.waitForSelector('#icTab');
    assert.match(await adm.locator("#icTab").innerText(), /Gravado/i); assert.match(await adm.locator('[data-impir="cel-oee"]').innerText(), /\(0\)/);
    await adm.click('[data-impir="cel-equip"]');
    const eq = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await eq.waitForSelector('#cxTab', { timeout: 30000 }); assert.match(await eq.locator('#cxTab').innerText(), /EQ01 · Tullip A · Desgaste · concluído/);
    await eq.click('.mod-bg [data-ok]'); await eq.waitForFunction(() => Store.data.os.some(o => o.origem && o.origem.ref === 'celular:anovo'));
    const os1 = await eq.evaluate(() => { const o = Store.data.os.find(o => o.origem && o.origem.ref === 'celular:anovo'); return { st: o.status, eq: o.equipamento, tipo: o.tipo, resp: o.responsavel }; });
    assert.deepEqual(os1, { st: 'concluída', eq: 'EQ01', tipo: 'corretiva', resp: 'Técnico Fictício' });
    const cx = await eq.evaluate(() => vacCelCaixa.lista().map(i => [i.k, i.st, !!i.em, i.ref && i.ref.slice(0, 2)]));
    assert.deepEqual(cx.sort(), [['manutencao:anovo', 'gravado', true, 'OS'], ['meu-turno:tatrasado', 'gravado', true, 'La'], ['meu-turno:tnovo', 'gravado', true, 'La']], 'os itens gravados, com quando e a referência');
    console.log('ok Equipamentos: "Criar OS de todos os pendentes" cria a OS corretiva concluída; a caixa marca os dois como gravados');

    // ---------- 3) "Não estou na lista" ----------
    const todos = await adm.evaluate(() => { const U = [{ codigo: '1', nome: 'Bia', area: 'Produção' }, { codigo: '2', nome: 'Ana', area: 'Manutenção' }];
      return { op: MT_APP.todos(U, [{ id: '1' }]).map(x => x.n), igual: MT_APP.todos(U, U).length }; });
    assert.deepEqual(todos, { op: ['Ana', 'Bia'], igual: 0 }, 'lista de todos quando a da área é menor; vazia quando já é a de todos');
    console.log('ok "Não estou na lista": o app recebe todos os usuários (ID, nome e turno) quando a lista da área é menor');
    // no celular: Operação e Manutenção
    await cel.evaluate(() => { const c = JSON.parse(localStorage.getItem('mt.cfg')); c.pessoas = [{ id: '1', n: 'Bia Fictícia', t: 'T1' }]; c.todos = [{ id: '2', n: 'Ana Fictícia', t: '' }, { id: '1', n: 'Bia Fictícia', t: 'T1' }]; c.rev = 99; localStorage.setItem('mt.cfg', JSON.stringify(c));
      const m = JSON.parse(localStorage.getItem('mm.cfg')); m.pessoas = [{ id: '2', n: 'Ana Fictícia', t: '' }]; m.todos = [{ id: '2', n: 'Ana Fictícia', t: '' }, { id: '1', n: 'Bia Fictícia', t: 'T1' }]; m.rev = 99; localStorage.setItem('mm.cfg', JSON.stringify(m));
      localStorage.setItem('linha.modulo', ''); });
    await cel.goto(base); await cel.click('[data-m="op"]'); await cel.click('#lancar'); await cel.waitForSelector('input#op');
    assert.equal(await cel.locator('input#op').inputValue(), 'Técnico Fictício', 'nome digitado antes (sem ID) aparece no campo de texto'); await cel.click('#opvolta'); await cel.waitForSelector('select#op');
    assert.deepEqual(await cel.locator('select#op option').allInnerTexts(), ['— escolha seu nome —', 'Bia Fictícia · T1', 'Não estou na lista…']);
    await cel.selectOption('select#op', '__'); await cel.waitForFunction(() => document.querySelectorAll('select#op option').length === 4);
    assert.deepEqual(await cel.locator('select#op option').allInnerTexts(), ['— escolha seu nome —', 'Ana Fictícia', 'Bia Fictícia · T1', '‹ Voltar à lista da produção']);
    await cel.selectOption('select#op', '2'); assert.deepEqual(await cel.evaluate(() => [atual().operador, atual().operadorId]), ['Ana Fictícia', '2'], 'quem não é da produção entra com o ID do cadastro');
    await cel.evaluate(() => { location.hash = 'inicio'; }); await cel.waitForSelector('#lancar'); await cel.waitForFunction(() => history.state && history.state.vacD === 0); /* o Voltar do Linha (history.go) termina antes da próxima troca */ await cel.evaluate(() => { location.hash = 'turno'; }); await cel.waitForSelector('select#op');
    assert.equal(await cel.locator('select#op').inputValue(), '2', 'a escolha fica ao voltar à tela');
    await cel.evaluate(() => window.VAC_LINHA.trocar()); await cel.waitForSelector('[data-m="man"]'); await cel.click('[data-m="man"]'); await cel.click('#novo'); await cel.waitForSelector('input#tec'); await cel.click('#tecvolta'); await cel.waitForSelector('select#tec');
    await cel.selectOption('select#tec', '__'); await cel.waitForFunction(() => document.querySelectorAll('select#tec option').length === 4);
    await cel.selectOption('select#tec', '1'); assert.deepEqual(await cel.evaluate(() => { const a = AT[AT.length - 1]; return [a.tec, a.tecId]; }), ['Bia Fictícia', '1'], 'a operadora entra na manutenção com o ID');
    console.log('ok "Não estou na lista": Operação e Manutenção mostram todos do cadastro e gravam o ID de quem escolheu');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
