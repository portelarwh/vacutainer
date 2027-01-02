// Administração › Apps de celular › Avisos do celular (24/12/2026; desenho em docs/superpowers/specs/2026-12-23-checklist-por-turno-avisos-design.md). Dados fictícios. CAPTURAS=<pasta> grava as telas. Prova:
//  1. os 7 eventos com os padrões, quem recebe em texto e em número, o que já vale e o que depende do receptor 8; Consulta só vê;
//  2. o pacote de quem nunca configurou passa pelo avisoConfig do receptor 8 e é gravado igual: turno não produtivo entra, pessoa desativada não, sem nome nem e-mail;
//  3. mudar quem recebe e os minutos: contagem na hora, aviso de ninguém, valor inválido não grava, o que foi mexido fica se a tela redesenhar, grava com auditoria e preserva os irmãos;
//  4. cadastro com dado torto não faz o receptor recusar a configuração; 5. 390 px: sem rolagem lateral e toque de 44 px;
//  6. Linha.html gerado: os minutos escolhidos valem no app, e o que o celular guarda monta a configuração que o receptor aceita.
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const abrir = require('./pasta-ficticia.cjs'), { receptor } = require('../receptor-sim.cjs'), CAP = process.env.CAPTURAS || '', ok = m => console.log('ok ' + m);
const novoDrive = () => receptor({ TOKEN: 'grava', PASTA_ID: 'ficticia' }, { agora: Date.parse('2026-11-17T12:00:00Z') });
/* publica como o celular ADM: só os campos do contrato */
const publica = (R, a, m) => R.post({ token: 'grava', acao: 'avisoConfig', aparelho: 'a'.repeat(32), porId: '8801', enviadoEm: '2026-11-17T12:00:00Z', av: { config: { rev: m.cadRev, geradoEm: m.geradoEm, fuso: a.fuso, jornadas: a.jornadas, ev: a.ev } } });
const aceita = (a, m) => { const R = novoDrive(), r = publica(R, a, m); assert.ok(r.ok && !r.erro, JSON.stringify(r)); const g = R.json('Checklist/avisos.json'); assert.equal(g.fuso, a.fuso); assert.deepEqual(g.jornadas, a.jornadas, 'jornadas gravadas iguais'); assert.deepEqual(g.ev, a.ev, 'eventos gravados iguais'); return g; };
(async () => {
  const R = {};
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    p.on('dialog', d => d.accept().catch(() => {}));
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await p.waitForTimeout(1500);
    const T = await f.evaluate(async () => {
      window.__ler = async () => JSON.parse(await (await (await parent.fixtureDir.getFileHandle('vacutainer-cadastros.json')).getFile()).text());
      const g = [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto], as = o => Object.fromEntries(ADM_ASSUNTOS.map(a => [a.id, o[a.id] || 'ver'])); Cad.podeEditar = Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar';
      const pf = (codigo, nome, assuntos) => ({ acao: 'criação', tipo: 'perfis', codigo, item: { codigo, nome, paginaInicial: 'Portal', semSenha: true, permissoes: permDe(['ver', 'lancar', 'configurar']), assuntos, ativo: true }, motivo: 'teste' });
      const ts = Cad.D.turnos.filter(t => t.ativo !== false && t.vigencias.some(v => v.ativo !== false && !v.naoProdutivo && v.fim > v.inicio)).map(t => t.codigo);
      const us = (codigo, nome, perfil, x) => ({ acao: 'criação', tipo: 'usuarios', codigo, item: { codigo, nome, perfil, paginaInicial: '(do perfil)', ativo: true, email: 'pessoa' + codigo + '@exemplo.invalid', ...x }, motivo: 'teste' });
      const nProd = { ...clone(Cad.D.turnos.find(t => t.codigo === ts[0])), codigo: 'TADM', nome: 'Administrativo' }; nProd.vigencias = [{ ...nProd.vigencias.find(v => v.ativo !== false), inicio: '08:00', fim: '17:00', naoProdutivo: true, dias: [1, 2, 3, 4, 5] }];
      const L = Cad.D.usuarios.filter(u => u.ativo !== false && /^(LIDER|SUP)$/.test(u.perfil)).map(u => ({ acao: 'edição', tipo: 'usuarios', codigo: u.codigo, mudancas: { ativo: { antes: u.ativo ?? null, depois: false } }, motivo: 'teste' }));
      await Cad.confirmar(Cad.ops([...L, ...[['LIDER', 'Liderança'], ['SUP', 'Supervisor']].filter(([c]) => !Cad.D.perfis.some(x => x.codigo === c)).map(([c, n]) => pf(c, n, as({}))), pf('ZSIS', 'Edita Sistema', as({ sistema: 'editar' })), pf('ZVE', 'Só vê', as({ pessoas: 'editar' })), { acao: 'criação', tipo: 'turnos', codigo: 'TADM', item: nProd, motivo: 'teste' },
        us('8801', 'Editora Fictícia', 'ZSIS'), us('8802', 'Consulta Fictícia', 'ZVE'), us('8803', 'Técnico Fictício', 'ZVE', { turno: ts[0], area: 'Manutenção' }), us('8804', 'Técnico Administrativo', 'ZVE', { turno: 'TADM', area: 'Manutenção' }), us('8805', 'Técnico Sem Turno', 'ZVE', { area: 'Manutenção' }),
        us('8811', 'Lia Líder', 'LIDER', { turno: ts[0] }), us('8812', 'Leo Líder', 'LIDER', { turno: ts[1] }), us('8813', 'Sara Supervisora', 'SUP'), us('8814', 'Líder Desativado', 'LIDER', { turno: ts[0], ativo: false }),
        { acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { celular: { antes: Cad.D.parametros.celular ?? null, depois: { mensagemWhats: 'Mensagem fictícia', alertas: { horaPct: 140 }, futuro: { a: 1 } } } }, motivo: 'teste' }]), 'criados');
      [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto] = g;
      /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
      window.__quem = id => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); Cad.ui.sec = 'apps'; App.show('cad'); };
      return ts;
    });
    const arq = () => f.evaluate(() => __ler()), espera = async ok => { let D; for (let i = 0; i < 75; i++) { D = await arq(); if (ok(D)) return D; await p.waitForTimeout(200); } assert.fail('a gravação não chegou ao arquivo'); };
    await espera(D => D.usuarios.some(u => u.codigo === '8814')); await f.waitForFunction(() => !Cad.gravando && Cad.D.parametros.celular?.futuro);
    const ev = k => f.locator(`[data-ev="${k}"]`), txt = k => ev(k).locator('.av-q').innerText(), abre = k => f.click(`[data-avab="${k}"]`), cxG = (g, v) => f.locator(`[data-avg="${g}"][value="${v}"]`), msg = () => f.locator('#mmAvOkMsg').innerText(), pac = () => f.evaluate(() => MT_APP.pacoteCad(Cad.D));

    // 1
    await f.evaluate(() => __quem('8802')); await ev('versao').waitFor(); assert.equal(await f.locator('[data-ev]').count(), 8); assert.equal(await f.locator('#avCel input:enabled').count(), 0, 'Consulta não edita'); assert.equal(await f.locator('#mmAvOk').count(), 0);
    await abre('chkConcluido'); assert.equal(await f.locator('#avCel input:enabled, #avCel select, [data-avx]').count(), 0); await abre('chkConcluido');
    await f.evaluate(() => __quem('8801')); await f.locator('#mmAvOk').waitFor();
    assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('[data-avon]')].map(x => [x.dataset.avon, x.checked])), [['man', true], ['chkEnviado', true], ['chkConcluido', true], ['chkPrazo', true], ['turnoFechado', true], ['aberto12h', false], ['versao', false], ['desafioNok', false]]);
    assert.match(await txt('man'), /já vale no app[\s\S]*O próprio técnico \(2 pessoas com turno\) · 30 min antes do fim do turno e 1 h depois/i); assert.match(await txt('chkEnviado'), /precisa do receptor 8[\s\S]*Quem foi escolhido no checklist/i);
    const LS = await f.evaluate(() => ['LIDER', 'SUP'].map(c => Cad.D.perfis.find(x => x.codigo === c).nome)); assert.ok((await txt('chkConcluido')).includes(`${LS[0]} e ${LS[1]} (3 pessoas)`), await txt('chkConcluido')); assert.ok((await txt('chkPrazo')).includes(`Quem está no checklist, mais ${LS[0]} e ${LS[1]} (3 pessoas)`));
    for (const k of ['chkEnviado', 'turnoFechado', 'aberto12h', 'versao']) assert.match(await txt(k), /precisa do receptor 8 e de ativar avisos no celular/i, k); assert.ok(!/ainda não avisa/i.test(await f.locator('#avCel').innerText())); assert.equal(await f.locator('#avCel .note.w').count(), 0, 'evento desligado sem ninguém não reclama');
    await abre('man'); assert.match(await ev('man').innerText(), /Turno terminando: 2 para fechar, 1 com dado faltando, rotina aberta\./); assert.match(await f.locator('#mmAvANota').innerText(), /a partir de 20 min antes/); assert.match(await ev('man').innerText(), /1 pessoa da Manutenção sem turno/);
    await f.click('#mmAvOk'); assert.match(await msg(), /^Nada mudou\.$/); assert.ok(!('avisos' in (await arq()).parametros.celular)); ok('1 oito eventos, padrões, quem recebe, o que já vale; Consulta só vê');

    // 2
    const P0 = await pac(), g0 = aceita(P0.avisos, P0.meta); assert.deepEqual(Object.keys(P0.avisos).sort(), ['ev', 'fuso', 'jornadas', 'v']); assert.equal(P0.avisos.fuso, 'UTC');
    assert.deepEqual(P0.avisos.ev, { man: { on: true, antes: true, depois: true, antesMin: 30, depoisMin: 60 }, chkEnviado: { on: true }, chkConcluido: { on: true, para: ['8812', '8811', '8813'] }, chkPrazo: { on: true, para: ['8812', '8811', '8813'] }, turnoFechado: { on: true, para: ['8812', '8811', '8813'] }, aberto12h: { on: false, para: ['8812', '8811'] }, versao: { on: false, para: [] } });
    assert.deepEqual(g0.jornadas.filter(j => j.c === 'TADM').map(j => [j.i, j.f, j.dias]), [['08:00', '17:00', [1, 2, 3, 4, 5]]], 'turno não produtivo vai'); assert.ok(P0.op && !P0.op.jornadas.some(j => j.c === 'TADM'), 'a Operação continua sem ele');
    assert.ok(!/exemplo\.invalid|Fictíci|Líder/.test(JSON.stringify(P0.avisos)), 'sem nome nem e-mail');
    { const n = await f.evaluate(async () => { const c = MT_APP.pacoteCad(Cad.D), a = (await MT_APP.partes(c)); delete c.avisos; const b = await MT_APP.partes(c); return [b.length, a.length, b.join('').length, a.join('').length]; }); console.log(`medido: ${n[0]} QR sem os avisos, ${n[1]} com; ${n[2]} e ${n[3]} letras`); assert.ok(n[1] - n[0] <= 1); }
    ok('2 o pacote padrão passa pelo avisoConfig do receptor 8 e é gravado igual');

    // 3
    assert.match(await ev('chkConcluido').innerText(), /desliga também o pedido de conferência/); assert.match(await f.locator('#avCel + p').innerText(), /^Mudou perfil, turno ou pessoa\? Envie o cadastro de novo aos celulares\.$/);
    await abre('chkConcluido'); await cxG('turnos', T[0]).check(); assert.match(await txt('chkConcluido'), /só [^(]*\(1 pessoa\)/); assert.match(await ev('chkConcluido').innerText(), /Recebem: Lia Líder\./);
    await cxG('perfis', 'LIDER').uncheck(); await cxG('perfis', 'SUP').uncheck(); assert.match(await txt('chkConcluido'), /2 pessoas/, 'só o turno marcado: todos dele'); await cxG('turnos', T[0]).uncheck();
    assert.match(await ev('chkConcluido').locator('.note.w').innerText(), /Ninguém vai receber/); if (CAP) { fs.mkdirSync(CAP, { recursive: true }); await ev('man').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(CAP, 'painel-1440-ninguem.png') }); }
    await f.locator('[data-avon=chkConcluido]').uncheck(); assert.equal(await f.locator('#avCel .note.w').count(), 0, 'desligado não reclama'); await f.locator('[data-avon=chkConcluido]').check();
    await cxG('perfis', 'SUP').check(); await f.selectOption('#avPes', '8803'); await f.click('[data-avadd]'); assert.match(await txt('chkConcluido'), /mais Técnico Fictício \(2 pessoas\)/); assert.equal(await f.locator('#avMexeu').count(), 1);
    await abre('man'); await f.fill('#mmAvAMin', '4'); await f.click('#mmAvOk'); assert.match(await msg(), /inteiro de 5 a 120/); await f.fill('#mmAvAMin', '20,5'); await f.click('#mmAvOk'); assert.match(await msg(), /inteiro de 5 a 120/); assert.ok(!('avisos' in (await arq()).parametros.celular), 'valor inválido não grava nada');
    await f.fill('#mmAvAMin', '45'); await f.evaluate(() => App.render()); assert.equal(await f.inputValue('#mmAvAMin'), '45', 'redesenhar a página não perde o que foi mexido'); assert.match(await txt('chkConcluido'), /2 pessoas/);
    const rev = (await arq()).rev; await f.click('#mmAvOk'); let D = await espera(D => D.parametros.celular.avisos); await f.waitForFunction(r => !Cad.gravando && Cad.D.rev === r, D.rev); await f.waitForFunction(() => /salvos/.test(document.querySelector('#mmAvOkMsg').innerText)); assert.equal(D.rev, rev + 1, 'uma gravação só');
    assert.deepEqual(D.parametros.celular, { mensagemWhats: 'Mensagem fictícia', alertas: { horaPct: 140 }, futuro: { a: 1 }, avisos: { man: { antesMin: 45 }, chkConcluido: { para: { perfis: ['SUP'], turnos: [], pessoas: ['8803'] } } } }, 'grava só o que mudou e preserva os irmãos');
    assert.ok(D.auditoria.some(a => a.tipo === 'parametros' && a.campo === 'celular' && a.depois.avisos && /8801|Editora Fictícia/.test(JSON.stringify(a))), 'auditoria com quem mudou'); assert.equal(await f.locator('#avMexeu').count(), 0);
    R.c = await pac(); aceita(R.c.avisos, R.c.meta); assert.equal(R.c.avisos.ev.man.antesMin, 45); assert.deepEqual(R.c.avisos.ev.chkConcluido, { on: true, para: ['8813', '8803'] });
    // CHK-PEDIDOS: desligado de fábrica; ligar grava só a chave e vai no pacote dos avisos
    const pedido = async on => { await f.setChecked('#pedeCelOn', on); await f.click('#pedeCelOk'); D = await espera(D => (D.parametros.celular.pedidos === true) === on); await f.waitForFunction(r => !Cad.gravando && Cad.D.rev === r, D.rev); return (await pac()).avisos; };
    assert.equal(await f.isChecked('#pedeCelOn'), false); await f.click('#pedeCelOk'); assert.match(await f.innerText('#pedeCelOkMsg'), /^Nada mudou\.$/); const celAntes = (await arq()).parametros.celular, semPed = (await pac()).avisos; assert.equal('pedidos' in semPed, false); { const a = await pedido(true); assert.deepEqual(a, { ...semPed, pedidos: true }); aceita(a, R.c.meta); assert.deepEqual(D.parametros.celular, { ...celAntes, pedidos: true }); assert.deepEqual(await pedido(false), semPed); assert.deepEqual(D.parametros.celular, celAntes, 'desligar tira a chave'); await pedido(true); } ok('3b pedido no NOK: desligado de fábrica, liga e desliga sem deixar rastro');
    { const [d] = await Promise.all([p.waitForEvent('download'), f.click('#linhaGerar')]); R.html = fs.readFileSync(await d.path(), 'utf8'); }
    await f.fill('#mmAvAMin', ''); await f.click('#mmAvOk'); D = await espera(D => !('antesMin' in D.parametros.celular.avisos.man)); await f.waitForFunction(r => !Cad.gravando && Cad.D.rev === r, D.rev); assert.equal((await pac()).avisos.ev.man.antesMin, 30, 'vazio volta a 30');
    ok('3 quem recebe e minutos: contagem, ninguém, inválido, rascunho, gravação e auditoria');

    // 4
    const torto = await f.evaluate(() => { const D = clone(Cad.D); D.usuarios.push({ codigo: 'x@y', nome: 'ID com arroba', perfil: 'SUP', ativo: true }, { codigo: 7001, nome: 'ID número', perfil: 'SUP' }); D.turnos.push({ codigo: 'SEMHORA', nome: 'Sem hora', vigencias: [{ de: '2026-01-01', inicio: '', fim: '' }, { de: 'ontem', inicio: '08:00', fim: '17:00' }] });
      D.parametros.celular.avisos = { man: { on: 'sim', antesMin: 3, depoisMin: 'x' }, chkConcluido: { on: null, para: { perfis: ['SUP'], pessoas: ['8814', 'nao-existe'] } }, futuro: { on: true } }; const P = MT_APP.pacoteCad(D); return { a: P.avisos, m: P.meta }; });
    aceita(torto.a, torto.m); assert.deepEqual(torto.a.ev.man, { on: true, antes: true, depois: true, antesMin: 30, depoisMin: 60 }); assert.deepEqual(torto.a.ev.chkConcluido, { on: true, para: ['7001', '8813'] }); ok('4 dado torto no cadastro não derruba a configuração');

    // 4b: perfil sem o módulo do evento no celular fica fora da lista, com o motivo na tela
    const sem = await f.evaluate(() => { const D = clone(Cad.D), sup = D.perfis.find(x => x.codigo === 'SUP'), ev = () => MT_APP.pacoteCad(D).avisos.ev, L = e => ['chkConcluido', 'chkPrazo', 'turnoFechado'].map(k => e[k].para.includes('8813')), r = []; for (const celular of [undefined, { chk: false }, { ges: false }]) { sup.celular = celular; r.push(L(ev())); }
      sup.celular = { chk: false }; const v = AvCel.valor(D, 'chkPrazo'), q = AvCel.quem(D, 'chkPrazo', v); D.parametros.celular.avisos = { aberto12h: { on: true, para: { perfis: ['SUP'] } }, versao: { on: true, para: { perfis: ['SUP'] } } }; sup.celular = { ges: false, man: false }; return { r, obs: q.obs, nomes: q.nomes, e: ['aberto12h', 'versao'].map(k => ev()[k].para) }; });
    assert.deepEqual(sem.r, [[true, true, true], [false, false, true], [true, true, false]]); assert.match(sem.obs, /^1 pessoa escolhida não recebe: o perfil não mostra Checklist e formulários no celular\.$/); assert.ok(!sem.nomes.includes('Sara Supervisora')); assert.deepEqual(sem.e, [[], ['8813']]); ok('4b perfil sem o módulo não entra na lista do evento');

    // 4c: a leitura da pasta falha, ou a pessoa perde a permissão durante ela: nada grava, a tela diz e o botão volta
    { const D0 = (await arq()).parametros.celular, liga = f.locator('[data-avon=versao]'), umaVez = x => f.evaluate(x => { const L = Cad.ler; Cad.ler = async function () { Cad.ler = L; if (x === 'erro') throw new Error('falha simulada'); const r = await L.call(Cad); window.__as = Cad.D.perfis.find(p => p.codigo === 'ZSIS').assuntos; Cad.D.perfis.find(p => p.codigo === 'ZSIS').assuntos = { ...__as, sistema: 'ver' }; return r; }; }, x);
      await liga.check(); await umaVez('erro'); await f.click('#mmAvOk'); await f.waitForFunction(() => /Nada foi gravado/.test(document.querySelector('#mmAvOkMsg').innerText), null, { timeout: 8000 }); assert.match(await msg(), /não consegui ler o cadastro/i); assert.ok(await f.locator('#mmAvOk').isEnabled()); assert.equal(await f.locator('#mmAvOk').innerText(), 'Salvar avisos do celular'); assert.equal(await f.locator('#avMexeu').count(), 1, 'a mudança continua no rascunho');
      await umaVez('perde'); await f.click('#mmAvOk'); await f.waitForFunction(() => /não foram salvos/.test(document.querySelector('#mmAvOkMsg').innerText), null, { timeout: 8000 }); assert.match(await msg(), /Seu perfil só consulta este assunto/); assert.equal(await f.locator('#mmAvOk').count(), 0);
      await f.evaluate(() => { Cad.D.perfis.find(p => p.codigo === 'ZSIS').assuntos = __as; AvCel.pinta(); }); await f.click('[data-avdesc]'); assert.deepEqual((await arq()).parametros.celular, D0); ok('4c leitura que falha e permissão perdida: nada grava e a tela diz'); }

    // 4d DESAFIO-AVISO: sem lista não liga e diz o que falta; desligado não vai no pacote
    { const D0 = (await arq()).parametros.celular, P0 = (await pac()).avisos; assert.equal('desafioNok' in P0.ev, false); assert.match(await txt('desafioNok'), /precisa do receptor 9[\s\S]*Ninguém escolhido/i); await f.check('[data-avon=desafioNok]'); await f.click('#mmAvOk'); assert.match(await msg(), /falta escolher quem recebe.*Nada foi gravado/); await p.waitForTimeout(600); assert.deepEqual((await arq()).parametros.celular, D0); assert.equal(await f.locator('#avDet-desafioNok').count(), 1, 'abre onde se escolhe');
      if (CAP) await f.locator('#avCel').screenshot({ path: path.join(CAP, 'painel-desafio.png') }); await cxG('perfis', 'SUP').check(); await f.click('#mmAvOk'); D = await espera(D => D.parametros.celular.avisos.desafioNok?.on); await f.waitForFunction(r => !Cad.gravando && Cad.D.rev === r, D.rev); let P = await pac(); assert.deepEqual(P.avisos.ev.desafioNok, { on: true, para: ['8813'] }); assert.deepEqual(aceita(P.avisos, P.meta).ev.desafioNok, { on: true, para: ['8813'] });
      await cxG('perfis', 'SUP').uncheck(); await f.click('#mmAvOk'); assert.match(await msg(), /falta escolher quem recebe/, 'tirar todo mundo também não grava'); assert.equal((await arq()).parametros.celular.avisos.desafioNok.para.perfis[0], 'SUP'); await f.click('[data-avdesc]');
      assert.equal(await f.evaluate(() => { const D = clone(Cad.D); D.usuarios.find(u => u.codigo === '8813').ativo = false; return 'desafioNok' in MT_APP.pacoteCad(D).avisos.ev; }), false, 'quem recebia saiu do cadastro: não vai'); await f.uncheck('[data-avon=desafioNok]'); await f.click('#mmAvOk'); D = await espera(D => D.parametros.celular.avisos.desafioNok.on === false); await f.waitForFunction(r => !Cad.gravando && Cad.D.rev === r, D.rev); assert.equal('desafioNok' in (await pac()).avisos.ev, false); await abre('desafioNok'); ok('4d desafio reprovado: sem lista não liga; desligado, pacote de sempre'); }

    // 5
    await abre('chkPrazo'); const foto = async (w, h) => { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700); if (CAP) { await f.evaluate(() => document.querySelectorAll('#toast,.toast,.toasts').forEach(x => { x.style.display = 'none'; })); await ev('man').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(CAP, `painel-${w}.png`) }); await f.locator('#avCel').screenshot({ path: path.join(CAP, `painel-${w}-inteiro.png`) }); } };
    await foto(1440, 900); await foto(390, 844); const m = async () => f.evaluate(() => { const c = document.querySelector('#avCel'), W = innerWidth; return { larg: document.documentElement.scrollWidth - W, fora: [...c.querySelectorAll('*')].filter(e => e.getBoundingClientRect().right > W + 1).map(e => e.tagName + e.className), baixos: [...c.querySelectorAll('button,select,label,input[type=text]')].filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.outerHTML.slice(0, 90)) }; });
    assert.deepEqual(await m(), { larg: 0, fora: [], baixos: [] }); await abre('man'); assert.deepEqual(await m(), { larg: 0, fora: [], baixos: [] }); if (CAP) await f.locator('#avCel').screenshot({ path: path.join(CAP, 'painel-390-atendimentos.png') });
    await abre('versao'); assert.ok(!/ainda não sai/.test(await ev('versao').innerText())); assert.equal(await ev('versao').locator('.av-msg').count(), 1, 'prévia também nos dois últimos');
    assert.deepEqual(erros, []); ok('5 390 px sem rolagem lateral, toque de 44 px');
  });

  // 6
  const eu = R.c.gente.find(x => x.id === '8803'), j = R.c.avisos.jornadas.find(j => j.c === eu.t && j.f > j.i && (!j.de || j.de <= '2026-11-16') && (!j.ate || j.ate >= '2026-11-16') && (!j.dias.length || j.dias.includes(1))), FIM = Date.parse('2026-11-16T' + j.f + ':00-03:00');
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url === '/' ? R.html : ''); }); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch(require('./chromium.cjs')());
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = []; await ctx.clock.install({ time: new Date(FIM - 50 * 6e4) });
    const at = { id: 'a1', tec: eu.n, tecId: '8803', eq: R.c.man.maqs[0].c, sit: 'concluida', ini: '2026-11-16T' + j.i, fim: '', fotos: [], pontos: [], pecasT: [], criadoEm: new Date(FIM - 36e5).toISOString() };
    await ctx.addInitScript(s => { for (const k in s) if (localStorage.getItem(k) === null) localStorage.setItem(k, s[k]); }, { 'linha.instalado': '1', 'linha.eu': '8803', 'mm.atend': JSON.stringify([at]) });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.locator('.mods2').waitFor();
    const ate = async min => { await p.clock.runFor(FIM + min * 6e4 - await p.evaluate(() => Date.now())); await p.waitForTimeout(150); }, FX = p.locator('#avFaixa');
    await ate(-47); assert.equal(await FX.count(), 0); await ate(-43); await FX.waitFor(); assert.match(await FX.innerText(), /Turno terminando: 1 para fechar/, '45 min escolhidos valem no app');
    const a = await p.evaluate(() => JSON.parse(localStorage.getItem('linha.avisos'))); assert.deepEqual([a.fuso, a.ev, a.jornadas], [R.c.avisos.fuso, R.c.avisos.ev, R.c.avisos.jornadas]); assert.equal(a.pedidos, true, 'a chave do pedido chega ao celular'); aceita(a, a); assert.deepEqual(erros, []); ok('6 os minutos valem no app; o que o celular guarda é aceito pelo receptor');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
