// ADM-CORRIDA (01/01/2027) · base da Administração: a estação A conferiu o arquivo e está fechando a escrita; a estação B grava e confirma nesse intervalo; a escrita
// de A termina por cima. Antes, a alteração de B sumia da base e só aparecia um aviso ("Nada foi refeito"). Agora ela volta sozinha, também quando A estava
// restaurando uma cópia. Base de antes recolocada à mão: nada volta, só o aviso. Duas estações, pasta fictícia (OPFS), dados fictícios.
const duas = require('./duas-estacoes.cjs');
duas('portal', 'Módulo Administração', async (A, B) => {
  const falhas = [], conf = (n, o, e) => { const ok = JSON.stringify(o) === JSON.stringify(e); console.log((ok ? 'ok    ' : 'FALHA ') + n + (ok ? '' : ' → ' + JSON.stringify(o) + ' · esperado ' + JSON.stringify(e))); if (!ok) falhas.push(n); };
  const ler = () => A.p.evaluate(async () => (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases')).getFileHandle('portal-base.json')).getFile()).text());
  const faz = (X, t) => X.f.evaluate(t => Store.commit('Marca fictícia', b => { b.config.marcas = [...(b.config.marcas || []), t]; }, t), t);
  const marcas = async () => (JSON.parse(await ler()).config.marcas || []).slice().sort();
  const aviso = X => X.f.evaluate(() => (document.querySelector('#sumiu') || {}).innerText || ''), dorme = ms => A.p.waitForTimeout(ms);
  const espera = async (fn, ms = 25000) => { for (const t = Date.now(); Date.now() - t < ms; await dorme(250)) if (await fn()) return true; return false; };
  for (const X of [A, B]) await X.f.waitForFunction(() => Store.mode === 'pasta' && !Store.pending && !Store.emCurso, null, { timeout: 60000 });
  await A.f.evaluate(() => { window.confirm = () => true; const P = FileSystemFileHandle.prototype, cw = P.createWritable; P.createWritable = async function (...a) { const w = await cw.apply(this, a); if (this.name !== 'portal-base.json' || !window.__prende) return w; const c = w.close.bind(w); window.__prende = false;
    w.close = async () => { window.__preso = true; await new Promise(r => { window.__solta = r; }); return c(); }; return w; }; });
  const prende = () => A.f.evaluate(() => { window.__preso = false; window.__prende = true; }), presa = () => A.f.waitForFunction(() => window.__preso === true, null, { timeout: 20000 }), solta = () => A.f.evaluate(() => window.__solta());
  /* 1. duas alterações comuns */
  await prende(); const a1 = faz(A, 'A1'); await presa(); await faz(B, 'B1'); await faz(B, 'B2'); conf('B gravou e conferiu antes de A terminar', await marcas(), ['B1', 'B2']); await solta(); await a1;
  await espera(async () => (await marcas()).length === 3); conf('a alteração de B volta sozinha, a de A fica', await marcas(), ['A1', 'B1', 'B2']);
  await dorme(1500); conf('B não recebe aviso de perda', await aviso(B), '');
  const audB = JSON.parse(await ler()).audit.filter(a => a.a === 'Marca fictícia').map(a => a.d + '|' + (a.uid || '')).sort(); conf('uma linha de auditoria por alteração', audB.map(x => x.split('|')[0]), ['A1', 'B1', 'B2']);
  /* 2. A restaura uma cópia e B grava durante o fechamento */
  const copia = await ler(); await A.f.evaluate(() => Store.sync(true)); await faz(A, 'X'); await B.f.evaluate(() => Store.sync(true)); await A.f.evaluate(() => App.show('config')); await prende();
  await A.f.evaluate(t => { const e = document.querySelector('#cRest'), dt = new DataTransfer(); dt.items.add(new File([t], 'copia_ficticia.json')); e.files = dt.files; e.dispatchEvent(new Event('change')); }, copia);
  await presa(); await faz(B, 'B3'); await solta(); await espera(async () => (await marcas()).includes('B3') && !(await marcas()).includes('X'));
  conf('A restaurou a cópia e a alteração de B, feita no mesmo instante, volta sobre ela', await marcas(), ['A1', 'B1', 'B2', 'B3']); await dorme(1500); conf('B não recebe aviso de perda depois da restauração', await aviso(B), '');
  /* 3. base de antes recolocada à mão: escolha de alguém, nada volta */
  await A.f.evaluate(() => Store.sync(true)); const antes = await ler(); await faz(B, 'B4'); await dorme(300);
  await A.p.evaluate(async t => { const w = await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases')).getFileHandle('portal-base.json')).createWritable(); await w.write(t); await w.close(); }, antes);
  await espera(async () => /B4/.test(await aviso(B))); await dorme(2500); conf('base de antes recolocada à mão: nada volta', (await marcas()).includes('B4'), false); conf('e B é avisada do que saiu', /B4/.test(await aviso(B)) || /Marca fictícia/.test(await aviso(B)), true);
  conf('sem erro de JavaScript', [...A.erros, ...B.erros], []);
  if (falhas.length) throw new Error(falhas.length + ' falha(s)'); console.log('ok adm-corrida');
}, ['A', 'B']).catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
