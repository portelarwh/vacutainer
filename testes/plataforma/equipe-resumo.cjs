// equipe-resumo — Linha 2.28.0 (pedido do responsável, 15/12/2026): Indicadores, Passagem de turno e ADM leem o resumo da equipe que o
// receptor v4 monta em Gestao/equipe (CELULAR/receptor-drive.gs rodando em Node por testes/receptor-sim.cjs). Os itens entram no
// receptor como o celular manda (o envio pelo celular é provado em item-envio). Celular simulado (Pixel 7), dados fictícios.
//  R1. o colega (só token de leitura) vê o item de outro técnico em 1 atualização;  R2. edição: só o dia com rev novo é relido;
//  R3. ADM com resumo: não lê backups, publica o dia sem equipe, arquivo para a plataforma só com completos ("1 em andamento ficou de fora");
//  R4. receptor sem resumo (v3): o ADM junta os backups como antes;  R5. leitura automática a cada 15 min, não antes.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-EQUIPE/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const HOJE = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const ONTEM = new Date(Date.parse(HOJE + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
const ok = m => console.log('ok ' + m);
const atend = (id, d, ed, extra) => ({ a: 'manutencao', v: 1, id, editadoEm: ed, eq: 'EQ1', eqn: 'Seladora', mf: 'M1', mfn: 'Desgaste', ini: d + 'T06:10', fim: d + 'T06:55', dur: 45, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'corretiva', ...(extra || {}) });
const item = (x, dia, completo) => ({ token: GRAVA, nome: 'item-mm-' + x.id + '.json', sub: 'Técnicos/9002 João', tipo: 'application/json',
  conteudo: JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'item-mm-' + x.id, mt: [], mm: [x], rt: [], alteracoes: [], item: { k: 'mm', id: x.id, dia, editadoEm: x.editadoEm, completo } }),
  item: { k: 'mm', id: x.id, dia, editadoEm: x.editadoEm } });
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eq-resumo-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const novo = async (R, corpos, ini, arg, relogio) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      if (relogio) await ctx.clock.install({ time: new Date() });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', r => { const q = r.request(); let j; if (q.method() === 'GET') j = R.get(); else { const o = JSON.parse(q.postData()); corpos.push(o); j = R.post(o); }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(ini, arg);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO); return p;
    };
    const leitor = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u.url, leitura: u.le })); localStorage.setItem('mm.tecId', JSON.stringify('9003')); };
    const admIni = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); };
    const U = { url: URL_RX, le: LE, grava: GRAVA };

    // R1
    const R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' }), cB = [];
    assert.equal(R.post(item(atend('a1', HOJE, HOJE + 'T09:00:00Z', { sit: 'pendente', eqn: 'Seladora Norte' }), HOJE, false)).ok, true);
    assert.equal(R.post(item(atend('a2', HOJE, HOJE + 'T09:10:00Z', { eqn: 'Envasadora Sul' }), HOJE, true)).ok, true);
    assert.equal(R.post(item(atend('a0', ONTEM, ONTEM + 'T15:00:00Z', { eqn: 'Esteira Leste' }), ONTEM, true)).ok, true);
    const B = await novo(R, cB, leitor, U);
    await B.click('[data-m="ges"]'); await B.click('#gesAtu'); await B.click('#gesTabEquipe');
    await B.locator('#gesEquipe', { hasText: 'Seladora Norte' }).waitFor({ timeout: 10000 });
    assert.match(await B.locator('#gesEquipe').innerText(), /Envasadora Sul/);
    ok('R1 colega com o token de leitura vê os atendimentos do outro técnico depois de 1 atualização');

    // R2
    R.post(item(atend('a1', HOJE, HOJE + 'T09:30:00Z', { sit: 'concluida', eqn: 'Seladora Norte', acao: 'trocou a correia' }), HOJE, true));
    cB.length = 0; const r2 = await B.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r2.ok, true, JSON.stringify(r2));
    const lidos = cB.filter(o => o.acao === 'ler' && o.sub === 'Gestao/equipe' && o.nome !== 'indice.json').map(o => o.nome);
    assert.deepEqual(lidos, [HOJE + '.json'], 'só o dia que mudou');
    const a1 = await B.evaluate(h => VAC_GESTAO.dias().then(L => L.find(d => d.dia === h).equipe.mm.find(x => x.id === 'a1')), HOJE);
    assert.equal(a1.acao, 'trocou a correia'); assert.equal(a1._andamento, undefined);
    ok('R2 edição: só o dia com rev novo é relido e a versão nova aparece');

    // R3
    R.post({ token: GRAVA, nome: 'backup-linha-L1-x-' + HOJE + '.json', conteudo: JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'bk', geradoEm: HOJE + 'T10:00:00Z', mt: [], mm: [atend('zz', HOJE, HOJE + 'T10:00:00Z')], rt: [], backup: { app: 'linha', aparelho: 'x' } }) });
    R.post(item(atend('a3', HOJE, HOJE + 'T11:00:00Z', { sit: 'pendente', eqn: 'Rotuladora' }), HOJE, false));
    const cA = [], A = await novo(R, cA, admIni, U);
    await A.evaluate(h => VAC_GESTAO._gravar({ dia: h, plataforma: { oee: 0.71 }, plataformaEm: new Date().toISOString() }), HOJE);
    const r3 = await A.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r3.ok, true, JSON.stringify(r3));
    assert.ok(!cA.some(o => o.acao === 'ler' && /^backup-linha-/.test(o.nome || '')), 'o ADM não lê backups quando há resumo');
    const pub = R.json('Gestao/' + HOJE + '.json'); assert.ok(pub, 'dia publicado'); assert.equal(pub.equipe, undefined, 'publicado sem equipe'); assert.equal(pub.plataforma.oee, 0.71);
    const P = await A.evaluate(async () => { const P = await VAC_GESTAO.consolidado(7); return { mm: P.mm.map(x => x.id).sort(), and: P.andamento, noJson: !JSON.stringify(P).includes('andamento') }; });
    assert.deepEqual(P.mm, ['a0', 'a1', 'a2'], 'só os completos'); assert.equal(P.and, 1); assert.equal(P.noJson, true, 'a contagem não vai no arquivo');
    await A.click('[data-m="ges"]'); await A.click('#gesCfg'); await A.locator('#gcArq').waitFor();
    await Promise.all([A.waitForEvent('download'), A.click('#gcArq')]);
    assert.match(await A.locator('#gcArqMsg').innerText(), /3 atendimentos.*1 em andamento ficou de fora/);
    ok('R3 ADM com resumo: não lê backups, publica o dia sem equipe e o arquivo leva só os completos (1 em andamento ficou de fora)');

    // R4
    const R4 = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'y' }), c4 = [];
    R4.post({ token: GRAVA, nome: 'backup-linha-L1-x-' + HOJE + '.json', conteudo: JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'bk', geradoEm: HOJE + 'T10:00:00Z', mt: [], mm: [atend('b1', HOJE, HOJE + 'T10:00:00Z')], rt: [], backup: { app: 'linha', aparelho: 'x' } }) });
    const A4 = await novo(R4, c4, admIni, U);
    const r4 = await A4.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r4.ok, true, JSON.stringify(r4));
    assert.ok(c4.some(o => o.acao === 'ler' && /^backup-linha-/.test(o.nome || '')), 'sem resumo o ADM lê os backups');
    assert.deepEqual(R4.json('Gestao/' + HOJE + '.json').equipe.mm.map(x => x.id), ['b1'], 'e publica a equipe como antes');
    ok('R4 receptor sem resumo da equipe: o ADM junta os backups e publica como na 2.27.0');

    // R5
    const c5 = [], B5 = await novo(R, c5, leitor, U, true);
    const idx = () => c5.filter(o => o.acao === 'ler' && o.sub === 'Gestao/equipe' && o.nome === 'indice.json').length;
    await B5.clock.runFor(3000); await B5.waitForFunction(() => JSON.parse(localStorage.getItem('linha.gestao.drive') || 'null'));
    assert.equal(idx(), 1, 'lê ao abrir');
    await B5.clock.runFor(14 * 60e3); await B5.waitForTimeout(300); assert.equal(idx(), 1, 'nada antes de 15 min');
    await B5.clock.runFor(60e3 + 1000); for (let i = 0; i < 30 && idx() < 2; i++) await B5.waitForTimeout(100);
    assert.equal(idx(), 2, 'lê de novo aos 15 min');
    ok('R5 leitura automática ao abrir e a cada 15 min, não antes');

    // R6 · dias que já não estão no aparelho saem do controle de revisões (eqrev)
    /* a leitura automática dos 15 min do R5 ainda pode estar a caminho (já leu o índice, ainda não podou o eqrev). atualizar() devolve a rodada em andamento, que começou antes de estas
       chaves existirem, e o teste reprovava de vez em quando na CI (PRs 330, 334). Primeiro termina essa rodada (se não houver, é só uma atualização a mais); depois planta as chaves. */
    await B5.evaluate(() => VAC_GESTAO.atualizar());
    await B5.evaluate(() => { const r = JSON.parse(localStorage.getItem('linha.gestao.eqrev') || '{}'); r['2026-12-01'] = 3; r['2026-11-30'] = 7; localStorage.setItem('linha.gestao.eqrev', JSON.stringify(r)); });
    const r6 = await B5.evaluate(async () => { await VAC_GESTAO.atualizar(); const r = JSON.parse(localStorage.getItem('linha.gestao.eqrev') || '{}'), have = (await VAC_GESTAO.dias()).map(d => d.dia); return { chaves: Object.keys(r), have }; });
    assert.ok(!r6.chaves.includes('2026-12-01') && !r6.chaves.includes('2026-11-30'), 'dias que não existem mais saem de eqrev: ' + JSON.stringify(r6));
    assert.ok(r6.chaves.every(d => r6.have.includes(d)), 'eqrev só guarda dias que estão no aparelho');
    ok('R6 eqrev não guarda dias que saíram do aparelho');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('sem erro de JavaScript e sem pedido além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
