// Plataforma 3.2.41 · jornada 5x2 em 14/12/2026 e categorias de parada no celular (pedido do responsável, 07/12/2026). Dados fictícios. Prova:
//  1. a Administração manda ao celular os horários de hoje (turnos) e as vigências de turno futuras (turnosVig), sem tocar na vigência gravada;
//  2. o celular troca os horários sozinho quando chega o dia (14/12), sem reenviar o cadastro; antes disso segue com os antigos;
//  3. turno já lançado guarda o próprio horário (tSnap) e não muda com a troca;
//  4. a categoria da parada vem da família (centenas do número) quando o cadastro não traz, e a explícita vale mais.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const mt = require('../../scripts/html.cjs').current().text('celular/meu-turno');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/mt') ? mt : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); await page.clock.setFixedTime(new Date('2026-12-07T10:00:00-03:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP === 'object', null, { timeout: 60000 });
    const r = await f.evaluate(() => {
      const D = JSON.parse(JSON.stringify(Cad.D));
      D.turnos = [
        { codigo: 'T1', nome: '1º Turno', ativo: true, vigencias: [{ de: '2026-01-01', ate: '2026-12-13', inicio: '06:00', fim: '14:30', pausas: [] }, { de: '2026-12-14', ate: null, inicio: '07:00', fim: '16:00', pausas: [] }] },
        { codigo: 'T2', nome: '2º Turno', ativo: true, vigencias: [{ de: '2026-01-01', ate: '2026-12-13', inicio: '14:30', fim: '22:45', pausas: [] }, { de: '2026-12-14', ate: null, inicio: '16:00', fim: '01:00', pausas: [] }] },
        { codigo: 'T3', nome: '3º Turno', ativo: true, vigencias: [{ de: '2026-01-01', ate: '2026-12-13', inicio: '22:45', fim: '06:00', pausas: [] }] }];
      const turnos = JSON.stringify(D.turnos), c = MT_APP.cfg(D).c, ok = JSON.stringify(D.turnos) === turnos;   // ler a configuração não altera os turnos do cadastro
      D.paradas = [{ codigo: '101', numero: 101, nome: 'Setup A', ativo: true, categoria: '' }, { codigo: '205', numero: 205, nome: 'Falha B', ativo: true, categoria: 'Minha categoria' }];
      const m = MT_APP.cfg(D).c;
      return { ok, hoje: c.turnos.map(t => t.c + ' ' + t.i + '-' + t.f), vig: c.turnosVig, cats: m.motivosCat, fam: typeof ParMatriz !== 'undefined' ? [1, 2].map(i => ParMatriz.FAM[i]) : null, cad: c };
    });
    assert.ok(r.ok, 'MT_APP.cfg não altera D.turnos');
    assert.deepEqual(r.hoje, ['T1 06:00-14:30', 'T2 14:30-22:45', 'T3 22:45-06:00'], 'hoje vale o horário antigo');
    assert.equal(r.vig.length, 1, 'uma vigência futura'); assert.equal(r.vig[0].de, '2026-12-14');
    assert.deepEqual(r.vig[0].turnos.map(t => t.c + ' ' + t.i + '-' + t.f), ['T1 07:00-16:00', 'T2 16:00-01:00'], 'em 14/12 só T1 e T2, com os horários novos');
    assert.equal(r.cats['Falha B'], 'Minha categoria', 'a categoria explícita do cadastro vale mais');
    assert.ok(r.cats['Setup A'] && r.cats['Setup A'] === r.fam[0], 'categoria derivada da família (centena do número) quando o cadastro está vazia: ' + r.cats['Setup A']);
    console.log('ok cadastro: turnos de hoje + vigência de 14/12 (turnosVig); categoria da família quando vazia');

    // celular: antes do dia 14 segue com os horários antigos; no dia 14 troca sozinho; turno lançado guarda o horário
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.clock.install({ time: new Date('2026-12-12T15:00:00-03:00') });
    await ctx.addInitScript(cad => { if (!localStorage.getItem('mt.cfg')) localStorage.setItem('mt.cfg', JSON.stringify({ ...cad, rev: 9e15 })); }, r.cad);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => localStorage.setItem('mt.etapas', 'false')); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await p.goto('http://127.0.0.1:' + srv.address().port + '/mt#inicio'); await p.waitForSelector('#lancar');
    assert.deepEqual(await p.evaluate(() => CFG.turnos.map(t => t.c + ' ' + t.i + '-' + t.f)), ['T1 06:00-14:30', 'T2 14:30-22:45', 'T3 22:45-06:00'], 'antes do dia 14: horários antigos');
    await p.click('#lancar'); await p.waitForSelector('[data-real]');
    const sn = await p.evaluate(() => { const T = atual(); return { c: T.turno, i: T.tSnap.i, f: T.tSnap.f }; });
    await p.clock.setFixedTime(new Date('2026-12-14T07:30:00-03:00')); await p.evaluate(() => { location.hash = 'inicio'; render(); });
    const dep = await p.evaluate(() => ({ t: CFG.turnos.map(t => t.c + ' ' + t.i + '-' + t.f), vig: (CFG.turnosVig || []).length, ls: JSON.parse(localStorage.getItem('mt.cfg')).turnos.length, snap: TURNOS[0].tSnap.i + '-' + TURNOS[0].tSnap.f, ag: turnoAgora().t }));
    assert.deepEqual(dep.t, ['T1 07:00-16:00', 'T2 16:00-01:00'], 'no dia 14: horários novos, sem o 3º turno');
    assert.equal(dep.vig, 0, 'vigência aplicada some da lista'); assert.equal(dep.ls, 2, 'gravada no aparelho'); assert.equal(dep.ag, 'T1', 'às 07:30 é o 1º turno');
    assert.equal(dep.snap, sn.i + '-' + sn.f, 'turno lançado antes guarda o horário que tinha (tSnap)');
    console.log('ok celular: 12/12 horários antigos; 14/12 troca sozinho (T1 07:00-16:00, T2 16:00-01:00); turno antigo mantém o horário');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | ')); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
