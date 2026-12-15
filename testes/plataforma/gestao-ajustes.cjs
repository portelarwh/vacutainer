// Fase 2b · editor do ADM (Linha 2.22.0, 15/12/2026, pedido do responsável; exceção liberada): do celular ADM, criar equipamento
// provisório e corrigir o que os técnicos lançaram; o pacote Gestao/ajustes.json vai a todos pelo Drive. O original nunca é apagado:
// a correção fica por cima, com quem (ID) e quando; entre ADMs vale a mais nova. O provisório chega à plataforma como "fora do
// cadastro" (eqNovo), que o ADM valida lá. Receptor v3 simulado. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const URL_RX = 'https://script.google.com/macros/s/TESTE-GESTAO/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const turno = (id, d, ed) => ({ a: 'meu-turno', v: 1, id, editadoEm: ed, d, t: 'T1', c: 'C1', op: 'Ana', opId: '9001', s: [['06:00', '07:00', 50]], p: [], f: true });
const atend = (id, d, ed, sit) => ({ a: 'manutencao', v: 1, id, editadoEm: ed, eq: 'EQ1', eqn: 'Seladora', ini: d + 'T06:10', fim: d + 'T06:55', dur: 45, sit, tec: 'João', tecId: '9002' });
const rotina = (id, d) => ({ a: 'rotina', v: 1, id, editadoEm: d + 'T15:00:00Z', d, tec: 'João', tecId: '9002', l: [{ eq: 'EQ1', tipo: 'preventiva', min: 60 }], tot: 60 });
const backup = (ap, em, mt, mm, rt) => ({ a: 'linha-plataforma', v: 1, id: 'bk-linha-' + ap, geradoEm: em, mt, mm, rt, backup: { app: 'linha', aparelho: ap } });
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ges-drive-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); });
  // receptor v3 em memória: pastas '' (raiz) e 'Gestao'
  const drive = { '': new Map(), Gestao: new Map() }, pedidos = [];
  let fora = false, falhaIdx = false, t = Date.parse('2026-12-14T10:00:00Z');
  const por = (sub, nome, conteudo) => { const p = drive[sub || ''] || (drive[sub] = new Map()); p.set(nome, { c: conteudo, em: new Date(t += 60000).toISOString() }); };
  const rx = o => {
    const grava = o.token === GRAVA, le = grava || o.token === LE, sub = o.sub || '';
    if (o.acao === 'listar' || o.acao === 'ler') {
      if (!le || (!grava && sub !== 'Gestao')) return { ok: false, erro: 'token' };
      const p = drive[sub] || new Map();
      if (o.acao === 'listar') return { ok: true, v: 3, arquivos: [...p].map(([nome, x]) => ({ nome, em: x.em })) };
      const x = p.get(o.nome); return x ? { ok: true, v: 3, nome: o.nome, conteudo: x.c } : { ok: false, erro: 'ausente' };
    }
    if (!grava) return { ok: false, erro: 'token' };
    if (falhaIdx && o.nome === 'indice.json') { falhaIdx = false; return { ok: false, erro: 'cota' }; }
    por(sub, o.nome, o.conteudo); return { ok: true, v: 3, nome: o.nome };
  };
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const novo = async (ini, arg) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.route(URL_RX, async r => {
        const q = r.request();
        if (q.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, v: 3, pdf: true, sub: true, ler: true }) });
        const o = JSON.parse(q.postData() || '{}'); pedidos.push(o);
        if (fora) return r.abort('failed');
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rx(o)) });
      });
      await ctx.addInitScript(ini, arg);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO); return p;
    };

    const T = (d, h) => d + 'T' + h + ':00.000Z';
    const CFG = JSON.stringify({ rev: 3, linha: 'Linha Fictícia', maqs: [{ c: 'EQ1', n: 'Seladora' }, { c: 'EQ2', n: 'Rotuladora' }], modos: [], tecs: [] });
    por('Gestao', '2026-12-13.json', JSON.stringify({ a: 'linha-gestao-dia', v: 1, dia: '2026-12-13', plataforma: null, plataformaEm: '', estado: null, estadoEm: '', equipe: { mt: [], mm: [{ ...atend('a2', '2026-12-13', '2026-12-13T09:00:00Z', 'concluida'), tipo: 'corretiva', causa: 'Desgaste', acao: 'Ajuste' }], rt: [] }, equipeEm: T('2026-12-14', '09:00'), geradoEm: T('2026-12-14', '09:00') }));
    por('Gestao', 'indice.json', JSON.stringify({ a: 'linha-gestao-indice', v: 1, geradoEm: T('2026-12-14', '09:00'), linha: 'Linha Fictícia', por: { id: '7001' }, aj: { h: 'h-aj-7001' }, dias: [{ dia: '2026-12-13', h: 'h-7001', em: T('2026-12-14', '09:00') }] }));
    // o ADM 7001 já publicou um ajuste: equipamento provisório Bomba e uma correção antiga no mesmo atendimento
    por('Gestao', 'ajustes.json', JSON.stringify({ a: 'linha-gestao-ajustes', v: 1, geradoEm: T('2026-12-14', '08:00'), equip: [{ c: 'PROV-A1', n: 'Bomba de vácuo', onde: 'Sala 2', por: '7001', em: T('2026-12-14', '08:00'), ativo: true }], cor: { 'mm:a2': { c: { causa: 'Causa antiga do 7001' }, por: '7001', em: T('2026-12-14', '08:00') } } }));

    const adm = await novo(c => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', token: 'grava-ficticio', auto: false, arq: true })); localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7002'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001', '7002'] })); localStorage.setItem('mm.cfg', c); }, CFG);
    let r = await adm.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r.ok, true, JSON.stringify(r));
    assert.deepEqual(await adm.evaluate(() => VAC_GESTAO.ajustes().equip.map(e => e.n)), ['Bomba de vácuo'], 'ADM recebe os ajustes do outro ADM');

    // equipamento provisório: nome obrigatório, sem repetir
    await adm.click('[data-m="ges"]'); await adm.click('#gesCfg'); await adm.locator('#gcEqNome').waitFor();
    await adm.click('#gcEqCriar'); assert.match(await adm.locator('#gcEqMsg').innerText(), /nome/i);
    await adm.fill('#gcEqNome', 'bomba de VÁCUO'); await adm.click('#gcEqCriar'); assert.match(await adm.locator('#gcEqMsg').innerText(), /já existe/i);
    await adm.fill('#gcEqNome', 'Esteira nova'); await adm.fill('#gcEqOnde', 'Final da linha'); await adm.click('#gcEqCriar');
    assert.match(await adm.locator('#gcEqMsg').innerText(), /Esteira nova.*criado/i); assert.match(await adm.locator('#gcEqLista').innerText(), /Esteira nova[\s\S]*Bomba de vácuo|Bomba de vácuo[\s\S]*Esteira nova/);
    await adm.click('#gcNao');
    console.log('ok ADM cria equipamento provisório (nome obrigatório, sem repetir)');

    // correção por cima do original, com quem e quando
    await adm.click('#gesTabEquipe'); await adm.click('[data-ficha="mm:a2"]'); await adm.locator('#gesCorrigir').waitFor();
    assert.match(await adm.locator('#gesFicha').innerText(), /Causa antiga do 7001[\s\S]*Corrigido por ID 7001/);
    await adm.click('#gesCorrigir'); await adm.locator('#corEq').waitFor();
    const ops = await adm.locator('#corEq option').allInnerTexts(); assert.ok(ops.some(o => /Esteira nova.*provisório/.test(o)) && ops.some(o => /Seladora/.test(o)), ops.join('|'));
    await adm.selectOption('#corEq', { label: 'Esteira nova (provisório)' }); await adm.fill('#corCausa', 'Correia frouxa'); await adm.fill('#corOsm', '700999'); await adm.click('#corSalvar');
    await adm.locator('#gesFicha').waitFor(); const fc = await adm.locator('#gesFicha').innerText();
    for (const x of [/Esteira nova/, /Correia frouxa/, /700999/, /Corrigido por ID 7002/, /antes: Seladora/, /antes: Causa antiga do 7001|antes: Desgaste/, /Ajuste/]) assert.match(fc, x);
    await adm.screenshot({ path: path.join(__dirname, '../saida/gestao-correcao.png'), fullPage: true });
    await adm.click('#gesFichaFecha');
    r = await adm.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r.ok, true, JSON.stringify(r));
    const A = JSON.parse(drive.Gestao.get('ajustes.json').c);
    assert.ok(JSON.parse(drive.Gestao.get('indice.json').c).aj.h, 'o índice leva o hash dos ajustes (quem lê só baixa quando muda)');
    assert.deepEqual(A.equip.map(e => e.n).sort(), ['Bomba de vácuo', 'Esteira nova']); assert.equal(A.cor['mm:a2'].por, '7002'); assert.equal(A.cor['mm:a2'].c.causa, 'Correia frouxa');
    assert.ok(/^PROV-/.test(A.cor['mm:a2'].c.eq), 'a correção do equipamento guarda o código provisório');
    console.log('ok correção fica por cima do original (antes: …, por ID e hora) e vai ao Drive em Gestao/ajustes.json; a mais nova vale');

    // leitor (não ADM): recebe, vê corrigido, não pode corrigir; Manutenção oferece o provisório
    const ler = await novo(c => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', leitura: 'le-ficticio' })); localStorage.setItem('mm.cfg', c); }, CFG);
    r = await ler.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r.ok, true, JSON.stringify(r));
    await ler.click('[data-m="ges"]'); await ler.click('#gesTabEquipe'); await ler.click('[data-ficha="mm:a2"]');
    assert.match(await ler.locator('#gesFicha').innerText(), /Correia frouxa[\s\S]*Corrigido por ID 7002/); assert.equal(await ler.locator('#gesCorrigir').count(), 0, 'só o ADM corrige');
    const nega = await ler.evaluate(() => { try { VAC_GESTAO.ajustes.equipNovo('X'); return 'gravou'; } catch (e) { return e.message; } }); assert.match(nega, /ADM/);
    await ler.click('#gesFichaFecha'); await ler.evaluate(() => VAC_LINHA.trocar()); await ler.click('[data-m="man"]'); await ler.click('#novo'); await ler.locator('#eq').waitFor();
    const opsM = await ler.locator('#eq option').allInnerTexts(); assert.ok(opsM.some(o => /Esteira nova \(provisório\)/.test(o)), opsM.join('|'));
    console.log('ok celular comum recebe os ajustes: vê a correção, não corrige; a Manutenção oferece o equipamento provisório');

    // pacote: atendimento com equipamento provisório vai como "fora do cadastro" (eqNovo), para o ADM da plataforma validar
    const fonte = require('../../scripts/html.cjs').current().text('celular/manutencao').split('/* MANUTENCAO_CONTRATO */')[1];
    const aj = JSON.stringify({ equip: [{ c: 'PROV-Z9', n: 'Esteira nova', onde: 'Final da linha' }] });
    const MM = new Function('localStorage', fonte + '\nreturn contratoManutencao()')({ getItem: k => k === 'linha.ajustes' ? aj : null });
    const P = MM.pacote({ id: 'x1', eq: 'PROV-Z9', mf: '', ini: '2026-12-14T08:00', fim: '2026-12-14T08:30', sit: 'concluida', tipo: 'corretiva', tec: 'João', tecId: '9002' }, { maqs: [], modos: [] }, []);
    assert.equal(P.eq, ''); assert.equal(P.eqn, 'Esteira nova'); assert.deepEqual(P.eqNovo, { nome: 'Esteira nova', onde: 'Final da linha', prov: 'PROV-Z9' });
    console.log('ok pacote do provisório sai como eqNovo (eq vazio, nome e onde), para a plataforma validar');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
