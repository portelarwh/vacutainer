// Módulos do Linha por perfil, ressalvas da entrega 1 (23/12/2026): o que ficou aberto num módulo que o perfil não mostra.
//  R2. da própria pessoa ou sem dono: "Abrir para concluir" abre o módulo sem cartão no menu nem mudança de perfil; lá dentro não começa nada novo;
//      tudo concluído, o acesso some. De outra pessoa: sem botão, e o aviso diz que ela mesma se identifica em Trocar;
//  R1. nenhum texto manda para um caminho que não existe (menu e Enviar);
//  R3. a confirmação de quem usa lista também a rotina aberta.
// Página gerada pela Administração, dados fictícios, relógio fixo, sem internet. CAPTURAS=<pasta> grava o aviso em claro e escuro.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), DIA = '2026-11-20', ONTEM = '2026-11-19', CAP = process.env.CAPTURAS || '';
const cel = (op, man, ges, chk) => ({ par: false, op, man, ges, chk, cad: false, enviar: false }),   /* Paradas (par-painel.cjs) e Cadastro (Entrega 5a) escondidos nestes perfis */ u = (codigo, nome, perfil) => ({ codigo, nome, perfil, turno: 'T1', email: codigo + '@ficticio.teste', ativo: true });
const PERFIS = [{ codigo: 'OPER2', nome: 'Operador II', celular: cel(false, false, true, true), ativo: true }, { codigo: 'OPER', nome: 'Operador', celular: cel(true, false, false, true), ativo: true }, { codigo: 'LIDER', nome: 'Líder', ativo: true }];
const PESSOAS = [u('0701', 'Bia Fictícia', 'OPER2'), u('0702', 'Átila Fictício', 'OPER'), u('0703', 'Lia Fictícia', 'LIDER')];
const TURNO = (id, dono, x = {}) => ({ id, data: ONTEM, turno: 'T1', operador: dono ? 'Nome ' + dono : 'Ana', operadorId: dono, cat: 'C1', lote: 'L1', op: '', fechado: false, slots: [{ de: '06:00', ate: '07:00', real: 40, par: [] }], scrapModo: 'total', scrapTotal: 0, scrapMaq: {}, gel: { itens: {} }, obs: '', ...x });
const ATEND = (id, dono, x = {}) => ({ id, tec: dono ? 'Nome ' + dono : 'Ana', tecId: dono, eq: 'EQ1', mf: '_', mfTxt: 'x', parou: false, tipo: 'corretiva', cond: 'linha', ini: DIA + 'T08:00', fim: '', sint: 's', causa: 'c', acao: 'a', pecas: '', sit: 'pendente', obs: '', fotos: [], criadoEm: DIA + 'T11:00:00.000Z', enviado: false, ...x });
const ROTINA = (id, dono, x = {}) => ({ id, data: DIA, tec: dono ? 'Nome ' + dono : 'Ana', tecId: dono, linhas: [{ id: 'l1', cat: 'limpeza', tipo: 'outros', eq: '', min: 10, ini: '08:00' }], fechada: false, enviado: false, criadoEm: DIA + 'T11:00:00.000Z', ...x });
(async () => {
  let app = ''; const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser; const falhas = [], erros = [], externos = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + String(e.stack || e.message).slice(0, 1500)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')()); const base = 'http://127.0.0.1:' + srv.address().port;
    { const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage(); page.on('pageerror', e => erros.push('plataforma: ' + e.message)); await page.clock.setFixedTime(new Date(DIA + 'T09:00:00Z')); await page.goto(base + '/?demo=1#/portal');
      const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração'); await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP !== 'undefined', null, { timeout: 60000 });
      app = await f.evaluate(([U, P]) => { const D = JSON.parse(JSON.stringify(Cad.D)); D.usuarios = U; D.perfis = P; D.rev = 50; return MT_APP.gerarLinha(D); }, [PESSOAS, PERFIS]); await page.context().close(); }
    const celular = async (eu, ls, { tema = 'light', w = 390, h = 844 } = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, colorScheme: tema, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); }); await ctx.clock.install({ time: new Date(DIA + 'T10:20:00-03:00') });
      const n = PESSOAS.find(x => x.codigo === eu).nome, S = { 'linha.instalado': '1', 'linha.eu': eu, 'mt.operador': JSON.stringify(n), 'mt.operadorId': JSON.stringify(eu), 'mm.tec': JSON.stringify(n), 'mm.tecId': JSON.stringify(eu), ...ls };
      await ctx.addInitScript(s => { if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, S);
      const m = await ctx.newPage(); m.on('pageerror', e => erros.push('celular: ' + e.message)); m.on('dialog', d => d.accept()); await m.goto(base + '/Linha.html');
      return Object.assign(m, { menu: () => m.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }), mods: () => m.locator('.mods2 [data-m]').evaluateAll(L => L.map(b => b.dataset.m)), aviso: async () => (await m.locator('#pfAviso').count()) ? (await m.locator('#pfAviso').innerText()).replace(/\s+/g, ' ').trim() : '',
        botao: k => m.locator(`#pfAviso [data-con="${k}"]`), dentro: k => m.waitForFunction(k => window.VAC_LINHA && VAC_LINHA.modulo === k && document.querySelector('#app main'), k, { timeout: 8000 }), qtd: k => m.evaluate(k => JSON.parse(localStorage.getItem(k) || '[]').length, k),
        toast: async t => { await m.locator('.toast', { hasText: t }).last().waitFor({ timeout: 4000 }); }, sai: () => m.context().close() });
    };
    const NAO = k => new RegExp('Seu perfil não começa ' + k + ' aqui\\. Conclua o que está aberto\\.');

    // botões de começar desativados, com o motivo escrito na tela
    const parado = async (m, B, motivo) => { for (const b of B) assert.equal(await m.locator(b).first().isDisabled(), true, b + ' desativado'); const t = await m.locator('#soMotivo').innerText(); assert.match(t, motivo); assert.equal(await m.locator('#soMotivo').isVisible(), true); assert.equal(await m.locator(B[0]).getAttribute('aria-describedby'), 'soMotivo'); };

    // ---------- R2
    await caso('R2 turno da própria pessoa: abre para concluir, não começa outro, e concluído o acesso some', async () => {
      const m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0701')] }); await m.menu(); assert.deepEqual(await m.mods(), ['ges', 'chk']);
      const b = m.botao('op'); assert.equal((await b.innerText()).trim(), 'Abrir para concluir'); assert.match(await b.getAttribute('aria-label'), /^Abrir para concluir: Operação$/); assert.ok((await b.boundingBox()).height >= 48, 'alvo de 48 px');
      await b.click(); await m.dentro('op'); assert.equal(await m.evaluate(() => VAC_LINHA.soConcluir()), true); assert.equal(await m.evaluate(() => localStorage.getItem('linha.eu')), '0701');
      await parado(m, ['#lancar', '#outroTurno'], NAO('turno novo')); await m.evaluate(() => lancarAgora(false)); await m.toast(NAO('turno novo')); assert.equal(await m.qtd('mt.turnos'), 1, 'lançar o turno de agora não cria outro');
      await m.evaluate(d => abrirOutro(d, 'T2'), ONTEM); assert.equal(await m.qtd('mt.turnos'), 1, 'outro turno também não');
      await m.locator('[data-continua="t1"]').first().click(); await m.waitForFunction(() => location.hash === '#turno'); assert.equal(await m.evaluate(() => atual().id), 't1', 'o aberto continua');
      await m.click('#vacHome'); await m.menu(); assert.equal(await m.botao('op').count(), 1, 'ainda aberto: o caminho continua'); await m.botao('op').click(); await m.dentro('op');
      await m.evaluate(() => { TURNOS[0].fechado = true; TURNOS[0].fechadoEm = new Date().toISOString(); salvarT(); }); await m.click('#vacHome'); await m.menu();
      assert.equal(await m.botao('op').count(), 0); assert.match(await m.aviso(), /^Há 1 turno não enviado de Operação\./); assert.deepEqual(await m.mods(), ['ges', 'chk']);
      await m.evaluate(() => sessionStorage.setItem('linha.ir', 'op')); await m.reload(); await m.menu(); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false, 'concluído, não abre mais'); await m.sai(); });

    await caso('R2 sem dono: também abre', async () => { for (const [k, ls] of [['op', { 'mt.turnos': [TURNO('t1', '')] }], ['man', { 'mm.atend': [ATEND('a1', '')] }], ['man', { 'mm.rotinas': [ROTINA('r1', '')] }]]) {
      const m = await celular('0701', ls); await m.menu(); await m.botao(k).click(); await m.dentro(k); if (ls['mm.rotinas']) { await m.evaluate(() => ir('rot')); await m.locator('#rFechar').click(); await m.waitForFunction(() => JSON.parse(localStorage.getItem('mm.rotinas'))[0].fechada === true);
        assert.equal(await m.evaluate(() => JSON.parse(localStorage.getItem('mm.rotinas'))[0].tec), 'Ana', 'concluir não troca quem fez'); await m.click('#vacHome'); await m.menu(); assert.equal(await m.botao('man').count(), 0); } await m.sai(); } });

    await caso('R2 de outra pessoa: sem botão, diz para ela se identificar', async () => {
      let m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0702')], 'mm.atend': [ATEND('a1', '0703')], 'mm.rotinas': [ROTINA('r1', '0702')] }); await m.menu(); assert.equal(await m.locator('[data-con]').count(), 0);
      assert.match(await m.aviso(), /Há 1 turno aberto de Operação, de Átila Fictício\. Para concluir, essa pessoa se identifica em Dados e envio › Trocar\./); assert.match(await m.aviso(), /Há 1 atendimento e 1 rotina abertos de Manutenção, de Lia Fictícia e Átila Fictício\. Para concluir, cada pessoa se identifica em Dados e envio › Trocar\./);
      await m.evaluate(() => sessionStorage.setItem('linha.ir', 'op')); await m.reload(); await m.menu(); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false); await m.sai();
      m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0701'), TURNO('t2', '0799', { turno: 'T2' })] }); await m.menu(); assert.equal(await m.botao('op').count(), 1, 'há um dela'); assert.match(await m.aviso(), /Há 1 turno aberto de Operação, de Nome 0799\. Para concluir, peça a quem vê Operação no perfil\./, 'quem saiu do cadastro não tem como se identificar'); assert.match(await m.aviso(), /Abrir para concluir Há 1 turno aberto de Operação, de Nome 0799/, 'o botão vem logo depois do que é dela'); await m.sai(); });

    await caso('R2 Manutenção: atendimento e rotina novos ficam fora; o que está aberto segue editável', async () => {
      const m = await celular('0701', { 'mm.atend': [ATEND('a2', '0701', { sit: 'concluida', fim: DIA + 'T08:30', comPend: true, pontos: [{ id: 'p1', eq: 'EQ1', desc: 'ponto fictício', tipo: 'corretiva' }] }), ATEND('a1', '0701')] }); await m.menu(); await m.botao('man').click(); await m.dentro('man');
      await m.locator('#pendsTg').click(); await parado(m, ['#novo', '#novoFora', '[data-abp]'], NAO('atendimento nem rotina nova')); await m.evaluate(() => atenderNovo()); await m.toast(NAO('atendimento novo')); await m.evaluate(() => abrirPonto(AT[0], AT[0].pontos[0])); assert.equal(await m.locator('[data-tab="atender"]').getAttribute('aria-disabled'), 'true', 'a aba Atender também'); await m.waitForTimeout(3500); await m.locator('[data-tab="atender"]').click({ force: true }); await m.toast(NAO('atendimento novo')); assert.equal(await m.qtd('mm.atend'), 2);
      await m.evaluate(() => { ROTSEL.cat = foraCats()[0][0]; ROTSEL.ini = '09:00'; ir('rot'); }); await m.locator('#rReg').waitFor(); await parado(m, ['#rNaMaq', '[data-rm="30"]', '[data-rat]'], NAO('atendimento nem rotina nova')); assert.equal(await m.qtd('mm.rotinas'), 0);
      await m.evaluate(() => ir('at/a1')); await m.waitForFunction(() => location.hash === '#at/a1'); await m.sai();
      const n = await celular('0701', { 'mm.rotinas': [ROTINA('r1', '0701')] }); await n.menu(); await n.botao('man').click(); await n.dentro('man'); await n.evaluate(() => { ROTSEL.cat = foraCats()[0][0]; ROTSEL.ini = '09:00'; ir('rot'); }); await n.locator('#rReg').waitFor(); await parado(n, ['#rNaMaq'], NAO('atendimento novo')); await n.locator('[data-rm="30"]').click();
      await n.waitForFunction(() => JSON.parse(localStorage.getItem('mm.rotinas'))[0].linhas.length === 2); assert.equal(await n.qtd('mm.rotinas'), 1, 'a rotina aberta recebe a atividade'); await n.sai(); });

    await caso('R2 troca com o módulo aberto e recarga: o acesso é conferido de novo', async () => {
      let m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0701')], 'linha.modulo.lembrar': '1' }); await m.menu(); await m.botao('op').click(); await m.dentro('op'); await m.evaluate(() => VAC_LINHA.ir('man')); await m.waitForTimeout(300); assert.equal(await m.evaluate(() => VAC_LINHA.modulo), 'op', 'sem nada aberto na Manutenção, não vai');
      await m.reload(); await m.dentro('op'); assert.equal(await m.evaluate(() => VAC_LINHA.soConcluir()), true, 'recarregou para concluir');
      await m.evaluate(() => localStorage.setItem('linha.eu', '0703')); assert.equal(await m.evaluate(() => VAC_LINHA.soConcluir()), false, 'quem vê a Operação usa tudo');
      await m.evaluate(() => { TURNOS[0].operadorId = '0702'; salvarT(); localStorage.setItem('linha.eu', '0701'); }); await m.reload(); await m.menu(); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false, 'agora é de outra pessoa: fica no menu'); await m.sai();
      m = await celular('0703', { 'mt.turnos': [] }); await m.menu(); await m.click('[data-m="op"]'); await m.dentro('op'); await m.evaluate(() => localStorage.setItem('linha.eu', '0701')); await m.locator('#lancar').click(); await m.toast(/^Tudo concluído\. Volte ao menu\.$/); assert.equal(await m.qtd('mt.turnos'), 0, 'trocou com o módulo aberto: não começa turno'); await m.sai();
      m = await celular('0703', {}); await m.menu(); assert.equal(await m.locator('[data-con]').count(), 0); await m.click('[data-m="op"]'); await m.dentro('op'); assert.equal(await m.locator('#soMotivo').count(), 0, 'quem vê o módulo não tem aviso'); await m.locator('#lancar').click(); await m.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos') || '[]').length === 1); await m.sai(); });

    // ---------- R1
    await caso('R1 menu e Enviar dão o mesmo caminho real', async () => {
      const envio = async m => { await m.click('#dados'); await m.click('#envp'); await m.locator('#volta').waitFor(); const t = (await m.locator('#vl').innerText()).replace(/\s+/g, ' '); await m.click('#volta'); await m.menu(); return t; };
      let m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0701')], 'mm.atend': [ATEND('a1', '0701', { tipo: '' })] }); await m.menu(); const a = await m.aviso();
      assert.match(a, /^Há 1 turno aberto de Operação\. Segue guardado neste celular\. Abrir para concluir Há 1 atendimento aberto de Manutenção\. Segue guardado neste celular\. Abrir para concluir$/); assert.doesNotMatch(a, /Use Dados e envio/);
      let t = await envio(m); assert.doesNotMatch(t, /feche o turno na Operação/); assert.match(t, /1 turno\(s\) aberto\(s\) não vão: no menu, toque em Abrir para concluir\./); assert.match(t, /1 atendimento\(s\) com "Falta na Manutenção" não vão: no menu, toque em Abrir para concluir\./); await m.sai();
      m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0702')] }); await m.menu(); t = await envio(m); assert.match(t, /1 turno\(s\) aberto\(s\) de outra pessoa não vão: quem lançou se identifica em Dados e envio › Trocar\./); await m.sai();
      m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0701'), TURNO('t2', '0702', { turno: 'T2' }), TURNO('t3', '', { turno: 'T3' })], 'mm.atend': [ATEND('a1', '0701', { tipo: '' }), ATEND('a2', '0702', { tipo: '' })] }); await m.menu(); t = await envio(m);
      assert.match(t, /2 turno\(s\) aberto\(s\) não vão: no menu, toque em Abrir para concluir\. 1 turno\(s\) aberto\(s\) de outra pessoa não vão: quem lançou se identifica em Dados e envio › Trocar\./, 'a contagem separa'); assert.match(t, /1 atendimento\(s\) com "Falta na Manutenção" não vão: no menu.* 1 atendimento\(s\) com "Falta na Manutenção" de outra pessoa não vão: quem lançou/); await m.sai();
      m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0799')] }); await m.menu(); t = await envio(m); assert.match(t, /1 turno\(s\) aberto\(s\) de outra pessoa não vão: peça a quem vê Operação no perfil\./); await m.sai();
      m = await celular('0703', { 'mt.turnos': [TURNO('t1', '0701')], 'mm.atend': [ATEND('a1', '0701', { tipo: '' })] }); await m.menu(); t = await envio(m); assert.match(t, /1 turno\(s\) aberto\(s\) não vão: feche o turno na Operação\./, 'quem vê a Operação continua com o texto de sempre'); assert.doesNotMatch(t, /atendimento\(s\) com "Falta/); await m.sai(); });

    // ---------- menores da revisão das ressalvas
    await caso('M1 Lançar prefere o turno da pessoa ou sem dono; se só há de outra, explica', async () => {
      const agora = (id, dono) => TURNO(id, dono, { data: DIA, operador: dono === '0702' ? 'Átila Fictício' : 'Ana' });
      for (const dono of ['0701', '']) { const m = await celular('0701', { 'mt.turnos': [agora('dele', '0702'), agora('meu', dono)] }); await m.menu(); await m.botao('op').click(); await m.dentro('op'); await m.locator('#lancar').click(); await m.waitForFunction(() => location.hash === '#turno'); assert.equal(await m.evaluate(() => atual().id), 'meu'); await m.sai(); }
      const m = await celular('0701', { 'mt.turnos': [agora('dele', '0702'), TURNO('meu', '0701')] }); await m.menu(); await m.botao('op').click(); await m.dentro('op');
      await parado(m, ['#lancar', '#outroTurno'], /^O turno de agora está aberto em nome de Átila Fictício\. Conclua o seu, na lista de abertos\.$/); assert.match(await m.locator('[data-continua="dele"]').innerText(), /aberto · de Átila Fictício/);
      await m.evaluate(() => { turnoSel = null; ir('turno'); }); await m.locator('#escolhaTurno').waitFor(); assert.equal(await m.evaluate(() => atual()), null, 'não cai no turno da outra pessoa'); await parado(m, ['#escolhaOutro'], /em nome de Átila Fictício/); await m.sai(); });
    await caso('M2 rotina antiga sem nome de técnico: fecha sem ganhar dono', async () => {
      const m = await celular('0701', { 'mm.rotinas': [ROTINA('r1', '', { tec: '' })] }), falas = []; m.on('dialog', d => falas.push(d.message())); await m.menu(); await m.botao('man').click(); await m.dentro('man'); await m.evaluate(() => ir('rot')); await m.locator('#rFechar').click();
      await m.waitForFunction(() => JSON.parse(localStorage.getItem('mm.rotinas'))[0].fechada === true); assert.ok(falas.some(x => /Sem técnico, esta rotina não entra na plataforma\./.test(x)), falas.join('|'));
      assert.deepEqual(await m.evaluate(() => { const r = JSON.parse(localStorage.getItem('mm.rotinas'))[0]; return [r.tec, r.tecId, r.linhas.length]; }), ['', '', 1]); await m.click('#vacHome'); await m.menu(); assert.equal(await m.aviso(), ''); await m.sai(); });
    await caso('M3 tudo concluído com a tela aberta', async () => {
      let m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0701')] }); await m.menu(); await m.botao('op').click(); await m.dentro('op'); await m.evaluate(() => { TURNOS[0].fechado = true; salvarT(); render(); }); await parado(m, ['#lancar', '#outroTurno'], /^Tudo concluído\. Volte ao menu\.$/); await m.sai();
      m = await celular('0701', { 'mm.atend': [ATEND('a1', '0701')] }); await m.menu(); await m.botao('man').click(); await m.dentro('man'); await m.evaluate(() => { AT[0].sit = 'concluida'; AT[0].fim = AT[0].ini; salvar(); render(); }); await parado(m, ['#novo', '#novoFora'], /^Tudo concluído\. Volte ao menu\.$/); await m.sai(); });
    await caso('M5 sem o cadastro do módulo no aparelho: diz para receber o cadastro', async () => {
      const antes = app, M = '/*MODS*/', i = app.indexOf(M) + M.length, j = app.indexOf(M, i), x = JSON.parse(app.slice(i, j)); x.meta = { ...x.meta, exigeCadastro: true }; app = app.slice(0, i) + JSON.stringify(x).replace(/</g, '\\u003c') + app.slice(j);
      try { const m = await celular('0701', { 'mt.turnos': [TURNO('t1', '0701')] }); await m.menu(); assert.equal(await m.botao('op').count(), 0); assert.match(await m.aviso(), /Para concluir, receba o cadastro em Dados e envio › Atualizar cadastro ou dia\./);
        await m.click('#dados'); await m.click('#envp'); await m.locator('#volta').waitFor(); const t = (await m.locator('#vl').innerText()).replace(/\s+/g, ' '); assert.doesNotMatch(t, /quem lançou/); assert.match(t, /1 turno\(s\) aberto\(s\) não vão: receba o cadastro em Dados e envio › Atualizar cadastro ou dia\./); await m.sai(); } finally { app = antes; } });

    // ---------- R3
    await caso('R3 a confirmação de quem usa lista também as rotinas abertas', async () => {
      const pede = async ls => { const m = await celular('0703', ls); await m.menu(); await m.click('#dados'); await m.click('#pfTroca'); await m.click('#bkm #pfSim'); await m.locator('#pfLista [data-pf="0701"]').click(); await m.locator('#bkm #pfErro').waitFor({ state: 'attached' }); const t = (await m.locator('#bkm').innerText()).replace(/\s+/g, ' '); await m.sai(); return t; };
      assert.match(await pede({ 'mt.turnos': [TURNO('t1', '0702')], 'mm.atend': [ATEND('a1', '0703')], 'mm.rotinas': [ROTINA('r1', '0702'), ROTINA('r2', '0701'), ROTINA('r3', '0703', { fechada: true }), ROTINA('r4', '0703', { linhas: [] })] }), /Em aberto, de outra pessoa: 1 turno \(Átila Fictício\), 1 atendimento \(Lia Fictícia\) e 1 rotina \(Átila Fictício\)\./);
      assert.match(await pede({ 'mm.rotinas': [ROTINA('r1', '0702'), ROTINA('r2', '0703')] }), /Em aberto, de outra pessoa: 2 rotinas \(Átila Fictício, Lia Fictícia\)\./);
      assert.doesNotMatch(await pede({ 'mm.rotinas': [ROTINA('r2', '0701')] }), /de outra pessoa/, 'a dela não entra'); });

    if (CAP) { fs.mkdirSync(CAP, { recursive: true }); for (const tema of ['light', 'dark']) for (const [n, ls] of [['proprio', { 'mt.turnos': [TURNO('t1', '0701')] }], ['outra-pessoa', { 'mt.turnos': [TURNO('t1', '0702')] }], ['os-dois', { 'mt.turnos': [TURNO('t1', '0701')], 'mm.atend': [ATEND('a1', '0703', { eq: '' })], 'mm.rotinas': [ROTINA('r1', '0701')] }]]) {
      const m = await celular('0701', ls, { tema, w: 360, h: 640 }); await m.menu(); await m.waitForTimeout(300); await m.screenshot({ path: path.join(CAP, `aviso-${n}-${tema}.png`) });
      if (n === 'os-dois') { await m.evaluate(() => localStorage.setItem('mm.rotinas', '[]')); await m.evaluate(() => { const L = JSON.parse(localStorage.getItem('mm.atend')); L[0].tecId = '0701'; localStorage.setItem('mm.atend', JSON.stringify(L)); }); await m.reload(); await m.menu(); await m.botao('man').click(); await m.dentro('man'); await m.waitForTimeout(200); await m.screenshot({ path: path.join(CAP, `dentro-man-${tema}.png`) }); await m.evaluate(() => ir('rot')); await m.locator('#rReg').waitFor(); await m.screenshot({ path: path.join(CAP, `dentro-rotina-${tema}.png`), fullPage: true }); }
      if (n === 'proprio') { await m.click('#dados'); await m.click('#envp'); await m.waitForTimeout(300); await m.screenshot({ path: path.join(CAP, `enviar-${tema}.png`) }); await m.reload(); await m.menu(); await m.botao('op').click(); await m.dentro('op'); await m.waitForTimeout(200); await m.screenshot({ path: path.join(CAP, `dentro-op-${tema}.png`) }); await m.evaluate(() => { TURNOS[0].fechado = true; salvarT(); render(); }); await m.screenshot({ path: path.join(CAP, `dentro-op-concluido-${tema}.png`) }); } await m.sai(); } }
    assert.deepEqual(erros, [], 'erro de JavaScript'); assert.deepEqual(externos, [], 'pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
  if (falhas.length) { console.error(falhas.length + ' falha(s):\n' + falhas.join('\n')); process.exit(1); } else console.log('ok celular-perfis-concluir');
})().catch(e => { console.error(e); process.exit(1); });
