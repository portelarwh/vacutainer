// man-equipe — Linha 2.28.0 (pedido do responsável, 15/12/2026): botão 👥 Equipe na tela inicial da Manutenção. Mostra o dia da equipe
// (◀ dia ▶, hoje por padrão), só leitura, com os dados dos Indicadores (resumo do Drive): atendimentos dos colegas com "em andamento"
// primeiro, rotinas e turnos da Operação; os do próprio técnico ficam de fora pelo ID. Celular simulado (Pixel 7), dados fictícios.
//  Q1 botão só dentro do Linha;  Q2 hoje, em andamento primeiro, sem os do próprio técnico;  Q3 ◀ ontem, ▶ volta, não passa de hoje;
//  Q4 ficha só leitura com "Em andamento" (a Situação não diz "concluida" enquanto está incompleto);  Q5 dia sem dados e aparelho sem dados;  Q6 Atualizar;  Q7 selo nos Indicadores;  Voltar.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const SOLO = require('../../scripts/html.cjs').current().text('celular/manutencao');
const HOJE = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const dia = n => new Date(Date.parse(HOJE + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), ONTEM = dia(-1), ANTE = dia(-2);
const ok = m => console.log('ok ' + m);
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'man-equipe-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe', env: { ...process.env, LINHA_DRIVE_URL: '', LINHA_DRIVE_TOKEN: '', LINHA_DRIVE_TOKEN_LEITURA: '' } });
  const LINHA = fs.readFileSync(path.join(site, 'index.html')); fs.rmSync(site, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/solo') ? SOLO : LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const cfgMan = { linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Tullip A' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], fonte: { cadRev: 5 }, rev: 8 };
    const novo = async () => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.addInitScript(c => { if (!localStorage.getItem('eq.semente')) { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('mm.cfg', JSON.stringify(c)); localStorage.setItem('mm.tec', JSON.stringify('João')); localStorage.setItem('mm.tecId', JSON.stringify('9002')); localStorage.setItem('eq.semente', '1'); } }, cfgMan);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); return p;
    };

    // Q1
    const s = await novo(); await s.goto(base + 'solo#inicio'); await s.waitForSelector('#novo');
    assert.equal(await s.locator('#eqBt').count(), 0, 'fora do Linha não há Equipe');
    const p = await novo(); await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO);
    await p.evaluate(async ({ HOJE, ONTEM }) => {
      await VAC_GESTAO._gravar({ dia: HOJE, equipeEm: HOJE + 'T12:00:00Z', equipe: {
        mt: [{ id: 't1', d: HOJE, t: 'T1', op: 'Bia', opId: '9001', u: 'mil', s: [['06:00', '07:00', 40]], p: [], f: false, _andamento: true }],
        mm: [{ id: 'b2', eq: 'EQ2', eqn: 'Envasadora Sul', ini: HOJE + 'T09:00', fim: HOJE + 'T09:30', dur: 30, sit: 'concluida', tec: 'Caio', tecId: '9003', tipo: 'corretiva' },
             { id: 'b1', eq: 'EQ3', eqn: 'Seladora Norte', ini: HOJE + 'T06:00', sit: 'concluida', tec: 'Caio', tecId: '9003', tipo: 'corretiva', _andamento: true },
             { id: 'm1', eq: 'EQ4', eqn: 'Minha Máquina', ini: HOJE + 'T08:00', dur: 20, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'preventiva' }],
        rt: [{ id: 'r1', d: HOJE, tec: 'Caio', tecId: '9003', tot: 90, l: [{ eq: 'EQ2', eqn: 'Envasadora Sul', tipo: 'preventiva', min: 90 }] },
             { id: 'r2', d: HOJE, tec: 'João', tecId: '9002', tot: 30, l: [{ eq: 'EQ4', eqn: 'Minha Máquina', tipo: 'preventiva', min: 30 }] }] } });
      await VAC_GESTAO._gravar({ dia: ONTEM, equipeEm: ONTEM + 'T12:00:00Z', equipe: { mt: [], mm: [{ id: 'o1', eq: 'EQ5', eqn: 'Esteira Ontem', ini: ONTEM + 'T03:00', sit: 'concluida', tec: 'Dani', tecId: '9004' }], rt: [] } });
      localStorage.setItem('linha.gestao.at', JSON.stringify({ em: new Date(HOJE + 'T10:45:00-03:00').toISOString(), origem: 'drive' }));
    }, { HOJE, ONTEM });
    await p.click('[data-m="man"]'); await p.waitForSelector('#novo');
    assert.match(await p.locator('#eqBt').innerText(), /^Equipe$/);
    ok('Q1 botão Equipe (sem emoji desde 2.40.8) na tela inicial da Manutenção, só dentro do Linha');

    // Q2
    await p.click('#eqBt'); await p.locator('#eqLista [data-pt]').first().waitFor();
    const L = await p.locator('#eqLista').innerText();
    assert.doesNotMatch(L, /Minha Máquina/, 'os do próprio técnico ficam de fora');
    assert.match(L, /Rotina · Caio/); assert.match(L, /Operação · T1 · Bia/);
    const mm = await p.locator('#eqLista [data-pt^="mm:"]').allInnerTexts();
    assert.equal(mm.length, 2); assert.match(mm[0], /Seladora Norte/); assert.match(mm[0], /em andamento/); assert.match(mm[1], /Envasadora Sul/); assert.doesNotMatch(mm[1], /em andamento/);
    assert.equal(await p.locator('#eqLista [data-pt^="rt:"]').count(), 1, 'rotina do próprio técnico fica de fora');
    { const saida = path.resolve(__dirname, '../saida'); fs.mkdirSync(saida, { recursive: true }); await p.screenshot({ path: path.join(saida, 'man-equipe.png') }); }
    ok('Q2 hoje: atendimentos dos colegas com em andamento primeiro, rotinas e turnos; os do próprio técnico (pelo ID) ficam de fora');

    // Q3
    assert.equal(await p.locator('#eqProx').isDisabled(), true, 'não passa de hoje');
    await p.click('#eqAnt'); await p.locator('#eqLista', { hasText: 'Esteira Ontem' }).waitFor();
    assert.doesNotMatch(await p.locator('#eqLista').innerText(), /Seladora Norte/);
    await p.click('#eqProx'); await p.locator('#eqLista', { hasText: 'Seladora Norte' }).waitFor();
    ok('Q3 ◀ mostra ontem, ▶ volta para hoje e não passa de hoje');

    // Q4
    await p.click('#eqLista [data-pt="mm:b1"]'); await p.locator('#ptFicha').waitFor();
    assert.match(await p.locator('#ptFicha').innerText(), /Em andamento/); assert.match(await p.locator('#ptFicha').innerText(), /Seladora Norte/);
    const fic = (await p.locator('#ptFicha').innerText()).replace(/\s+/g, ' '); assert.match(fic, /Situação Em andamento · ainda não completado no celular/); assert.doesNotMatch(fic, /concluida/i, 'item em andamento não pode dizer "concluida" (Linha 2.34.1)');
    await p.click('#ptFecha');
    ok('Q4 tocar abre a ficha só leitura com "Em andamento"');

    // Q5
    await p.click('#eqAnt'); await p.locator('#eqLista', { hasText: 'Esteira Ontem' }).waitFor(); await p.click('#eqAnt');
    await p.locator('#eqVazio').waitFor(); assert.match(await p.locator('#eqVazio').innerText(), /^Nada da equipe neste dia\. Atualizado às 10:45\.$/);
    const v = await novo(); await v.goto(base); await v.click('[data-m="man"]'); await v.click('#eqBt'); await v.locator('#eqVazio').waitFor();
    assert.equal(await v.locator('#eqVazio').innerText(), 'Ainda sem dados da equipe. Toque em Atualizar.');
    ok('Q5 dia sem dados diz a hora da última atualização; aparelho sem dados pede para atualizar');

    // Q6
    await p.click('#eqProx'); await p.click('#eqProx'); await p.locator('#eqLista', { hasText: 'Seladora Norte' }).waitFor();
    await p.evaluate(h => { window.__atu = 0; VAC_GESTAO.atualizar = async () => { window.__atu++; await VAC_GESTAO._gravar({ dia: h, equipeEm: h + 'T23:59:00Z', equipe: { mt: [], mm: [{ id: 'n1', eq: 'EQ9', eqn: 'Máquina Nova', ini: h + 'T10:00', sit: 'concluida', tec: 'Caio', tecId: '9003' }], rt: [] } }); return { ok: true, novos: 1 }; }; }, HOJE);
    await p.click('#eqAtu'); await p.locator('#eqLista', { hasText: 'Máquina Nova' }).waitFor();
    assert.equal(await p.evaluate(() => window.__atu), 1);
    ok('Q6 Atualizar busca de novo e redesenha o dia');

    // Voltar
    await p.evaluate(() => VAC_LINHA.voltar()); await p.waitForSelector('#novo');
    ok('Voltar do Android volta à tela inicial da Manutenção');

    // Q7
    const g = await novo(); await g.goto(base); await g.waitForFunction(() => window.VAC_GESTAO);
    await g.evaluate(h => VAC_GESTAO._gravar({ dia: h, equipeEm: h + 'T12:00:00Z', equipe: { mt: [], mm: [{ id: 'b1', eq: 'EQ3', eqn: 'Seladora Norte', ini: h + 'T06:00', sit: 'concluida', tec: 'Caio', tecId: '9003', _andamento: true }], rt: [] } }), HOJE);
    await g.click('[data-m="ges"]'); await g.click('#gesTabEquipe'); await g.locator('#gesEquipe').waitFor();
    assert.match(await g.locator('#gesEquipe').innerText(), /Seladora Norte[\s\S]*em andamento/);
    ok('Q7 Indicadores › Equipe mostra o selo "em andamento"');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('sem erro de JavaScript e sem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
