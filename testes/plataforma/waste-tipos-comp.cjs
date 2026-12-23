// Waste, Comparativos: o tipo de item segue o cadastro e a configuração. Pasta fictícia, com sessão (duas-estacoes). Dados fictícios.
// 1) Tipo de material mudado no cadastro com o Comparativos aberto e catálogo filtrado: ao trocar "Comparar por" para Tipo de item, o Ranking usa o
//    tipo novo, também depois que a cópia do cadastro (10 s) se renova. 2) "Salvar tipos" pelo botão muda os Comparativos já abertos.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('perdas', 'Módulo Waste', async A => {
    const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 600)); } };
    await A.f.waitForFunction(() => ST.mode === 'pasta');
    const aba = id => A.p.evaluate(id => document.querySelector(`.module-tabs button[data-tab-id="${id}"]`).click(), id);
    const escolhe = async (sel, v) => { await A.f.selectOption(sel, v); await A.p.waitForTimeout(150); };
    const ranking = () => A.f.evaluate(() => [...document.querySelectorAll('#cRank tr.click')].map(tr => tr.dataset.k));
    const opcoesTipo = () => A.f.evaluate(() => [...document.querySelectorAll('#cTipo option')].map(o => o.value).filter(Boolean));
    await aba('comp'); await A.f.waitForSelector('#cRank tr.click');
    const cat = await A.f.evaluate(() => [...document.querySelectorAll('#cCat option')].map(o => o.value).filter(Boolean)[0]);
    assert.ok(cat, 'há catálogo para filtrar');

    await caso('cadastro: tipo de material novo aparece ao trocar "Comparar por" para Tipo de item, com catálogo filtrado', async () => {
      await escolhe('#cBy', 'cat'); await escolhe('#cCat', cat);
      const comp = await A.f.evaluate(c => vigRows().filter(r => !isDelivery(r) && r.cat === c && itemType(r) === 'Outros')[0]?.comp, cat);
      assert.ok(comp, 'linha do catálogo com tipo Outros');
      // a Administração grava o cadastro com o material como tubo (rev + 1): o arquivo da pasta e a cópia do navegador
      await escolhe('#cMet', 'd');     // a tela acabou de ler a cópia do cadastro (vale 10 s)
      await A.p.evaluate(async comp => { const h = await fixtureDir.getFileHandle('vacutainer-cadastros.json'), c = JSON.parse(await (await h.getFile()).text());
        c.materiais = (c.materiais || []).filter(m => String(m.codigo).replace(/^0+/, '') !== String(comp).replace(/^0+/, '')).concat([{ codigo: String(comp), nome: 'material do teste', unidade: 'un', tipo: 'tubo', ativo: true }]); c.rev = (+c.rev || 0) + 1;
        const w = await h.createWritable(); await w.write(JSON.stringify(c)); await w.close(); return c; }, comp)
        .then(c => A.f.evaluate(c => { const { auditoria, seguranca, ...rest } = c; localStorage.setItem('vac.cadastros', JSON.stringify(rest)); }, c));   // a cópia do navegador, como Cad.salvarCopia
      await A.f.waitForFunction(comp => ((vacCad() || {}).materiais || []).some(m => m.codigo === String(comp)), comp, { timeout: 8000 });
      // as outras páginas abertas (Produção) leem o arquivo novo e regravam a cópia; espera a cópia ficar parada por 4 s
      await A.f.evaluate(async () => { let c = vacCad(), parada = 0; for (let i = 0; i < 150 && parada < 20; i++) { await new Promise(r => setTimeout(r, 200)); const n = vacCad(); if (n === c) parada++; else { c = n; parada = 0; } } });
      await escolhe('#cMet', 'pq');   // a tela redesenha logo depois da mudança, ainda dentro dos 10 s da cópia do cadastro
      // passam os 10 s da leitura guardada do cadastro (portalCad) antes da próxima gravação da Administração. O relógio não muda: com ele, a
      // Administração regrava a cópia do navegador (copiaEm novo), e essa troca já limparia o cache por conta própria.
      await A.f.evaluate(() => { _pc.t -= 11000; });
      await escolhe('#cMet', 'pm'); await escolhe('#cBy', 'tipo');
      const r = await ranking(); assert.ok(r.includes('Tubo'), 'Ranking por tipo de item sem o tipo novo do cadastro: ' + JSON.stringify(r) + ' ' + await A.f.evaluate(comp => JSON.stringify({ by: C.by, cat: C.cat, tipoDaLinha: itemType(vigRows().find(r => r.comp === comp)), grupos: compObs().obs.map(o => o.key) }), comp));
      assert.equal(await A.f.evaluate(comp => itemType(vigRows().find(r => r.comp === comp)), comp), 'Tubo');
    });

    await caso('"Salvar tipos" pelo botão muda os Comparativos já abertos', async () => {
      await escolhe('#cCat', ''); await escolhe('#cBy', 'tipo');
      const r0 = await ranking(); assert.ok(!r0.includes('Bandeja'), 'sem o tipo antes de salvar: ' + JSON.stringify(r0));
      await aba('config'); await A.f.waitForSelector('#cfgTipos', { state: 'visible' });
      await A.f.fill('#cfgTipos', 'Bandeja: bandeja\nCaixa: caixa de embarque'); await A.f.click('#btnSaveTipos');
      await A.f.waitForFunction(() => (B.config.tipos || '').includes('Bandeja') && !ST.gravando, null, { timeout: 15000 });
      const gravado = await A.p.evaluate(() => __ler('perdas-base.json'));
      assert.ok((gravado.config.tipos || '').includes('Bandeja'), 'tipos gravados na pasta');
      await aba('comp'); await A.f.waitForSelector('#cRank tr.click');
      const r = await ranking(); assert.ok(r.includes('Bandeja') && r.includes('Caixa'), 'Ranking sem os tipos salvos: ' + JSON.stringify(r));
      const o = await opcoesTipo(); assert.ok(o.includes('Bandeja') && o.includes('Caixa'), 'filtro Tipo de item sem os tipos salvos: ' + JSON.stringify(o));
    });

    assert.deepEqual(A.erros, [], 'erro de JavaScript');
    if (falhas.length) { console.error(falhas.length + ' falha(s):\n' + falhas.join('\n')); process.exitCode = 1; } else console.log('ok waste-tipos-comp');
  });
})().catch(e => { console.error(e); process.exit(1); });
