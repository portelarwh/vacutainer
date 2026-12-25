// Avisos do Linha · desligar o de 1 h depois na Administração (AVISO-MAN, 23/12/2026). Dados fictícios. CAPTURAS=<pasta> grava a tela. O que este teste prova, de ponta a ponta:
//  1. Apps de celular › Avisos do celular › Atendimentos do turno › "Depois do fim do turno": ligado por padrão; sem o campo, o pacote leva ligado; Consulta não edita; sem mudança, "Nada mudou.";
//  2. salvar grava no arquivo parametros.celular.avisos.man.depois, com auditoria, e preserva os irmãos (mensagem do WhatsApp, limites e o resto de avisos);
//  3. Linha.html gerado: desligado, a faixa de 30 min antes continua e a de 1 h depois não sai; ligado de novo e recebido por arquivo, ela volta; restaurar cópia do cadastro anterior à escolha também religa o celular;
//  4. pacote por QR (comum e privado) leva a escolha sem somar QR; pacote mais antigo não troca; pacote sem avisos mantém; a transmissão entre celulares leva; a página pública não leva.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync } = require('child_process'), { inflateRawSync } = require('zlib');
const { chromium } = require('playwright'), abrir = require('./pasta-ficticia.cjs'), CAP = process.env.CAPTURAS || '', ok = m => console.log('ok ' + m);
const juntar = P => JSON.parse(inflateRawSync(Buffer.from(P.map(p => p.replace(/^MT1:[^:]+:\d+\/\d+:/, '')).join('').slice(1), 'base64')).toString('utf8'));
(async () => {
  const R = {};
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    p.on('dialog', d => d.accept().catch(() => {}));
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await p.waitForTimeout(1500);
    await f.evaluate(async () => {
      window.__ler = async () => __lerArquivo(parent.fixtureDir, 'vacutainer-cadastros.json');
      const g = [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto], as = o => Object.fromEntries(ADM_ASSUNTOS.map(a => [a.id, o[a.id] || 'ver'])); Cad.podeEditar = Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar';
      const pf = (codigo, assuntos) => ({ acao: 'criação', tipo: 'perfis', codigo, item: { codigo, nome: 'Perfil ' + codigo, paginaInicial: 'Portal', semSenha: true, permissoes: permDe(['ver', 'lancar', 'configurar']), assuntos, ativo: true }, motivo: 'teste' });
      const turno = Cad.D.turnos.find(t => t.ativo !== false && t.vigencias.some(v => v.ativo !== false && !v.naoProdutivo && v.fim > v.inicio)).codigo;
      const us = (codigo, perfil, x) => ({ acao: 'criação', tipo: 'usuarios', codigo, item: { codigo, nome: 'Pessoa ' + codigo + ' (fictícia)', perfil, paginaInicial: '(do perfil)', ativo: true, ...x }, motivo: 'teste' });
      await Cad.confirmar(Cad.ops([pf('ZSIS', as({ sistema: 'editar' })), pf('ZVE', as({ pessoas: 'editar' })), us('8801', 'ZSIS'), us('8802', 'ZVE'), us('8803', 'ZVE', { turno, area: 'Manutenção' }),
        { acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { celular: { antes: Cad.D.parametros.celular ?? null, depois: { mensagemWhats: 'Mensagem fictícia', alertas: { horaPct: 140 }, futuro: { a: 1 } } } }, motivo: 'teste' }]), 'criados');
      [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto] = g;
      window.__quem = id => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; /* o quadro continua: a casca não refaz por troca de pessoa (teste troca-pessoa) */ localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); Cad.ui.sec = 'apps'; App.show('cad'); };
    });
    const arq = () => f.evaluate(() => __ler()), espera = async ok => { let D; for (let i = 0; i < 75; i++) { D = await arq(); if (ok(D)) return D; await p.waitForTimeout(200); } assert.fail('a gravação não chegou ao arquivo'); };
    await espera(D => D.usuarios.some(u => u.codigo === '8803')); await f.waitForFunction(() => !Cad.gravando && Cad.D.parametros.celular?.futuro);
    const pacote = () => f.evaluate(async () => { const c = MT_APP.pacoteCad(Cad.D), partes = await MT_APP.partes(c); return { c, partes }; }), gerar = async () => { const [d] = await Promise.all([p.waitForEvent('download'), f.click('#linhaGerar')]); return fs.readFileSync(await d.path(), 'utf8'); };
    const MAN = depois => ({ on: true, antes: true, depois, antesMin: 30, depoisMin: 60 }), abre = async () => { const b = f.locator('[data-avab=man]'); await b.waitFor(); if (await b.getAttribute('aria-expanded') !== 'true') await b.click(); }, cx = f.locator('#mmAvD'), msg = () => f.locator('#mmAvOkMsg').innerText();

    // 1
    await f.evaluate(() => __quem('8802')); await abre(); await cx.waitFor(); assert.ok(await cx.isChecked() && await cx.isDisabled(), 'Consulta: vê ligado e não edita'); assert.equal(await f.locator('#mmAvOk').count(), 0);
    await f.evaluate(() => __quem('8801')); await f.locator('#mmAvOk').waitFor(); await abre(); assert.ok(await cx.isChecked() && await cx.isEnabled(), 'ligado por padrão');
    const P0 = await pacote(); assert.deepEqual(P0.c.avisos.ev.man, MAN(true), 'nunca configurado: vai ligado'); await f.click('#mmAvOk'); assert.match(await msg(), /^Nada mudou\.$/); assert.ok(!('avisos' in (await arq()).parametros.celular));
    if (CAP) { fs.mkdirSync(CAP, { recursive: true }); await cx.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(CAP, 'adm-aviso-1h.png') }); }
    ok('1 ligado por padrão; Consulta só vê; sem mudança não grava; o pacote leva ligado');

    // 2
    await cx.uncheck(); await f.click('#mmAvOk'); let D = await espera(D => D.parametros.celular.avisos); assert.deepEqual(D.parametros.celular, { mensagemWhats: 'Mensagem fictícia', alertas: { horaPct: 140 }, futuro: { a: 1 }, avisos: { man: { depois: false } } });
    const au = D.auditoria.filter(a => a.tipo === 'parametros' && a.campo === 'celular').pop(); assert.equal(au.depois.avisos.man.depois, false); assert.ok(/8801/.test(JSON.stringify(au)), 'auditoria com quem mudou');
    await f.waitForFunction(() => !document.querySelector('#mmAvD').checked && /salvos/.test(document.querySelector('#mmAvOkMsg').innerText)); await f.waitForFunction(r => !Cad.gravando && Cad.D.rev === r && Cad.D.parametros.celular.avisos.man.depois === false, D.rev); assert.match(await msg(), /salvos/);
    R.off = await pacote(); assert.deepEqual(R.off.c.avisos.ev.man, MAN(false)); assert.deepEqual(juntar(R.off.partes), R.off.c, 'os QR juntos dão o mesmo pacote');
    const S0 = await f.evaluate(c => { delete c.avisos; return MT_APP.partes(c); }, { ...R.off.c });
    console.log(`medido: ${S0.length} QR sem o campo, ${R.off.partes.length} com ele; ${S0.join('').length} e ${R.off.partes.join('').length} letras`); assert.ok(R.off.partes.length - S0.length <= 1 && R.off.partes.join('').length - S0.join('').length < 300);
    R.priv = await f.evaluate(async () => { const api = new Function(vacCodigo.celular('linha').split('/* LINHA_DRIVE_PRIVADO */')[1] + ';return drivePrivado()')(); return (await api.proteger(MT_APP.pacoteCad(Cad.D), { url: 'https://script.google.com/macros/s/TESTE/exec', token: 'ficticio' })).pacote.avisos; }); assert.deepEqual(R.priv, R.off.c.avisos, 'QR privado (Drive) também leva');
    R.html = await gerar();
    await cx.check(); await f.click('#mmAvOk'); D = await espera(D => D.parametros.celular.avisos.man.depois === true); assert.equal(D.parametros.celular.mensagemWhats, 'Mensagem fictícia');
    await f.waitForFunction(r => !Cad.gravando && Cad.D.rev === r && Cad.D.parametros.celular.avisos.man.depois === true, D.rev); R.on = await pacote(); assert.deepEqual(R.on.c.avisos.ev.man, MAN(true));
    /* Backups do cadastro › Restaurar: a cópia de antes da escolha não tem o campo, e a rev é nova */
    await f.evaluate(() => { window.prompt = () => 'teste'; Cad.ui.sec = 'backups'; App.show('cad'); }); await f.locator('tr', { hasText: '_rev' + (R.off.c.meta.cadRev - 1) + '.json' }).locator('[data-br]').click();
    D = await espera(D => !D.parametros.celular.avisos); assert.ok(D.auditoria.some(a => a.acao === 'restauração')); await f.waitForFunction(r => !Cad.gravando && Cad.D.rev === r, D.rev); await f.evaluate(() => __quem('8801')); await f.locator('#mmAvOk').waitFor(); await abre(); assert.ok(await cx.isChecked(), 'cópia restaurada: a tela mostra ligado'); R.volta = await pacote(); R.htmlVolta = await gerar();
    /* o que uma versão futura gravar ao lado (parte B) fica como está */
    await f.evaluate(() => { window.__c = [Cad.confirmar, Cad.op]; Cad.op = o => { window.__op = o; }; Cad.confirmar = () => {}; Cad.D.parametros.celular.avisos = { chkPrazo: { on: false }, man: { depois: true, antesMin: 20 } }; Cad.ui.sec = 'apps'; App.show('cad'); });
    await cx.uncheck(); await f.click('#mmAvOk'); await f.waitForFunction(() => window.__op); assert.deepEqual(await f.evaluate(() => { [Cad.confirmar, Cad.op] = window.__c; return window.__op.mudancas.celular.depois.avisos; }), { chkPrazo: { on: false }, man: { depois: false, antesMin: 20 } });
    assert.deepEqual(erros, []); ok('2 grava no arquivo com auditoria e preserva o que já existe; QR comum, QR privado e Linha.html levam a escolha');
  });

  R.on.c.meta.geradoEm = '2026-11-15T12:05:00.000Z';   // o relógio da plataforma está parado neste teste: a segunda geração é 5 min depois
  // 3 e 4: o Linha.html de verdade, com o relógio no turno da pessoa
  const G = R.off.c, eu = G.gente.find(x => x.id === '8803'), J = G.op.jornadas.filter(j => j.c === eu.t && j.f > j.i && (!j.de || j.de <= '2026-11-16') && (!j.ate || j.ate >= '2026-11-16')), j = J.find(x => !x.dias.length || x.dias.includes(1)); assert.ok(j, 'jornada na segunda-feira');
  const FIM = Date.parse('2026-11-16T' + j.f + ':00-03:00'), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url === '/' ? R.html : ''); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')());
  try {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = []; await ctx.clock.install({ time: new Date(FIM - 33 * 6e4) });
    const at = { id: 'a1', tec: eu.n, tecId: '8803', eq: G.man.maqs[0].c, sit: 'concluida', ini: '2026-11-16T' + j.i, fim: '', fotos: [], pontos: [], pecasT: [], criadoEm: new Date(FIM - 36e5).toISOString() };
    await ctx.addInitScript(s => { if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); for (const k in s) localStorage.setItem(k, s[k]); }, { 'linha.instalado': '1', 'linha.eu': '8803', 'mm.atend': JSON.stringify([at]) });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.locator('.mods2').waitFor();
    const ate = async min => { await p.clock.runFor(FIM + min * 6e4 - await p.evaluate(() => Date.now())); await p.waitForTimeout(150); }, FX = p.locator('#avFaixa'), guard = () => p.evaluate(() => JSON.parse(localStorage.getItem('linha.avisos'))), aplica = o => p.evaluate(o => { try { return { ok: VAC_LINHA_QR.aplicar(o) }; } catch (e) { return { erro: e.message }; } }, o);
    assert.deepEqual((await guard()).ev, R.off.c.avisos.ev, 'a escolha embutida vale ao abrir');
    await ate(-28); await FX.waitFor(); assert.match(await FX.innerText(), /Turno terminando: 1 para fechar/); await p.click('#avFecha'); await ate(62); assert.equal(await FX.count(), 0, 'desligado: 1 h depois sem faixa'); await ate(70); assert.equal(await FX.count(), 0);
    assert.ok((await aplica(R.on.c)).ok); assert.equal((await guard()).ev.man.depois, true); await p.clock.runFor(1500); await FX.waitFor(); assert.match(await FX.innerText(), /Turno terminou: 1 para fechar/);
    ok('3 Linha.html gerado: desligado, só o de 30 min antes; ligado de novo, o de 1 h depois volta');

    assert.match((await aplica(R.off.c)).erro || '', /mais antigo/); assert.equal((await guard()).ev.man.depois, true, 'pacote mais antigo não troca');
    const semAv = { ...R.on.c }; delete semAv.avisos; assert.ok((await aplica(semAv)).ok); assert.equal((await guard()).ev.man.depois, true, 'pacote sem avisos mantém');
    const nv = { ...R.off.c, meta: { ...R.off.c.meta, cadRev: R.on.c.meta.cadRev + 1, geradoEm: '2026-11-16T23:00:00Z' } }; assert.ok((await aplica(nv)).ok); await p.clock.runFor(1500); assert.equal(await FX.count(), 0, 'desligar com a faixa na tela tira a faixa');
    await p.reload(); await p.locator('.mods2').waitFor(); assert.equal((await guard()).cadRev, R.on.c.meta.cadRev + 1, 'recarregar não volta ao embutido mais antigo');
    /* celular do colega: recebe o cadastro por transmissão */
    await p.evaluate(() => { navigator.canShare = () => false; }); await p.click('#dados'); await p.click('#tx'); await p.getByRole('button', { name: /^.?\s*Transmitir/ }).first().click(); await p.click('[data-o="cad"]'); const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#txArq')]), tx = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.deepEqual(tx.avisos?.ev, R.off.c.avisos.ev, 'a transmissão leva a escolha'); assert.equal(tx.avisos.cadRev, R.on.c.meta.cadRev + 1);
    /* a cópia restaurada chega ao celular que estava desligado: ele faz o que a Administração mostra */
    assert.ok(R.volta.c.meta.cadRev > R.on.c.meta.cadRev); const vt = { ...R.volta.c, meta: { ...R.volta.c.meta, cadRev: nv.meta.cadRev + 1, geradoEm: '2026-11-16T23:30:00Z' } }; assert.ok((await aplica(vt)).ok); assert.equal((await guard()).ev.man.depois, true, 'cópia restaurada: o celular volta a ligar');
    { const M = '/*MODS*/', i = R.htmlVolta.indexOf(M) + M.length; assert.deepEqual(JSON.parse(R.htmlVolta.slice(i, R.htmlVolta.indexOf(M, i))).avisos.ev.man, { on: true, antes: true, depois: true, antesMin: 30, depoisMin: 60 }, 'Linha.html gerado também'); }
    assert.deepEqual(erros, []); await ctx.close();
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'avisos-adm-')); try { execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' }); const h = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), M = '/*MODS*/', i = h.indexOf(M) + M.length; assert.ok(!('avisos' in JSON.parse(h.slice(i, h.indexOf(M, i)))), 'página pública sem a configuração'); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    ok('4 mais antigo não troca, sem avisos mantém, transmissão leva, página pública não leva');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
