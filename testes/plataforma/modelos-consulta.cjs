// Checklist e formulários · fase 1 · Task 7: 4º botão do Linha (módulo celular/checklist), só consulta dos modelos oficiais recebidos. Dados fictícios.
// Prova: o botão (4º, cor do módulo, alvo ≥ 48 px); sem modelos pede "Receba os modelos da plataforma"; com modelos lista perguntas por categoria (inclusive categoria criada),
// marca as desativadas, abre a ficha de pergunta, Center Line e modelo de formulário com todos os campos; celular que não é ADM não tem botão de editar; funciona sem internet;
// o Voltar do lançador fecha a ficha antes do módulo; os dois montadores (site e Administração) levam o módulo.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const ok = m => console.log('ok ' + m);
const it = (id, cat, o, extra) => ({ id, cat, o, como: 'Como fazer ' + id, crit: 'Critério ' + id, resp: 'Operador', min: 5, nivel: 1, gmp: false, ativo: true, vezes: 1, periodo: 'dia', equip: 'GERAL', criticidade: 3, efetividade: 2, pessoas: 1, req: { bloqueio: ['Elétrica'], ferramentas: ['Pano'], autorizacao: [] }, ...extra });
const PAC = { a: 'linha-modelos', v: 1, id: 'pk1', rev: 3, geradoEm: '2026-12-18T10:00:00.000Z', semente: '1.4', aprovadas: [],
  cil: { categorias: [{ id: 'SEG', nome: '1 · Segurança e preparação', ordem: 1, ativo: true }, { id: 'LIM', nome: '2 · Limpeza', ordem: 2, ativo: true }, { id: 'ZZ', nome: '9 · Zona extra', ordem: 9, ativo: true }],
    itens: [it('SEG-01', 'SEG', 'Paramentação e EPI'), it('LIM-01', 'LIM', 'Limpar o coater', { min: 12, nivel: 2, gmp: true, vezes: 2, periodo: 'semana' }), it('LIM-02', 'LIM', 'Limpar a calha antiga', { ativo: false }), it('ZZ-101', 'ZZ', 'Conferir a zona extra', { criado: true })],
    centerline: [{ id: 'CLP-01', nivel: 1, parametro: 'Pressão de ar de trabalho', unidade: 'bar', nominal: '6', min: '5,5', max: '6,5', ativo: true }, { id: 'CLP-02', nivel: 2, parametro: 'Temperatura do banho', unidade: '°C', nominal: '', min: '', max: '' }] },
  form: { modelos: [{ id: 'MOD-1', nome: 'Inspeção 5S semanal', tipo: '5s', freq: 'semana', prazoDias: 7, tarefas: [{ id: 't1', txt: 'Piso limpo e sem objetos' }, { id: 't2', txt: 'Ferramentas no lugar', foto: true }], ativo: true }] } };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modelos-consulta-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  assert.match(LINHA.toString(), /"chk":"\\u003c!doctype html>/, 'o montador do site leva o módulo celular/checklist');
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.addInitScript(() => { localStorage.setItem('linha.instalado', '1'); });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(base); await p.waitForSelector('.mods2 .mod');

    // C1 · botão e módulo sem modelos
    const bt = await p.evaluate(() => { const L = [...document.querySelectorAll('.mods2 .mod')]; const c = document.querySelector('.mods2 .mod[data-m="chk"]'), r = c.getBoundingClientRect();
      return { ordem: L.map(x => x.dataset.m), txt: c.innerText.replace(/\s+/g, ' '), alt: r.height, cor: getComputedStyle(c).borderLeftColor, tile: getComputedStyle(c.querySelector('i')).backgroundColor, dis: c.disabled }; });
    assert.deepEqual(bt.ordem, ['op', 'man', 'ges', 'chk', 'cad'], '4º botão do menu (o 5º é o Cadastro)'); assert.match(bt.txt, /Checklist e formulários[\s\S]*Receba os modelos da plataforma/); assert.ok(bt.alt >= 48, 'alvo ≥ 48 px: ' + bt.alt);
    assert.equal(bt.cor, 'rgb(11, 114, 133)'); assert.equal(bt.tile, 'rgb(11, 114, 133)'); assert.equal(bt.dis, false, 'abre sem cadastro');
    await p.click('[data-m="chk"]'); await p.waitForSelector('#ckVazio');
    assert.match(await p.locator('#ckVazio').innerText(), /Receba os modelos da plataforma/); assert.equal(await p.locator('[data-ckaba]').count(), 0);
    ok('C1 4º botão (teal, ≥ 48 px) abre sem cadastro; sem modelos pede "Receba os modelos da plataforma"');

    // C2 · com modelos
    await p.evaluate(m => localStorage.setItem('linha.modelos', JSON.stringify(m)), PAC); await p.reload(); await p.waitForSelector('.mods2 .mod');
    assert.match(await p.locator('[data-m="chk"]').innerText(), /Modelos v3 · 3 perguntas/); await p.click('[data-m="chk"]'); await p.waitForSelector('#ckCab');
    assert.match(await p.locator('#ckCab').innerText(), /Versão 3/); assert.match(await p.locator('#ckCab').innerText(), /18\/12\/2026/);
    const sec = await p.locator('#ckPerg h2').allInnerTexts(); assert.deepEqual(sec.map(s => s.replace(/\s+/g, ' ').trim()), ['1 · SEGURANÇA E PREPARAÇÃO · 1', '2 · LIMPEZA · 1', '9 · ZONA EXTRA · 1'].map(s => s), 'categorias na ordem, com a criada, só com as ativas contadas');
    assert.equal(await p.locator('[data-ckit]').count(), 3, 'desativada fica oculta'); await p.click('#ckOff'); assert.equal(await p.locator('[data-ckit]').count(), 4);
    assert.match(await p.locator('[data-ckit="LIM-02"]').innerText(), /Desativada/i);
    await p.fill('#ckBusca', 'coater'); assert.equal(await p.locator('[data-ckit]').count(), 1); await p.fill('#ckBusca', '');
    ok('C2 perguntas por categoria (inclusive a criada), desativadas marcadas só quando pedidas, busca');

    // C3 · ficha
    await p.click('[data-ckit="LIM-01"]'); await p.waitForSelector('#ckFicha');
    const f1 = await p.locator('#ckFicha').innerText(); for (const rx of [/Limpar o coater/, /LIM-01/, /2 · Limpeza/, /N2/, /12 min/, /Operador/, /Sim/, /2× por semana/, /Como fazer LIM-01/, /Critério LIM-01/, /Elétrica/, /Pano/]) assert.match(f1, rx);
    assert.equal(await p.locator('[data-ck-adm]').count(), 0, 'celular que não é ADM não tem botão de editar');
    await p.evaluate(() => window.VAC_LINHA.voltar()); assert.equal(await p.locator('#ckFicha').count(), 0, 'Voltar fecha a ficha'); assert.ok(await p.locator('#ckCab').count(), 'e continua no módulo');
    ok('C3 ficha da pergunta com todos os campos; sem botão de editar fora do ADM; Voltar fecha a ficha antes do módulo');

    // C4 · Center Line e formulários
    await p.click('[data-ckaba="cl"]'); assert.equal(await p.locator('[data-ckcl]').count(), 2); await p.click('[data-ckcl="CLP-01"]'); await p.waitForSelector('#ckFicha');
    const f2 = await p.locator('#ckFicha').innerText(); for (const rx of [/Pressão de ar de trabalho/, /bar/, /5,5/, /6,5/, /N1/]) assert.match(f2, rx); await p.click('#ckFecha');
    await p.click('[data-ckcl="CLP-02"]'); assert.match(await p.locator('#ckFicha').innerText(), /Nominal[\s\S]*—/); await p.click('#ckFecha');
    await p.click('[data-ckaba="form"]'); assert.equal(await p.locator('[data-ckform]').count(), 1); await p.click('[data-ckform="MOD-1"]'); await p.waitForSelector('#ckFicha');
    const f3 = await p.locator('#ckFicha').innerText(); for (const rx of [/Inspeção 5S semanal/, /5S/, /Semanal/, /7 dias/, /Piso limpo e sem objetos/, /Ferramentas no lugar/, /foto/i]) assert.match(f3, rx); await p.click('#ckFecha');
    ok('C4 Center Line (campo vazio é "—", nunca zero) e modelo de formulário com tarefas');

    // C5 · sem internet
    await ctx.setOffline(true); await p.click('[data-ckaba="perg"]'); assert.equal(await p.locator('[data-ckit]').count(), 4, 'a escolha de mostrar desativadas continua'); await p.click('[data-ckit="SEG-01"]'); await p.waitForSelector('#ckFicha'); assert.match(await p.locator('#ckFicha').innerText(), /Paramentação e EPI/); await p.click('#ckFecha'); await ctx.setOffline(false);
    ok('C5 funciona sem internet');

    // C6 · montador da Administração
    const plat = await ctx.newPage(); plat.on('pageerror', e => erros.push('plataforma: ' + e.message)); plat.on('dialog', d => d.accept());
    const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')); const srv2 = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
    await new Promise(r => srv2.listen(0, '127.0.0.1', r));
    try { await plat.goto('http://127.0.0.1:' + srv2.address().port + '/?demo=1#/portal');
      const adm = await (await plat.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
      await adm.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP !== 'undefined', null, { timeout: 60000 });
      const g = await adm.evaluate(() => { const h = MT_APP.gerarLinha(Cad.D); return { chk: /"chk":"(<|\\u003c)!doctype html>/.test(h), cod: !!vacCodigo.celular('checklist') }; });
      assert.deepEqual(g, { chk: true, cod: true }, 'Gerar Linha.html leva o módulo'); ok('C6 Administração › Gerar Linha.html leva o módulo Checklist e formulários');
    } finally { srv2.close(); }
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
