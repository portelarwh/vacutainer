// Waste em duas estações (WASTE-CAMPOS, juiz do #399, 23/12/2026): a regra "grava só o que a pessoa mudou" vale também quando a gravação relê a
// pasta e refaz a mudança sobre a base nova (outra estação gravou entre a leitura e a escrita). Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const ler = () => A.p.evaluate(() => __ler('perdas-base.json'));
    for (const x of [A, B]) {
      await x.f.waitForFunction(() => ST.mode === 'pasta');
      await x.f.evaluate(() => { window.prompt = () => 'conferência'; window.confirm = () => true; downloadJSON = () => {}; localStorage.setItem('vac.user', localStorage.getItem('vac.user') || 'Pessoa Fictícia');
        // a 1ª leitura da pasta numa gravação espera a outra estação gravar (parent.__pausa)
        window.__segura = () => { const r = readRemote; let n = 0; readRemote = async (...a) => { const d = await r(...a); if (++n === 1) { parent.__pausa = 1; while (parent.__pausa) await new Promise(z => setTimeout(z, 5)); } if (n >= 2) readRemote = r; return d; }; };
        window.__edita = (id, mud) => commit('Comentário editado', b => { const x = b.comments.find(y => y.id === id); Object.assign(x, mud, { alteradoEm: nowISO(), alteradoPor: user(), alteradoPorId: vacPessoa.eu().id }); }, 'ordem 900'); });
    }
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); } };
    const novo = async id => { await A.f.evaluate(id => commit('Comentário', b => { b.comments.push({ id, ordem: '900', comp: '', tipo: 'causa provável', causa: '', sub: '', texto: 'V0', user: user(), userId: vacPessoa.eu().id, data: nowISO(), ativo: true }); }, 'ordem 900'), id);
      for (const x of [A, B]) await x.f.evaluate(() => syncNow(true)); };
    const salvaComOutraNoMeio = async (id, mudB) => { await A.f.evaluate(() => __segura()); await A.f.click('#cmSave'); await A.p.waitForFunction(() => window.__pausa === 1, null, { timeout: 20000 });
      await B.f.evaluate(([id, m]) => __edita(id, m), [id, mudB]); await A.p.evaluate(() => { window.__pausa = 0; }); await A.f.waitForFunction(() => !ST.gravando, null, { timeout: 20000 }); await A.f.waitForTimeout(300); };

    await caso('outra estação grava o texto entre a leitura e a escrita; eu mudei o tipo: ficam os dois na pasta', async () => {
      await novo('c-pasta-1'); await A.f.evaluate(() => commentForm('900', '', 'c-pasta-1')); await A.f.selectOption('#cmTipo', 'causa confirmada');
      await salvaComOutraNoMeio('c-pasta-1', { texto: 'V1 de B' });
      const x = (await ler()).comments.find(c => c.id === 'c-pasta-1');
      assert.equal(x.texto, 'V1 de B', 'o texto de B sumiu da pasta'); assert.equal(x.tipo, 'causa confirmada', 'o tipo de A não gravou');
    });
    await caso('outra estação grava o mesmo campo entre a leitura e a escrita: nada de A é gravado, o formulário fica aberto com a escolha', async () => {
      await novo('c-pasta-2'); await A.f.evaluate(() => commentForm('900', '', 'c-pasta-2')); await A.f.fill('#cmTxt', 'V2 de A');
      await salvaComOutraNoMeio('c-pasta-2', { texto: 'V1 de B' });
      assert.equal((await ler()).comments.find(c => c.id === 'c-pasta-2').texto, 'V1 de B', 'A gravou por cima de B');
      assert.equal(await A.f.evaluate(() => $('#mForm').classList.contains('on')), true, 'o formulário fechou'); assert.equal(await A.f.inputValue('#cmTxt'), 'V2 de A');
      assert.match(await A.f.locator('#formConf').innerText(), /V1 de B/);
      await A.f.click('[data-cf-meu]'); await A.f.click('#cmSave'); await A.f.waitForFunction(() => !ST.gravando); await A.f.waitForTimeout(300);
      assert.equal((await ler()).comments.find(c => c.id === 'c-pasta-2').texto, 'V2 de A', '"Ficar com o meu" não gravou na pasta');
    });
    assert.deepEqual(A.erros.concat(B.erros || []), [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-campos-pasta');
  });
})().catch(e => { console.error(e); process.exit(1); });
