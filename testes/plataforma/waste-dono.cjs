// Waste (WASTE-DONO): quem grava é quem clicou. Se a pessoa da sessão troca enquanto a gravação espera a pasta (ex.: Reabrir mês), nada é
// gravado e o aviso diz isso; antes, a gravação saía com o nome de quem estava logado no fim. Vale também para a gravação direta (Store.commit).
// Sem troca, Reabrir continua gravando com quem clicou. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('perdas', 'Módulo Waste', async (A) => {
    const f = A.f; await f.waitForFunction(() => ST.mode === 'pasta' && ST.dir && B);
    await f.evaluate(async () => {
      window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.prompt = () => 'teste'; window.confirm = () => true;
      window.__eu = [localStorage.getItem('vac.userId'), localStorage.getItem('vac.user')];
      window.__troca = () => { localStorage.setItem('vac.userId', '9098'); localStorage.setItem('vac.user', 'Outra Pessoa Fictícia'); };
      window.__volta = () => { localStorage.setItem('vac.userId', __eu[0]); localStorage.setItem('vac.user', __eu[1]); };
      window.__pausa = () => { const o = readRemote; window.__solta = null; window.__parou = false; const p = new Promise(r => { window.__solta = r; }); readRemote = async (...a) => { readRemote = o; window.__parou = true; await p; return o(...a); }; };
      window.__base = async () => JSON.parse(await (await (await ST.dir.getFileHandle(BASE_FN)).getFile()).text());
      for (const per of ['2026-09', '2026-10']) await commit('Mês fechado', b => { b.closings.push({ per, fy: fyOf(per), v: 1, status: 'fechado', data: nowISO(), user: user(), perda: 0, ganho: 0, liquido: 0, muv: 0, ordens: 0, obs: '', snapshot: [] }); }, per);
    });
    const fech = (b, per) => b.closings.filter(x => x.per === per).pop();
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); } finally { await f.evaluate(() => { __volta(); __av.length = 0; }).catch(() => {}); } };

    await caso('Reabrir mês: a pessoa troca enquanto a gravação espera a pasta, nada é reaberto', async () => {
      await f.evaluate(() => { __pausa(); __av.length = 0; window.__fim = reopenMonth('2026-09').then(() => 'ok', e => 'erro: ' + e.message); });
      await f.waitForFunction(() => __parou, null, { timeout: 15000 });
      await f.evaluate(() => { __troca(); __solta(); }); await f.evaluate(() => __fim);
      const b = await f.evaluate(() => __base()), c = fech(b, '2026-09');
      const loc = await f.evaluate(() => ({ c: B.closings.filter(x => x.per === '2026-09').pop(), pend: !!ST.pending }));   // nem na pasta nem guardado neste computador para gravar depois
      assert.equal(loc.c.status, 'fechado', 'o mês ficou reaberto neste computador' + (loc.c.reabertoPor ? ' por ' + loc.c.reabertoPor : '')); assert.equal(loc.pend, false, 'ficou alteração pendente');
      assert.equal(c.status, 'fechado', 'o mês foi reaberto' + (c.reabertoPor ? ' por ' + c.reabertoPor : ''));
      assert.ok(!b.audit.some(a => a.a === 'Mês reaberto'), 'a auditoria registrou a reabertura');
      assert.match(await f.evaluate(() => __av.join(' | ')), /pessoa da sessão mudou[\s\S]*nada foi gravado/);
    });
    await caso('gravação direta (Store.commit): a pessoa troca no meio, nada é gravado', async () => {
      const rev0 = (await f.evaluate(() => __base())).rev;
      await f.evaluate(() => { __pausa(); window.__fim = Store.commit('Comentário de relatório', b => { b.config.notas = b.config.notas || {}; b.config.notas.teste = { texto: 'de quem clicou', u: user(), t: nowISO() }; }, 'teste').then(() => 'ok', e => 'erro: ' + e.name); });
      await f.waitForFunction(() => __parou, null, { timeout: 15000 });
      await f.evaluate(() => { __troca(); __solta(); }); assert.equal(await f.evaluate(() => __fim), 'erro: VacDonoMudou');
      const b = await f.evaluate(() => __base()); assert.equal(b.rev, rev0, 'a base foi gravada'); assert.ok(!(b.config.notas || {}).teste, 'o comentário foi gravado');
    });
    await caso('sem troca, Reabrir mês grava com quem clicou', async () => {
      await f.evaluate(() => { __pausa(); window.__fim = reopenMonth('2026-10'); }); await f.waitForFunction(() => __parou, null, { timeout: 15000 }); await f.evaluate(() => { __solta(); return __fim; });
      const c = fech(await f.evaluate(() => __base()), '2026-10'); assert.equal(c.status, 'reaberto'); assert.equal(c.reabertoPor, await f.evaluate(() => __eu[1]));
    });
    // juiz do #399: a troca fecha só o formulário de onde saiu o clique; o que a pessoa que entrou abriu fica aberto
    const salvaComTroca = async abreOutro => { await f.evaluate(() => { commentForm('900', ''); document.querySelector('#cmTxt').value = 'texto de quem saiu'; __pausa(); __av.length = 0; });
      await f.click('#cmSave'); await f.waitForFunction(() => __parou, null, { timeout: 15000 });
      await f.evaluate(o => { __troca(); if (o) commentForm('901', ''); __solta(); }, abreOutro); await f.waitForFunction(() => /pessoa da sessão mudou/.test(__av.join(' ')), null, { timeout: 15000 }); await f.waitForTimeout(200); };
    await caso('troca no meio e a pessoa que entrou abriu outro formulário: o dela fica aberto', async () => {
      await salvaComTroca(true);
      assert.equal(await f.evaluate(() => $('#mForm').classList.contains('on') && /901/.test($('#mFormBody h3').textContent)), true, 'o formulário de quem entrou foi fechado');
      assert.ok(!(await f.evaluate(() => __base())).comments.some(c => c.texto === 'texto de quem saiu'), 'o comentário de quem saiu foi gravado');
      await f.evaluate(() => closeModals());
    });
    await caso('troca no meio sem outro formulário: fecha o formulário de quem saiu', async () => {
      await f.evaluate(() => closeModals()); await salvaComTroca(false);
      assert.equal(await f.evaluate(() => $('#mForm').classList.contains('on')), false, 'o formulário de quem saiu ficou aberto');
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-dono');
  }, ['A']);
})().catch(e => { console.error(e); process.exit(1); });
