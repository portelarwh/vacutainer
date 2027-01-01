// Fase 4 · arquivo do ADM para a plataforma (Linha 2.23.0, 15/12/2026, pedido do responsável): a plataforma não sobe nada para a
// nuvem; o celular ADM junta tudo o que a equipe lançou (Gestão) e baixa um arquivo único no formato "Enviar para a plataforma"
// (linha-plataforma), que a plataforma lê em Importações › 07 (caixa de entrada, sem gravar base). As correções do ADM vão aplicadas,
// com o original em `ajusteADM.antes`; equipamento provisório vai como fora do cadastro (eqNovo). Só o ADM baixa. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ges-arq-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq), PLAT = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/plataforma') ? PLAT : LINHA); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const celular = async adm => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-14T09:00:00-03:00') });
      await ctx.addInitScript(a => {
        localStorage.setItem('linha.instalado', '1');
        if (a) { localStorage.setItem('linha.backup', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE/exec', token: 'grava-ficticio', auto: false, arq: true })); localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7002'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7002'] })); }
        localStorage.setItem('linha.ajustes', JSON.stringify({ equip: [{ c: 'PROV-Z9', n: 'Esteira nova', onde: 'Final da linha', por: '7002', em: '2026-12-14T10:00:00Z', ativo: true }], cor: { 'mm:a2': { c: { eq: 'PROV-Z9', causa: 'Correia frouxa' }, por: '7002', em: '2026-12-14T10:05:00Z' } } }));
      }, adm);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base + 'Linha.html'); await p.waitForFunction(() => window.VAC_GESTAO);
      await p.evaluate(async () => {
        const turno = (id, d) => ({ a: 'meu-turno', v: 1, id, editadoEm: d + 'T14:00:00Z', d, t: 'T1', c: 'C1', o: '4500123', op: 'Ana', opId: '9001', u: 'mil', s: [['06:00', '07:00', 50]], p: [], f: true, _em: d + 'T14:00:00Z', _ap: 'cel-ana' });
        const atend = (id, d) => ({ a: 'manutencao', v: 1, id, editadoEm: d + 'T09:00:00Z', eq: 'EQ1', eqn: 'Seladora', mf: 'M1', mfn: 'Desgaste', ini: d + 'T06:10', fim: d + 'T06:55', dur: 45, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'corretiva', causa: 'Desgaste', _em: d + 'T09:00:00Z', _ap: 'cel-joao' });
        const rot = (id, d) => ({ a: 'rotina', v: 1, id, editadoEm: d + 'T15:00:00Z', d, tec: 'João', tecId: '9002', tot: 60, fechada: true, l: [{ id: 'l1', eq: 'EQ1', eqn: 'Seladora', tipo: 'preventiva', min: 60 }], _em: d + 'T15:00:00Z' });
        await VAC_GESTAO._gravar({ dia: '2026-12-13', equipeEm: '2026-12-14T08:00:00Z', equipe: { mt: [turno('t1', '2026-12-13')], mm: [atend('a2', '2026-12-13')], rt: [rot('r1', '2026-12-13')] } });
        await VAC_GESTAO._gravar({ dia: '2026-11-20', equipeEm: '2026-11-21T08:00:00Z', equipe: { mt: [turno('t0', '2026-11-20')], mm: [], rt: [] } });
      });
      return p;
    };

    // leitor comum: não baixa
    const ler = await celular(false);
    assert.match(await ler.evaluate(() => { try { VAC_GESTAO.consolidado(7); return 'baixou'; } catch (e) { return e.message; } }), /ADM/);
    await ler.click('[data-m="ges"]'); await ler.click('#gesCfg'); await ler.locator('[aria-modal="true"]').waitFor(); assert.equal(await ler.locator('#gcArq').count(), 0, 'só o ADM vê o botão');
    console.log('ok só o celular ADM gera o arquivo para a plataforma');

    // ADM: 7 dias → arquivo linha-plataforma com correção aplicada e provisório como eqNovo
    const adm = await celular(true);
    await adm.click('[data-m="ges"]'); await adm.click('#gesCfg'); await adm.locator('#gcArq').waitFor();
    const [dl] = await Promise.all([adm.waitForEvent('download'), adm.click('#gcArq')]);
    assert.match(dl.suggestedFilename(), /^linha-consolidado-.*2026-12-14\.json$/);
    const txt = fs.readFileSync(await dl.path(), 'utf8'), P = JSON.parse(txt);
    assert.equal(P.a, 'linha-plataforma'); assert.equal(P.v, 1); assert.equal(P.origem.id, '7002'); assert.equal(P.consolidado.de, '2026-12-07'); assert.equal(P.consolidado.ate, '2026-12-14');
    assert.deepEqual(P.mt.map(x => x.id), ['t1'], 'só os dias do período'); assert.deepEqual(P.mm.map(x => x.id), ['a2']); assert.deepEqual(P.rt.map(x => x.id), ['r1']);
    assert.doesNotMatch(txt, /"_em"|"_ap"|"_cor"|"_orig"/, 'sem campos internos do celular');
    const a = P.mm[0];
    assert.equal(a.eq, ''); assert.equal(a.eqn, 'Esteira nova'); assert.deepEqual(a.eqNovo, { nome: 'Esteira nova', onde: 'Final da linha', prov: 'PROV-Z9' }); assert.equal(a.causa, 'Correia frouxa');
    assert.equal(a.ajusteADM.por, '7002'); assert.equal(a.ajusteADM.antes.eq, 'EQ1'); assert.equal(a.ajusteADM.antes.eqn, 'Seladora'); assert.equal(a.ajusteADM.antes.causa, 'Desgaste');
    assert.equal(P.mt[0].op, 'Ana'); assert.equal(P.mt[0].opId, '9001');
    assert.match(await adm.locator('#gcArqMsg').innerText(), /1 turno.*1 atendimento.*1 rotina/);
    console.log('ok arquivo linha-plataforma: período, sem campos internos, correção aplicada com o antes, provisório como eqNovo');

    // plataforma: Importações › 07 lê o arquivo na caixa de entrada
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), page = await ctx.newPage();
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-14T12:00:00')); await page.goto(base + 'plataforma?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
    await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#impCel', { timeout: 30000 }); await f.evaluate(() => vacCelCaixa.gravar({ itens: [], avisos: [] }));
    await f.setInputFiles('#icArq', { name: dl.suggestedFilename(), mimeType: 'application/json', buffer: Buffer.from(txt) });
    // CAIXA-UNICA: nenhum código do arquivo (EQ1, C1) está no cadastro da demonstração; a tela pergunta antes e nada entra sem a resposta
    await f.waitForSelector('#icForca'); assert.equal(await f.evaluate(() => vacCelCaixa.lista().length), 0, 'de outra linha não entra sozinho'); await f.click('#icForca');
    await f.waitForSelector('#icOk'); const ok = await f.locator('#icOk').innerText();
    assert.match(ok, /1 turno\(s\)/); assert.match(ok, /1 atendimento\(s\)/);
    console.log('ok plataforma lê o arquivo do ADM em Importações › 07 (caixa de entrada): ' + ok.replace(/\s+/g, ' ').slice(0, 90));

    assert.deepEqual(externos.filter(u => !u.startsWith('https://script.google.com/macros/s/TESTE/')), [], 'sem internet (o receptor fictício do ADM é bloqueado)'); assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
