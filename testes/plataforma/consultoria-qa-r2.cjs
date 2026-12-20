// Consultoria de QA, rodada 2 (20/12/2026): regressão das correções (IDs no RELATORIO_CONSULTORIA.md).
// Dados fictícios (demonstração, pastas em memória/OPFS, receptor do Drive simulado), sem internet, relógio fixo, America/Sao_Paulo.
// Cada caso falhava na versão anterior às correções (3.2.126).
// Uso: node testes/plataforma/consultoria-qa-r2.cjs [prefixo-do-caso ...]
const { chromium, devices } = require('playwright'), path = require('path'), assert = require('assert/strict'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
const espera = ms => new Promise(r => setTimeout(r, ms));
const TZ = 'America/Sao_Paulo';

async function casca(browser, porta, hash, titulo, agora, pronto) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, timezoneId: TZ }), erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
  await page.clock.setFixedTime(new Date(agora || '2026-12-18T13:00:00Z'));
  await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1');
  await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
  await page.evaluate(h => { location.hash = h; }, hash);
  const f = await (await page.locator('iframe[title="' + titulo + '"]').elementHandle({ timeout: 60000 })).contentFrame();
  await f.waitForFunction(pronto || (() => typeof Store !== 'undefined' && Store.data), null, { timeout: 60000 });
  await espera(1200);
  return { page, f, erros };
}
const semRuido = erros => erros.filter(e => !/404|Failed to load/.test(e));

// Linha.html gerado pela Administração a partir do Plataforma.html desta árvore (sem cache); servidor próprio, receptor do Drive simulado.
async function appCelular(browser) {
  const html = fs.readFileSync(path.join(ROOT, 'Plataforma.html'));
  let app = null;
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-18T10:00:00'));
  await page.goto(base + '/?demo=1#/portal');
  const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 90000 })).contentFrame();
  await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 90000 });
  await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
  const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]);
  app = fs.readFileSync(await dl.path(), 'utf8'); await ctx.close();
  return { base, srv };
}
async function celular(browser, base, init) {
  const externos = [], erros = [];
  const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: TZ, locale: 'pt-BR' });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])(?!script\.google\.com\/macros\/s\/FICTICIO)/, r => { externos.push(r.request().url()); r.abort(); });
  await ctx.clock.install({ time: new Date('2026-12-18T10:20:00-03:00') });
  const m = await ctx.newPage(); m.on('pageerror', e => erros.push(e.message)); m.on('dialog', d => d.accept());
  if (init) await m.addInitScript(init);
  await m.goto(base + '/Linha.html');
  return { m, ctx, erros, externos };
}
const URL_R = 'https://script.google.com/macros/s/FICTICIO/exec';

const CASOS = {
  // L36-01: às 02:30 em Brasília o turno é o T3 que começou em 16/12; o "Feito" grava dia 16 (antes: turno/dia do relógio do navegador ou UTC)
  async 'L36-01 checklist do 3º turno na madrugada'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/linha', 'Módulo Linha 360°', '2026-12-17T05:30:00Z', () => typeof Store !== 'undefined' && Store.data && document.querySelector('#ficha'));
    const r = await f.evaluate(async () => {
      Store.commit({ k: 'chk', it: { id: 'CKX', titulo: 'Checklist fictício por turno', ponto: null, posto: null, frequencia: 'turno', ativo: true } }); ir('checklists');
      await new Promise(r => setTimeout(r, 800));
      const out = { turno: turnoAgora() }, bt = document.querySelector('[data-feito="CKX"]'); out.botao = !!bt; if (bt) bt.click();
      await new Promise(r => setTimeout(r, 600));
      const fe = (Store.data.feitos || []).filter(x => x.checklist === 'CKX').slice(-1)[0]; out.gravado = fe && { dia: fe.dia, turno: fe.turno };
      return out;
    });
    assert.equal(r.turno, 'T3', 'turnoAgora às 02:30 é T3'); assert.ok(r.botao, 'botão Feito do checklist');
    assert.deepEqual(r.gravado, { dia: '2026-12-16', turno: 'T3' }, 'Feito grava o dia em que o T3 começou');
    assert.deepEqual(semRuido(erros), []); await page.close();
  },
  // L36-02: proposta do celular ADM com categoria nova + pergunta nova nela é aprovada inteira
  async 'L36-02 proposta categoria e pergunta nova'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/linha', 'Módulo Linha 360°', '2026-12-18T13:00:00Z', () => typeof ModProp !== 'undefined' && document.querySelector('#ficha'));
    const r = await f.evaluate(() => {
      const P = { a: 'linha-modelos-proposta', v: 1, id: 'PZ1', base: 0, baseEm: '2026-12-18T09:00:00.000Z', geradoEm: '2026-12-18T09:30:00.000Z', porId: '1001', mudancas: [
        { alvo: 'cil.cat', tipo: 'novo', ref: 'ZYX', campos: { nome: ['', '9 · Zona extra'] } },
        { alvo: 'cil.item', tipo: 'novo', ref: 'kz1', chave: 'kz1', campos: { cat: [null, 'ZYX'], o: [null, 'Pergunta na categoria nova'], como: [null, 'Como'], crit: [null, 'Critério'], resp: [null, 'Operador'], min: [null, 4], nivel: [null, 1], gmp: [null, false] } }] };
      const A = ModProp.analisar(P), estados = A.linhas.map(l => l.estado), res = ModProp.aplicar(P, {});
      return { estados, res, cat: !!cilCats().find(c => c.id === 'ZYX'), item: !!cilItens(null, true).find(i => i.chave === 'kz1') };
    });
    assert.deepEqual(r.estados, ['ok', 'ok'], 'análise: categoria e pergunta ok · ' + JSON.stringify(r.estados));
    assert.equal(r.res.aplicadas, 2, 'aplicadas'); assert.equal(r.res.recusadas, 0, 'recusadas');
    assert.ok(r.cat, 'categoria criada'); assert.ok(r.item, 'pergunta criada');
    assert.deepEqual(semRuido(erros), []); await page.close();
  },
  // L36-03: no último dia útil da semana, marcar "Feito" numa obrigatória não troca o conjunto da lista do Plano do dia
  async 'L36-03 plano do dia estável ao marcar feito'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/linha', 'Módulo Linha 360°', '2026-12-20T13:00:00Z', () => typeof cilPlanejar !== 'undefined' && document.querySelector('#ficha'));
    const r = await f.evaluate(() => {
      const ref = '2026-12-20', D = { cil: { feitos: [] } }, P = { data: ref, turno: 'T1', tempo: 180, pessoas: 3, troca: false };
      const foto = () => { const R = cilPlanejar(P, D); return { esc: R.esc.map(c => c.i.id), forc: R.esc.filter(c => c.forca).map(c => c.i.id) }; };
      const a = foto(), alvo = a.forc[0];
      if (alvo) D.cil.feitos.push({ id: alvo + '|' + ref + '|T1', item: alvo, dia: ref, turno: 'T1' });
      const b = foto();
      return { obrig: a.forc.length, alvo, entraram: b.esc.filter(x => !a.esc.includes(x)), sairam: a.esc.filter(x => !b.esc.includes(x)) };
    });
    assert.ok(r.obrig > 0 && r.alvo, 'cenário tem obrigatória hoje');
    assert.deepEqual(r.entraram, [], 'nada novo entra na lista'); assert.deepEqual(r.sairam, [], 'nada sai da lista');
    assert.deepEqual(semRuido(erros), []); await page.close();
  },
  // TLV-02: tag de máquina fora do cadastro não derruba a linha; aparece no aviso "fora do cadastro"
  async 'TLV-02 tag de máquina fora do cadastro'(b, porta) {
    const { page, f, erros } = await casca(b, porta, '#/oee', 'Módulo Produção', '2026-12-10T13:00:00Z', () => typeof Timeline !== 'undefined' && typeof db === 'function' && db());
    const r = await f.evaluate(() => {
      const d = JSON.parse(JSON.stringify(db())), hoje = U.today();
      Timeline.store(d).tagEvents.push({ id: 'tgX', m: 'mac_EQ99', t: 'FAULT', s: hoje + 'T03:00:00', e: hoje + 'T03:40:00', by: 'teste', at: '' });
      const a = Timeline.tm(hoje + ' 02:00'), M = Timeline.modelo(d, { a, b: a + 180, lineId: 'line_vac' });
      return { parada: Math.round(M.t.parada), segs: M.linha.segs.map(s => s.state + (s.ev ? ':' + s.ev.src : '')), fora: M.foraCad ? JSON.stringify([...M.foraCad.entries()]) : '' };
    });
    assert.equal(r.parada, 0, 'a linha não registra parada pela tag órfã · ' + JSON.stringify(r.segs));
    assert.ok(!r.segs.some(s => /parada|FAULT|tag/i.test(s)), 'faixa da linha sem parada · ' + r.segs.join(','));
    assert.ok(/EQ99/.test(r.fora), 'a tag aparece no aviso fora do cadastro · ' + r.fora);
    assert.deepEqual(semRuido(erros), []); await page.close();
  },
  // CEL-01: mapa.json do Drive com x malicioso não é guardado nem executado
  async 'CEL-01 mapa do Drive não executa marcação'(b) {
    const { base, srv } = await appCelular(b);
    try {
      const mapa = { a: 'linha-mapa', v: 1, id: 'mp-drive', geradoEm: '2026-12-18T12:00:00.000Z', vb: [100, 100], pontos: [
        { id: 'p0', n: 'P0', nome: 'Ponto válido', x: 20, y: 30, eqs: ['EQ01'] },
        { id: 'p1', n: 'P1', nome: 'Ponto fictício', x: '10%;top:10%"><img src=x onerror=top.name+=1><i x="', y: 10, eqs: ['EQ01'] }] };
      const { m, ctx, erros } = await celular(b, base, () => { localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/FICTICIO/exec', leitura: 'leitura-ficticia' })); localStorage.setItem('linha.instalado', '1'); });
      await ctx.route(URL_R + '*', async r => { const q = r.request(); if (q.method() === 'GET') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, v: 5, pdf: true, sub: true, ler: true, equipe: true, pdfLer: true }) });
        const p = JSON.parse(q.postData() || '{}'); let o = { ok: false, erro: 'ausente' };
        if (p.acao === 'listar') o = { ok: true, arquivos: [{ nome: 'planta_baixa.svg', em: '2026-12-18T10:00:00.000Z' }, { nome: 'indice.json', em: '2026-12-18T12:00:00.000Z' }] };
        else if (p.acao === 'ler' && p.nome === 'indice.json' && /equipe/.test(String(p.sub))) o = { ok: true, conteudo: JSON.stringify({ a: 'linha-equipe-indice', v: 1, em: '', dias: {}, itens: {} }) };
        else if (p.acao === 'ler' && p.nome === 'indice.json') o = { ok: true, conteudo: JSON.stringify({ a: 'linha-gestao-indice', v: 1, geradoEm: '2026-12-18T12:00:00.000Z', dias: [], mp: { h: 'h1' } }) };
        else if (p.acao === 'ler' && p.nome === 'mapa.json') o = { ok: true, conteudo: JSON.stringify(mapa) };
        else if (p.acao === 'ler' && p.nome === 'planta_baixa.svg') o = { ok: true, conteudo: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#eee"/></svg>' };
        return r.fulfill({ contentType: 'application/json', body: JSON.stringify(o) }); });
      await m.locator('[data-m="ges"]').waitFor(); await m.click('[data-m="ges"]');
      await m.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('linha.mapa') || 'null')?.id === 'mp-drive'; } catch (e) { return false; } }, null, { timeout: 30000 });
      const guardado = JSON.parse(await m.evaluate(() => localStorage.getItem('linha.mapa'))).pontos;
      assert.ok(guardado.every(p => typeof p.x === 'number' && typeof p.y === 'number'), 'só pontos com x/y numéricos · ' + JSON.stringify(guardado.map(p => p.x)));
      assert.ok(!JSON.stringify(guardado).includes('onerror'), 'nenhum ponto carrega a marcação');
      await m.click('#vacHome'); await m.click('[data-m="man"]'); await m.locator('#novo').waitFor(); await m.click('#novo'); await m.waitForTimeout(2000);
      const r = await m.evaluate(() => ({ img: document.querySelectorAll('img[src="x"]').length, name: window.name }));
      assert.equal(r.name, '', 'nenhum script executou (window.name)'); assert.equal(r.img, 0, 'nenhuma imagem injetada');
      assert.deepEqual(semRuido(erros), []); await ctx.close();
    } finally { srv.close(); }
  },
  // CEL-02: lista local ilegível não vira "apagado" no Drive
  async 'CEL-02 leitura ilegível não apaga no Drive'(b) {
    const { base, srv } = await appCelular(b);
    try {
      const posts = [];
      const { m, ctx, erros } = await celular(b, base, () => { localStorage.setItem('mt.etapas', 'false'); if (!localStorage.getItem('linha.backup')) localStorage.setItem('linha.backup', JSON.stringify({ url: 'https://script.google.com/macros/s/FICTICIO/exec', token: 'token-ficticio', auto: false, arq: true })); });
      await ctx.route(URL_R + '*', async r => { const q = r.request(); if (q.method() === 'GET') return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, v: 5, pdf: true, sub: true, ler: true, equipe: true }) });
        const p = JSON.parse(q.postData() || '{}'); posts.push({ nome: p.nome, sub: p.sub, item: p.item }); return r.fulfill({ contentType: 'application/json', body: JSON.stringify({ ok: true, nome: p.nome, v: 5 }) }); });
      await m.click('[data-m="op"]'); await m.click('#lancar'); await m.waitForSelector('[data-real]');
      await m.fill('[data-real="0"]', '50'); await m.locator('[data-real="0"]').dispatchEvent('change');
      await m.waitForTimeout(500); await m.evaluate(() => dispatchEvent(new Event('online')));
      await m.waitForFunction(() => { try { return Object.keys(JSON.parse(localStorage.getItem('linha.bk.itens') || '{}')).length > 0; } catch (e) { return false; } }, null, { timeout: 20000 });
      assert.ok(posts.some(p => p.item && !p.item.apagado), 'o turno foi enviado ao receptor simulado');
      await m.click('#vacHome'); await m.locator('[data-m="op"]').waitFor();
      const n0 = posts.length;
      await m.evaluate(() => { localStorage.setItem('mt.turnos', '{"defeito":'); dispatchEvent(new Event('online')); });
      await m.waitForTimeout(4000);
      const apag = posts.slice(n0).filter(p => p.item && p.item.apagado);
      assert.deepEqual(apag, [], 'nenhum pedido de apagar com a lista ilegível');
      assert.deepEqual(semRuido(erros), []); await ctx.close();
    } finally { srv.close(); }
  },
  // CEL-03: scrap "Por máquina" sem valor é ausência (null), não zero, no celular e na prévia da Produção
  async 'CEL-03 scrap por máquina vazio'(b, porta) {
    const { base, srv } = await appCelular(b);
    try {
      const { m, ctx, erros } = await celular(b, base, () => localStorage.setItem('mt.etapas', 'false'));
      await m.click('[data-m="op"]'); await m.click('#lancar'); await m.waitForSelector('[data-real]');
      await m.fill('[data-real="0"]', '50'); await m.locator('[data-real="0"]').dispatchEvent('change');
      await m.click('[data-sm="maq"]'); await m.waitForTimeout(300);
      const r = await m.evaluate(() => { const T = TURNOS[TURNOS.length - 1]; return { modo: T.scrapModo, scrap: resumo(T).scrap, P: pacote(T) }; });
      assert.equal(r.modo, 'maq'); assert.equal(r.scrap, null, 'resumo do celular: scrap ausente');
      const pg = await (await b.newContext({ viewport: { width: 1440, height: 1000 } })).newPage();
      await pg.clock.setFixedTime(new Date('2026-12-18T15:00:00')); await pg.goto(base + '/?demo=1#/oee');
      const f = await (await pg.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 90000 })).contentFrame();
      await f.waitForFunction(() => typeof CelImp !== 'undefined' && typeof db === 'function' && db(), null, { timeout: 90000 });
      const p = await f.evaluate(P => { const X = CelImp.plano(P); return { scrap: X.scrap, prev: (CelImp.prevHtml(X).match(/Scrap: <b>([^<]*)<\/b>/) || [])[1] }; }, r.P);
      assert.equal(p.scrap, null, 'CelImp.plano: scrap null (não zero)'); assert.match(p.prev || '', /não informado/i, 'prévia diz "não informado" · ' + p.prev);
      assert.deepEqual(semRuido(erros), []); await ctx.close(); await pg.context().close();
    } finally { srv.close(); }
  },
  // FER-01/02/03: Verificar pasta concorda com a plataforma (bases de versão errada = erro; pasta de backup só com log = aviso)
  async 'FER-01 FER-02 FER-03 verificar pasta'(b, porta) {
    const page = await b.newPage(), erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-20T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + porta + '/Verificar-pasta.html');
    const r = await page.evaluate(async () => {
      const agora = Date.now(), J = (o, n, t) => new File([JSON.stringify(o)], n, { lastModified: t || agora });
      const ex = { exportsVersion: 1, pendencias: [] }, v = m => VERSOES[m];
      const cad = { schema: 'vac-cadastros', schemaVersion: VAC_CAD_FORMATO, rev: 3, appVersion: v('portal'), usuarios: [{ codigo: '1001', nome: 'Pessoa Teste', perfil: 'ADMIN', senha: { hash: 'x' } }], perfis: [{ codigo: 'ADMIN', permissoes: {} }] };
      const base = (m, extra) => ({ schemaVersion: 1, rev: 5, appVersion: v(m), exports: ex, ...extra });
      const M = new Map([
        ['00. Bases/vacutainer-cadastros.json', J(cad, 'c.json')], ['00. Bases/portal-base.json', J(base('portal'), 'p.json')],
        ['00. Bases/oee-vacutainer-base.json', J(base('oee', { schemaVersion: 1 }), 'o.json')],
        ['00. Bases/ordens-base.json', J({ rev: 2, ordens: [] }, 'or.json')],
        ['00. Bases/perdas-base.json', J(base('perdas', { schemaVersion: 99 }), 'pe.json')],
        ['00. Bases/fifo-base.json', J(base('gel'), 'g.json')], ['00. Bases/paradas-base.json', J(base('paradas'), 'pa.json')],
        ['00. Backups/Paradas/registro-backup-est1.log', new File(['2026-12-20T09:00 falha: NotAllowedError\n'], 'l.log', { lastModified: agora })],
        ...['Cadastros', 'Portal', 'OEE', 'Perdas', 'Gel'].map(b => ['00. Backups/' + b + '/x-2026-12-20.json', J({}, 'b.json')])]);
      const R = await conferir({ nome: 'Linha ficticia', mapa: M });
      const linha = (sec, item) => { const s = R.secoes.find(x => x.titulo.startsWith(sec)); const l = s && s.linhas.find(l => l.cel[0] === item); return l ? { st: l.st, txt: l.cel.slice(-1)[0] } : null; };
      return { producao: linha('Bases', 'Produção'), ordens: linha('Bases', 'Ordens SAP (Produção)'), waste: linha('Bases', 'Waste'), backup: linha('Backups', 'Paradas') };
    });
    const erro = x => x && /erro/i.test(x.st), mal = [];
    if (!erro(r.producao)) mal.push('FER-01: Produção schemaVersion 1 deve ser erro · ' + JSON.stringify(r.producao));
    if (!erro(r.waste)) mal.push('FER-02: Waste schemaVersion 99 deve ser erro · ' + JSON.stringify(r.waste));
    if (!erro(r.ordens)) mal.push('FER-02: Ordens sem schemaVersion deve ser erro · ' + JSON.stringify(r.ordens));
    if (!(r.backup && /aviso|atencao|atenção/i.test(r.backup.st) && /Base em uso e nenhum backup aqui/.test(r.backup.txt))) mal.push('FER-03: pasta só com .log deve ser aviso "Base em uso e nenhum backup aqui" · ' + JSON.stringify(r.backup));
    assert.deepEqual(mal, []);
    assert.deepEqual(erros, []); await page.close();
  },
  // FER-04: Comparar importação não deixa nomes reais (fora da tabela ou iniciados por "*") na amostra
  async 'FER-04 comparar importação sem nomes'(b, porta) {
    const page = await b.newPage(), erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.goto('http://127.0.0.1:' + porta + '/Comparar-importacao.html');
    const txt = ['Plano de ação da linha — coordenadora: Fulana Beltrana de Tal', 'Emitido por Ciclano Exemplo Silva em 01/12/2026', '',
      'Título\tResponsável\tPrazo\tStatus', 'Trocar correia da esteira\tPessoa Real Um\t2026-12-10\tAberta', 'Revisar sensor\t*Pessoa Real Dois\t2026-12-12\tAberta'].join('\n');
    const r = await page.evaluate(t => { document.querySelector('#tipo').value = 'ACOES'; document.querySelector('#txt').value = t; analisar();
      const am = (document.querySelector('#out').value.split('```')[1] || '').trim();
      return { am, vaza: ['Fulana Beltrana', 'Ciclano Exemplo', 'Pessoa Real Um', 'Pessoa Real Dois'].filter(n => am.includes(n)) }; }, txt);
    assert.ok(r.am.length > 0, 'há amostra'); assert.deepEqual(r.vaza, [], 'nomes fora da tabela e célula "*" não aparecem na amostra');
    // revisão independente: linha Ordem (resto mantido) e Denominação com "manter descrições" não são acusadas como nome que sobrou
    const fp = await page.evaluate(() => { document.querySelector('#tipo').value = 'ACOES'; document.querySelector('#keepDesc').checked = true;
      document.querySelector('#txt').value = ['Ordem 1000123 Tubo Vacutainer Final', 'Denominação: Tubo Vacutainer', '', 'Título\tResponsável\tPrazo\tStatus', 'Trocar correia\tPessoa Real Um\t2026-12-10\tAberta'].join('\n'); analisar();
      return document.querySelector('#seg').innerText; });
    assert.ok(!/Tubo Vacutainer/.test(fp), 'Tubo Vacutainer não é acusado como nome que sobrou · ' + fp);
    assert.deepEqual(erros, []); await page.close();
  },
  // ADM-01: Reunião diária grava responsavelId para nome único do cadastro; Iniciativas converte com o mesmo ID
  async 'ADM-01 reunião diária com ID do responsável'(b, porta) {
    const page = await b.newPage({ viewport: { width: 1440, height: 1000 }, timezoneId: TZ }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
    await page.clock.setFixedTime(new Date('2026-12-10T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await page.locator('.page-tabs button[data-tab-id="reuniao"]').click();
    await page.waitForFunction(() => { const f = [...document.querySelectorAll('iframe')].find(f => f.title === 'Módulo Administração'); try { return f && f.offsetParent && f.contentWindow.vacPagina.info().aba === 'reuniao'; } catch (e) { return false; } }, null, { timeout: 30000 });
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle()).contentFrame();
    await f.waitForSelector('#rNovo'); await espera(800);
    const pessoa = await f.evaluate(() => { const u = (Cad.D.usuarios || []).filter(u => u.ativo !== false && u.nome); const n = u.find(x => u.filter(y => y.nome === x.nome).length === 1); return { codigo: n.codigo, nome: n.nome }; });
    await f.fill('#rNovo', 'Item fictício de pauta'); await f.click('#rAdd'); await espera(1200);
    await f.locator('.reu-aq').last().fill('Ação fictícia'); await f.locator('.reu-ar').last().fill(pessoa.nome); await f.locator('[data-nac]').last().click(); await espera(1500);
    const ex = await f.evaluate(() => { const L = reuAcoesExport(Store.B), a = L[L.length - 1]; return a && { titulo: a.titulo, responsavel: a.responsavel, responsavelId: a.responsavelId }; });
    assert.ok(ex, 'ação exportada'); assert.equal(String(ex.responsavelId), String(pessoa.codigo), 'export traz o código do cadastro');
    await page.evaluate(() => { location.hash = '#/inic'; });
    const fi = await (await page.locator('iframe[title="Módulo Iniciativas / Ações"]').elementHandle({ timeout: 60000 })).contentFrame();
    await fi.waitForFunction(() => typeof ImpReuniao !== 'undefined', null, { timeout: 60000 });
    const c = await fi.evaluate(x => { const a = ImpReuniao.conv({ id: 'x1', ref: 'r', titulo: x.titulo, responsavel: x.responsavel, responsavelId: x.responsavelId }, new Date().toISOString()); return { responsavel: a.responsavel, responsavelId: a.responsavelId }; }, ex);
    assert.equal(String(c.responsavelId), String(pessoa.codigo), 'Iniciativas grava o mesmo ID');
    assert.deepEqual(semRuido(erros), []); await page.close();
  },
  // NAV-01: trocar de página pelo menu leva a janela ao topo
  async 'NAV-01 menu volta ao topo'(b, porta) {
    const { page, erros } = await navegacao(b, porta, '#/oee', 'Produção');
    const maxY = await page.evaluate(() => { const m = document.documentElement.scrollHeight - innerHeight; scrollTo(0, Math.round(m / 2)); return Math.round(scrollY); });
    assert.ok(maxY > 100, 'a página de partida rola · ' + maxY);
    await page.click('.sidebar .nav-item[title="Paradas"]'); await espera(900);
    const y = await page.evaluate(() => Math.round(scrollY));
    assert.equal(y, 0, 'após o menu a janela está no topo');
    assert.deepEqual(semRuido(erros), []); await page.close();
  },
  // NAV-03: "Explorar dados" no fim da Visão geral deixa a barra do módulo visível
  async 'NAV-03 explorar dados mostra o topo'(b, porta) {
    const { page, erros } = await navegacao(b, porta, '#/oee?tab=overview', 'Produção');
    const f = await (await page.locator('iframe[title="Módulo Produção"]').elementHandle()).contentFrame();
    const bt = await f.waitForSelector('[data-vgl-go="stops"]', { timeout: 20000 }); await bt.scrollIntoViewIfNeeded(); await espera(300);
    const antes = await page.evaluate(() => Math.round(scrollY)); assert.ok(antes > 200, 'casca rolada ao fim · ' + antes);
    await bt.click(); await espera(1500);
    const r = await page.evaluate(() => { const t = document.querySelector('.module-toolbar'); return { top: t ? Math.round(t.getBoundingClientRect().top) : null, y: Math.round(scrollY) }; });
    assert.ok(r.top !== null && r.top >= 0, 'topo de .module-toolbar visível · ' + JSON.stringify(r));
    assert.deepEqual(semRuido(erros), []); await page.close();
    // revisão independente: clicar dentro do módulo (zoom da Linha do tempo, logo após abrir pelo link) não mexe na janela
    const n2 = { page: await b.newPage({ viewport: { width: 1366, height: 768 } }), erros: [] }; n2.page.on('pageerror', e => n2.erros.push(e.message));
    await n2.page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1#/oee?tab=timeline');
    await n2.page.waitForFunction(() => [...document.querySelectorAll('iframe')].some(f => f.offsetParent && f.contentWindow.vacPagina?.pronto?.() && f.contentDocument.querySelector('#tloCv')), null, { timeout: 60000 }); await espera(600);
    const f2 = await (await n2.page.locator('iframe[title="Módulo Produção"]').elementHandle()).contentFrame();
    await (await f2.waitForSelector('#tloCv', { timeout: 20000 })).scrollIntoViewIfNeeded(); await espera(300);
    const y1 = await n2.page.evaluate(() => Math.round(scrollY));
    await f2.evaluate(() => document.querySelector('[data-tlzoom="hora"]').click()); await espera(1200);
    const y2 = await n2.page.evaluate(() => Math.round(scrollY));
    assert.ok(y1 > 200 && y2 === y1, 'zoom não move a janela · ' + y1 + ' → ' + y2);
    assert.deepEqual(semRuido(n2.erros), []); await n2.page.close();
  },
  // NAV-05: aba inexistente no link não quebra nem deixa o quadro em branco
  async 'NAV-05 link com aba inexistente'(b, porta) {
    for (const [hash, titulo] of [['#/paradas?tab=naoexiste', 'Paradas'], ['#/oee?tab=xyz', 'Produção']]) {
      const { page, erros } = await navegacao(b, porta, hash, titulo); await espera(2500);
      const r = await page.evaluate(n => { const f = document.querySelector('iframe[title="Módulo ' + n + '"]'); let h2 = '', txt = '', erro = false;
        try { const d = f.contentDocument; erro = /Erro ao montar a tela/.test(d.body.innerText); const e = d.querySelector('h2'); h2 = e ? e.textContent.trim() : ''; txt = d.body.innerText.trim().length; } catch (e) { }
        return { h2, txt, erro, quadro: f ? Math.round(f.getBoundingClientRect().height) : 0 }; }, titulo);
      assert.equal(r.erro, false, hash + ': sem "Erro ao montar a tela"');
      assert.ok(r.h2 && r.txt > 50 && r.quadro > 100, hash + ': quadro com conteúdo · ' + JSON.stringify(r));
      assert.deepEqual(semRuido(erros).filter(e => !/tab/i.test(e) || true), [], hash + ': sem erro JS'); await page.close();
    }
  },
};

// Casca aberta direto na rota (viewport de teste da navegação), esperando o módulo ficar pronto.
async function navegacao(browser, porta, hash, titulo) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, timezoneId: TZ }), erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
  await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1' + hash);
  await page.waitForSelector('.app-shell', { timeout: 60000 });
  await page.waitForFunction(n => { const f = document.querySelector('iframe[title="Módulo ' + n + '"]'); try { const w = f && f.contentWindow; return !!(w && w.vacPagina && w.vacPagina.pronto && w.vacPagina.pronto()); } catch (e) { return false; } }, titulo, { timeout: 60000 }).catch(() => {});
  await espera(1800);
  return { page, erros };
}

(async () => {
  const srv = require(ROOT + '/scripts/servidor-testes.cjs').server(); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()), porta = srv.address().port;
  const so = process.argv.slice(2), falhas = [];
  try {
    for (const [nome, fn] of Object.entries(CASOS)) {
      if (so.length && !so.some(s => nome.startsWith(s))) continue;
      try { await fn(browser, porta); console.log('ok  ', nome); } catch (e) { falhas.push(nome); console.log('FALHA', nome, '·', String(e.message).split('\n')[0]); }
    }
  } finally { await browser.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' caso(s) falharam'); process.exit(1); }
  console.log('consultoria-qa-r2: todos os casos passaram');
})().catch(e => { console.error(e); process.exit(1); });
