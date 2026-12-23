// 4ª devolução do juiz do #385 (23/12/2026, CI plataforma (7), base-vazia "sem resposta"): ao mudar a pessoa ou a pasta, a Produção
// fecha os diálogos com dado de quem saiu. A pergunta "Criar base nesta pasta?" também fechava: resolvia como Cancelar e ninguém
// perguntava de novo, e a Produção ficava sem base e sem pergunta (pasta nova, a pessoa entra com a pergunta aberta). A pergunta é da
// pasta, não da pessoa: fica aberta e quem responde cria a base.
// Como no base-vazia: sem sessão, a reconexão da casca (vacPagina.conectar) pergunta; depois a pessoa entra.
//   1 a pessoa entra na tela com a pergunta aberta       2 a pessoa entra por outra aba (evento storage)
// Exclusivamente dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, erros }) => {
  const fail = [], caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  await A.bringToFront();
  const f = A.f;
  const semBase = () => f.evaluate(async () => {
    await Store.flush().catch(() => { });
    const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases');
    await bd.removeEntry('oee-vacutainer-base.json').catch(() => { });
    await Store.startAwaiting(Store.S.db, dir);
    Religa.n = 0; Religa.falhou(Object.assign(new Error('O arquivo não está na pasta (teste).'), { ausente: true }), dir); clearTimeout(Religa.t); renderNow();
    document.querySelectorAll('.overlay').forEach(o => o.remove());
    for (let i = 0; i < 50 && !document.querySelector('[data-act="criarbase"]'); i++) await new Promise(r => setTimeout(r, 100));
    return !!document.querySelector('[data-act="criarbase"]');
  });
  const pergunta = () => f.evaluate(() => [...document.querySelectorAll('.overlay')].some(o => /Criar base/.test(o.innerText)));
  const existe = () => f.evaluate(async () => { const bd = await (await IDB.get('dirHandle')).getDirectoryHandle('00. Bases'); try { const t = await (await (await bd.getFileHandle('oee-vacutainer-base.json')).getFile()).text(); return t.length > 0; } catch (e) { return false; } });
  const entra = () => { localStorage.setItem('vac.userId', '9099'); localStorage.setItem('vac.user', 'Pessoa Fictícia A'); localStorage.setItem('vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); };
  const trocas = {
    '1 a pessoa entra na tela com a pergunta aberta': () => f.evaluate(new Function('(' + entra + ')(); vacAoTrocarUsuario("Pessoa Fictícia A");')),
    '2 a pessoa entra por outra aba': () => f.evaluate(new Function('(' + entra + ')(); window.dispatchEvent(new StorageEvent("storage", { key: "vac.userId", oldValue: null, newValue: "9099" }));')),
  };
  for (const [nome, troca] of Object.entries(trocas)) {
    assert.equal(await semBase(), true, nome + ': a Produção aguarda com o aviso de criar base');
    await f.evaluate(async () => { vacAoTrocarUsuario(''); localStorage.removeItem('vac.userId'); localStorage.removeItem('vac.sessao'); localStorage.removeItem('vac.user'); renderNow();
      window.__casca = vacPagina.conectar(await IDB.get('dirHandle')).then(() => 'terminou', e => 'erro: ' + e.message); });
    for (let i = 0; i < 40 && !(await pergunta()); i++) await f.waitForTimeout(100);
    const antes = await pergunta();
    await troca(); await f.waitForTimeout(1200);
    const depois = await pergunta();
    if (depois) await f.evaluate(() => [...document.querySelectorAll('.overlay')].filter(o => /Criar base/.test(o.innerText)).pop().querySelector('#cOk').click());
    for (let i = 0; i < 60 && (await f.evaluate(() => Store.S.mode)) !== 'pasta'; i++) await f.waitForTimeout(200);
    const r = { antes, depois, modo: await f.evaluate(() => Store.S.mode), base: await existe() };
    caso(antes && depois && r.modo === 'pasta' && r.base, nome + ': a pergunta de criar base continua aberta e quem responde cria a base (' + JSON.stringify(r) + ')');
    await f.evaluate(() => { localStorage.setItem('vac.userId', '9099'); localStorage.setItem('vac.user', 'Pessoa Fictícia A'); vacAoTrocarUsuario('Pessoa Fictícia A'); document.querySelectorAll('.overlay').forEach(o => o.remove()); });
    if (r.modo !== 'pasta') await f.evaluate(async () => { const bd = await (await IDB.get('dirHandle')).getDirectoryHandle('00. Bases'); const w = await (await bd.getFileHandle('oee-vacutainer-base.json', { create: true })).createWritable(); await w.write(Store.serialize(Store.S.db)); await w.close(); await connectFolder(await IDB.get('dirHandle'), false).catch(() => { }); });
  }
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}).catch(e => { console.error(e); process.exit(1); });
