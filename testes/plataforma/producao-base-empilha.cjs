// PROD-BASE-EMPILHA (23/12/2026, juiz da coordenação): com a pergunta "Criar base nesta pasta?" aberta para uma pasta vazia, a pessoa
// conecta outra pasta vazia. Antes: as duas perguntas ficavam empilhadas, e responder à antiga e depois à nova não criava a base.
// Esperado: uma pergunta por vez, a da pasta atual (a conexão mais recente é a que vale); quem responde cria a base nessa pasta, e a
// pasta antiga fica sem arquivo.
// Juiz do #394 (A): a pasta X lê devagar (2,5 s por acesso) e, antes de X perguntar, a pessoa conecta Y. Antes: a pergunta de Y abria e,
// quando X terminava de ler, fechava como Cancelar e ficava a de X, que não fazia nada. Esperado: X, superada, não pergunta; fica a de Y,
// que cria a base em Y. Exclusivamente dados fictícios (pastas OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, erros }) => {
  const fail = [], caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  await A.bringToFront();
  const f = A.f;
  await f.evaluate(async () => {
    await Store.flush().catch(() => { });
    const raiz = await navigator.storage.getDirectory();
    for (const n of ['vazia-x', 'vazia-y']) { await raiz.removeEntry(n, { recursive: true }).catch(() => { }); await raiz.getDirectoryHandle(n, { create: true }); }
    document.querySelectorAll('.overlay').forEach(o => o.remove());
  });
  const perguntas = () => f.evaluate(() => [...document.querySelectorAll('.overlay')].filter(o => /Criar base/.test(o.innerText)).map(o => (o.innerText.match(/vazia-[xy]/) || ['?'])[0]));
  const existe = n => f.evaluate(async n => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n);
    const busca = async (h, prof) => { for await (const [k, x] of h.entries()) { if (x.kind === 'file' && k === 'oee-vacutainer-base.json') { const t = await (await x.getFile()).text(); if (t.length) return true; } if (x.kind === 'directory' && prof < 2 && await busca(x, prof + 1)) return true; } return false; };
    return busca(d, 0); }, n);
  await f.evaluate(async () => { const r = await navigator.storage.getDirectory(); window.__x = vacPagina.conectar(await r.getDirectoryHandle('vazia-x')).then(() => 'terminou', e => 'erro: ' + e.message); });
  for (let i = 0; i < 50 && !(await perguntas()).length; i++) await f.waitForTimeout(100);
  const p1 = await perguntas();
  await f.evaluate(async () => { const r = await navigator.storage.getDirectory(); window.__y = vacPagina.conectar(await r.getDirectoryHandle('vazia-y')).then(() => 'terminou', e => 'erro: ' + e.message); });
  for (let i = 0; i < 50 && !(await perguntas()).includes('vazia-y'); i++) await f.waitForTimeout(100);
  await f.waitForTimeout(500);
  const p2 = await perguntas();
  console.log('perguntas: ' + JSON.stringify({ p1, p2 }));
  caso(p1.length === 1 && p1[0] === 'vazia-x', 'a primeira pasta vazia pergunta: ' + JSON.stringify(p1));
  caso(p2.length === 1 && p2[0] === 'vazia-y', 'com a segunda pasta, só a pergunta dela fica aberta: ' + JSON.stringify(p2));
  /* responde como a pessoa: primeiro a pergunta de baixo (a antiga, se ainda estiver lá), depois a de cima */
  for (const qual of ['primeira', 'ultima']) {
    await f.evaluate(q => { const l = [...document.querySelectorAll('.overlay')].filter(o => /Criar base/.test(o.innerText)); const o = q === 'primeira' ? l[0] : l[l.length - 1]; const b = o && o.querySelector('#cOk'); if (b) b.click(); }, qual);
    await f.waitForTimeout(1500);
  }
  for (let i = 0; i < 60 && (await f.evaluate(() => Store.S.mode)) !== 'pasta'; i++) await f.waitForTimeout(200);
  const r = { modo: await f.evaluate(() => Store.S.mode), pasta: await f.evaluate(async () => { const d = await IDB.get('dirHandle'); return d && d.name; }), y: await existe('vazia-y'), x: await existe('vazia-x'), sobra: await perguntas(),
    fim: await f.evaluate(async () => [await window.__x, await Promise.race([window.__y, new Promise(z => setTimeout(() => z('pendente'), 3000))])]) };
  console.log(JSON.stringify(r));
  caso(r.y === true, 'a base é criada na pasta atual (vazia-y)');
  caso(r.x === false, 'a pasta antiga fica sem base (vazia-x)');
  caso(r.modo === 'pasta' && r.pasta === 'vazia-y', 'a Produção fica na pasta atual: ' + JSON.stringify({ modo: r.modo, pasta: r.pasta }));
  caso(r.sobra.length === 0, 'nenhuma pergunta sobra aberta');
  caso(r.fim[0] === 'terminou' && r.fim[1] === 'terminou', 'as duas conexões terminam: ' + JSON.stringify(r.fim));
  /* juiz do #394 (A): X lenta é superada por Y antes de perguntar */
  await f.evaluate(async () => {
    const raiz = await navigator.storage.getDirectory();
    for (const n of ['lenta-x', 'rapida-y']) { await raiz.removeEntry(n, { recursive: true }).catch(() => { }); await raiz.getDirectoryHandle(n, { create: true }); }
    const P = FileSystemDirectoryHandle.prototype;
    for (const m of ['getDirectoryHandle', 'getFileHandle']) { const o = P[m]; P[m] = async function (...a) { if (this.name === 'lenta-x') await new Promise(r => setTimeout(r, 2500)); return o.apply(this, a); }; }
    window.__lx = vacPagina.conectar(await raiz.getDirectoryHandle('lenta-x')).then(() => 'terminou', e => 'erro: ' + e.message);
  });
  await f.waitForTimeout(1000);
  await f.evaluate(async () => { const r = await navigator.storage.getDirectory(); window.__ry = vacPagina.conectar(await r.getDirectoryHandle('rapida-y')).then(() => 'terminou', e => 'erro: ' + e.message); });
  const pergunta2 = () => f.evaluate(() => [...document.querySelectorAll('.overlay')].filter(o => /Criar base/.test(o.innerText)).map(o => (o.innerText.match(/lenta-x|rapida-y/) || ['?'])[0]));
  for (let i = 0; i < 50 && !(await pergunta2()).includes('rapida-y'); i++) await f.waitForTimeout(100);
  const q1 = await pergunta2();
  const lx = await f.evaluate(() => Promise.race([window.__lx, new Promise(z => setTimeout(() => z('pendente'), 25000))]));
  await f.waitForTimeout(800);
  const q2 = await pergunta2();
  console.log('lenta: ' + JSON.stringify({ q1, lx, q2 }));
  caso(q1.length === 1 && q1[0] === 'rapida-y', 'Y pergunta antes de X terminar de ler: ' + JSON.stringify(q1));
  caso(q2.length === 1 && q2[0] === 'rapida-y', 'quando X termina de ler, a pergunta de Y continua aberta e X não pergunta: ' + JSON.stringify(q2));
  await f.evaluate(() => { const o = [...document.querySelectorAll('.overlay')].filter(o => /Criar base/.test(o.innerText)).pop(); const b = o && o.querySelector('#cOk'); if (b) b.click(); });
  for (let i = 0; i < 60 && (await f.evaluate(async () => { const d = await IDB.get('dirHandle'); return d && d.name; })) !== 'rapida-y'; i++) await f.waitForTimeout(200);
  await f.waitForTimeout(800);
  const r2 = { modo: await f.evaluate(() => Store.S.mode), pasta: await f.evaluate(async () => { const d = await IDB.get('dirHandle'); return d && d.name; }), y: await existe('rapida-y'), x: await existe('lenta-x'), sobra: await pergunta2() };
  console.log(JSON.stringify(r2));
  caso(r2.y === true && r2.x === false && r2.modo === 'pasta' && r2.pasta === 'rapida-y' && r2.sobra.length === 0, 'a base é criada em Y, X fica sem base e nada sobra aberto: ' + JSON.stringify(r2));
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.equal(fail.length, 0, fail.length + ' caso(s) vermelho(s)');
  console.log('ok producao-base-empilha');
}).catch(e => { console.error(e); process.exit(1); });
