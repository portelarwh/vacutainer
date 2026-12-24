// Conflito no quadro "No celular" do perfil (R4, 23/12/2026): duas estações mudam as caixas do mesmo perfil. A janela mostra cada caixa com o nome
// da tela (nunca o texto cru do campo) e a escolha é por caixa; a caixa que só a outra pessoa mudou fica como está na pasta. Dados fictícios.
// CAPTURAS=<pasta> grava a janela.
const assert = require('assert/strict'), path = require('path'), fs = require('fs'), duas = require('./duas-estacoes.cjs'), CF = 'vacutainer-cadastros.json';
(async () => {
  await duas('portal', 'Módulo Administração', async (A, B) => {
    for (const x of [A, B]) { await x.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await x.p.waitForTimeout(1200);
      await x.f.evaluate(() => { Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar'; localStorage.setItem('vac.bkp.portal', todayISO());
        window.__calmo = async () => { for (let i = 0; i < 100; i++) { await new Promise(r => setTimeout(r, 100)); if (!Cad.gravando && !Cad.fila.length) return true; if (Cad.status === 'conflito') return false; } return false; }; }); }
    const T = { op: true, man: true, ges: true, chk: true, cad: true, enviar: false }, ler = () => A.p.evaluate(n => __ler(n), CF), perfil = async c => (await ler()).perfis.find(x => x.codigo === c);
    await A.f.evaluate(async T => { await Cad.confirmar(Cad.ops(['ZA', 'ZB', 'ZC', 'ZD', 'ZE'].map(codigo => ({ acao: 'criação', tipo: 'perfis', codigo, item: { codigo, nome: 'Perfil ' + codigo, paginaInicial: 'Portal', semSenha: true, permissoes: permDe(['ver']), assuntos: {}, ativo: true, celular: { ...T } }, motivo: 'teste' }))), 'criados'); await __calmo(); }, T);
    // A deixa a mudança na fila (pasta fora), B grava a dela, A volta e encontra o conflito
    const conflito = async (c, minha, dela, mais = {}, maisDela = {}) => {
      await B.f.evaluate(async () => { Cad.mod = 0; await Cad.ler(); });
      await A.f.evaluate(async ([c, d, m, T]) => { const wf = Store.writeFile; Store.writeFile = async () => { throw new Error('fora'); }; const mud = { celular: { antes: { ...T }, depois: d } }; for (const k in m) mud[k] = { antes: Cad.D.perfis.find(x => x.codigo === c)[k] ?? null, depois: m[k] }; await Cad.op({ acao: 'edição', tipo: 'perfis', codigo: c, mudancas: mud, motivo: 'teste A' }); Store.writeFile = wf; }, [c, { ...T, ...minha }, mais, T]);
      await B.f.evaluate(async ([c, d, m, T]) => { const mud = { celular: { antes: { ...T }, depois: d } }; for (const k in m) mud[k] = { antes: Cad.D.perfis.find(x => x.codigo === c)[k] ?? null, depois: m[k] }; await Cad.confirmar(Cad.op({ acao: 'edição', tipo: 'perfis', codigo: c, mudancas: mud, motivo: 'teste B' }), 'ok'); await __calmo(); }, [c, { ...T, ...dela }, maisDela, T]);
      await A.f.evaluate(async () => { await Cad.gravar(); }); await A.f.locator('#coreModal [data-cd],#coreModal [data-cx]').first().waitFor();
      return A.f.locator('#coreModal').innerText(); };
    const linhas = () => A.f.locator('#coreModal tr[data-caixa]').evaluateAll(L => L.map(r => [...r.cells].slice(0, 4).map(c => c.innerText.trim()).concat(r.cells[4].querySelectorAll('button').length ? 'escolher' : r.cells[4].innerText.trim())));
    const toca = (k, q) => A.f.click(`#coreModal [data-cx="${k}"][data-q="${q}"]`), fecha = async () => { assert.equal(await A.f.evaluate(() => __calmo()), true, 'gravou'); assert.equal(await A.f.locator('.modal.on [data-cd],.modal.on [data-cx]').count(), 0, 'janela fechada'); };

    // 1. minhas: Manutenção e Indicadores; dela: Checklist. Fico com uma das minhas, descarto a outra, e a dela continua
    let t = await conflito('ZA', { man: false, ges: false }, { chk: false }); assert.doesNotMatch(t, /[{}]|"celular"|"op"/, 'sem texto cru: ' + t);
    assert.deepEqual(await linhas(), [['Manutenção', 'Marcada', 'Marcada', 'Desmarcada', 'escolher'], ['Indicadores', 'Marcada', 'Marcada', 'Desmarcada', 'escolher'], ['Checklist e formulários', 'Desmarcada', 'Marcada', 'Marcada', 'Fica como na pasta']]);
    assert.equal(await A.f.locator('#coreModal [data-ca]').count(), 0, 'nada aplica as cinco de uma vez'); assert.ok(await A.f.locator('#coreModal [data-cx]').first().evaluate(e => /Manutenção/.test(e.getAttribute('aria-label'))), 'o botão diz a caixa');
    if (process.env.CAPTURAS) { fs.mkdirSync(process.env.CAPTURAS, { recursive: true }); await A.p.screenshot({ path: path.join(process.env.CAPTURAS, 'conflito-celular.png') }); }
    await toca('man', 'minha'); assert.deepEqual((await linhas())[0].at(-1), 'Fica a sua'); if (process.env.CAPTURAS) await A.p.screenshot({ path: path.join(process.env.CAPTURAS, 'conflito-celular-meio.png') });
    await toca('ges', 'pasta'); await fecha(); assert.deepEqual((await perfil('ZA')).celular, { ...T, man: false, chk: false }); console.log('ok escolha por caixa: fica a minha, a descartada e a da outra pessoa');

    // 2. tudo descartado: vale a pasta e nada é gravado por cima
    await conflito('ZB', { man: false }, { op: false }); const rev = (await ler()).rev; await toca('man', 'pasta'); await fecha(); assert.deepEqual((await perfil('ZB')).celular, { ...T, op: false }); assert.equal((await ler()).rev, rev, 'sem gravação'); console.log('ok todas descartadas: fica a pasta');

    // 3. junto com outro campo: as caixas primeiro; depois a janela de sempre decide o outro campo, sem perder a caixa escolhida
    await conflito('ZC', { man: false }, { op: false }, { nome: 'Nome de A' }, { nome: 'Nome de B' }); assert.equal(await A.f.locator('#coreModal [data-ca],#coreModal [data-cd]').count(), 0, 'primeiro as caixas'); await toca('man', 'minha');
    assert.match(await A.f.locator('#coreModal').innerText(), /Nome de A/); await A.f.click('#coreModal [data-cd]'); await fecha(); let z = await perfil('ZC'); assert.deepEqual([z.nome, z.celular], ['Nome de B', { ...T, op: false, man: false }]);
    await conflito('ZD', { man: false }, { op: false }, { nome: 'Nome de A' }, { nome: 'Nome de B' }); await toca('man', 'pasta'); await A.f.click('#coreModal [data-ca]'); await fecha(); z = await perfil('ZD'); assert.deepEqual([z.nome, z.celular], ['Nome de A', { ...T, op: false }]); console.log('ok com outro campo em conflito: uma escolha não desfaz a outra');

    // 4. as duas desmarcaram a mesma caixa: nada a escolher, um botão só
    await conflito('ZE', { man: false }, { man: false, chk: false }); assert.equal(await A.f.locator('#coreModal [data-cd],#coreModal [data-ca]').count(), 0); assert.equal((await A.f.locator('#coreModal [data-cx]').innerText()).trim(), 'Manter a da pasta'); await A.f.click('#coreModal [data-cx]'); await fecha(); assert.deepEqual((await perfil('ZE')).celular, { ...T, man: false, chk: false }); console.log('ok mesma mudança nas duas estações: fica a pasta');
    assert.deepEqual([...A.erros, ...B.erros], []);
  });
})().catch(e => { console.error(e.message ? e.message.slice(0, 3000) : e); process.exit(1); });
