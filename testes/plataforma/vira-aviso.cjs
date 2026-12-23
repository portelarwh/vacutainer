// VIRA-DIGITA, aviso do que ficou de fora: (1) não aparece quando o texto continua no campo (Responsável da Produção do dia do Gel, que ganha a marca data-mexeu ao digitar);
// (2) aparece quando outra estação gravou o mesmo campo e a tela passa a mostrar o valor dela; (3) data e lista da própria página não geram aviso;
// (4) não aparece quando foi a própria página que guardou o texto e o redesenhou formatado (ID vira o nome, espaço das pontas sai), nem com a outra estação gravando outra coisa. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 400)); } };
let dia = 15; const vira = f => { dia++; return f.evaluate(d => vacPagina.periodo({ from: '2026-11-01', to: d, turno: '' }, ''), new Date(Date.UTC(2026, 10, dia)).toISOString().slice(0, 10)); };
const AVISO = /O que você digitou e não salvou não foi levado/, espia = E => E.f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; }), avisos = E => E.f.evaluate(() => __av.splice(0).join('\n'));
const poe = async (E, s, t) => { await E.f.locator(s).click(); await E.p.keyboard.press('Control+A'); await E.p.keyboard.type(t); await E.f.evaluate(() => document.activeElement.blur()); await E.p.waitForTimeout(500); }, valor = (E, s) => E.f.locator(s).inputValue();
const ler = async (E, n) => { for (let i = 0; ; i++) try { return await E.p.evaluate(n => __ler(n), n); } catch (e) { if (i > 20 || !/NotReadable|JSON/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 100)); } };
(async () => {
  await duas('gel', 'Módulo Gestão de Gel', async A => {
    await A.p.waitForTimeout(3500); await espia(A); const s = '[data-rg="resp"]';
    await caso('Gel, Produção do dia: o Responsável digitado continua na virada, sem aviso falso', async () => { await A.f.evaluate(() => { let d = todayISO(); while (GelProd.resumo(d) || S.prodlog[d]) d = addDays(d, -1); ui.rgDate = d; ui.rgDraft = null; ui.tab = 'prod'; render(); /* dia sem o resumo da Produção, que trava o formulário */ }); await A.f.waitForSelector(s + ':enabled'); await poe(A, s, 'Pessoa de Teste'); await avisos(A); await vira(A.f); assert.equal(await valor(A, s), 'Pessoa de Teste'); assert.doesNotMatch(await avisos(A), AVISO); await vira(A.f); assert.equal(await valor(A, s), 'Pessoa de Teste'); assert.doesNotMatch(await avisos(A), AVISO, 'segunda virada'); });
    assert.deepEqual(A.erros, []);
  }, ['A']);
  await duas('portal', 'Módulo Administração', async (A, B) => {
    const S = '[data-par="backupDias"]'; for (const E of [A, B]) await E.f.waitForFunction(() => Store.mode === 'pasta');
    await A.p.evaluate(async () => { const c = await __ler('vacutainer-cadastros.json'); c.usuarios.find(u => u.codigo === '9099').perfil = 'ADMIN'; c.parametros = { ...c.parametros, backupDias: 30 }; c.rev++; const w = await (await fixtureDir.getFileHandle('vacutainer-cadastros.json')).createWritable(); await w.write(JSON.stringify(c)); await w.close(); });
    for (const E of [A, B]) { for (let i = 0; i < 50 && !await E.f.evaluate(async () => { await Cad.ler(); return Cad.D.parametros.backupDias === 30 && Cad.podeEditarAssunto('sistema', true); }); i++) await E.p.waitForTimeout(200); await espia(E); }
    await A.p.waitForTimeout(3000); for (const E of [A, B]) { await E.f.evaluate(() => { document.activeElement.blur(); Cad.ui.sec = 'parametros'; App.show('cad'); App.render(); }); await E.f.waitForSelector(S + ':enabled'); }
    await caso('Administração, Parâmetros: A digita 40 e não salva, B grava 55: na virada A mostra 55 e avisa do 40', async () => { await poe(A, S, '40'); await poe(B, S, '55'); await B.f.click('#sGerOk'); for (let i = 0; i < 80 && (await ler(A, 'vacutainer-cadastros.json')).parametros.backupDias !== 55; i++) await A.p.waitForTimeout(150); assert.equal((await ler(A, 'vacutainer-cadastros.json')).parametros.backupDias, 55);
      await avisos(A); await A.f.evaluate(async () => { await Cad.ler(); }); await vira(A.f); assert.equal(await valor(A, S), '55'); const t = await avisos(A); assert.match(t, AVISO); assert.match(t, /"40"/); await vira(A.f); assert.doesNotMatch(await avisos(A), AVISO, 'o aviso repete'); });
    await caso('Administração: sem nada digitado, outra estação grava e a virada não avisa', async () => { await B.f.evaluate(() => { document.activeElement.blur(); }); await poe(B, S, '60'); await B.f.click('#sGerOk'); for (let i = 0; i < 80 && (await ler(A, 'vacutainer-cadastros.json')).parametros.backupDias !== 60; i++) await A.p.waitForTimeout(150); await A.f.evaluate(async () => { await Cad.ler(); }); await vira(A.f); assert.equal(await valor(A, S), '60'); assert.doesNotMatch(await avisos(A), AVISO); });
    assert.deepEqual([A.erros, B.erros], [[], []]);
  });
  await duas('linha', 'Módulo Linha 360°', async (A, B) => {
    for (const E of [A, B]) await E.f.waitForFunction(() => Store.perm && Store.baseFound); await A.p.waitForTimeout(3000); await espia(A);
    const novo = () => A.f.evaluate(() => { document.activeElement.blur(); if (App.tab !== 'form') ir('form'); App.fm.d = fmNovo(); App.fm.sujo = false; render(); }), nome = await A.f.evaluate(() => vacPessoa.nome('9099', '')); assert.ok(nome && nome !== '9099');
    const grava = async () => { const r0 = (await ler(A, 'linha360-base.json')).rev; await B.f.evaluate(() => Store.commit({ k: 'chk', it: { id: 'CK-' + Date.now(), titulo: 'De outra estação', ponto: null, posto: null, frequencia: 'turno', ativo: true } })); for (let i = 0; i < 80 && (await ler(A, 'linha360-base.json')).rev === r0; i++) await A.p.waitForTimeout(150); await A.f.evaluate(() => Store.reload()); };
    for (const [s, t, q] of [['#fmResp', '9099', nome], ['#fmConf', '9099', nome], ['#fmTitulo', 'Limpeza de teste ', 'Limpeza de teste']]) for (const outra of [false, true]) await caso(`Linha 360°, Formulários: ${s} formatado pela própria página${outra ? ', com outra estação gravando outra coisa' : ''}: sem aviso falso`, async () => {
      await novo(); await A.f.waitForSelector(s + ':enabled'); await poe(A, s, t); if (outra) await grava(); await avisos(A); await vira(A.f); assert.equal((await valor(A, s)).trim(), q); assert.doesNotMatch(await avisos(A), AVISO); });
    assert.deepEqual([A.erros, B.erros], [[], []]);
  });
  if (falhas.length) process.exitCode = 1; else console.log('ok vira-aviso');
})().catch(e => { console.error(e); process.exitCode = 1; });
