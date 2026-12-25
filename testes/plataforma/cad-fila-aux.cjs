// Apoio de cad-recria-fila e cad-fila-permissao: duas pessoas (9099 em A, 9089 em B) em duas estações da Administração, na mesma pasta fictícia.
const duas = require('./duas-estacoes.cjs'), SENHA = 'senha-ficticia-1', NOME = 'vacutainer-cadastros.json';
module.exports = async (nome, corpo) => {
  const falhas = [];
  try {
    await duas('portal', 'Módulo Administração', async (A, B) => {
      const E = [A, B], poe = c => A.p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.truncate(0); if (t) await w.write(t); await w.close(); }, [NOME, c ? JSON.stringify(c) : '']);
      const tira = () => A.p.evaluate(n => fixtureDir.removeEntry(n).catch(() => {}), NOME), ler = () => A.p.evaluate(async n => { /* LEITOR-ARQUIVO: a estação que grava troca o arquivo, e o text() do anterior dá NotFoundError por um instante; só conta como ausente (null) se seguir assim nas 10 leituras de __lerTexto */
        for (let i = 0; ; i++) try { const t = await __lerTexto(fixtureDir, n); return t ? JSON.parse(t) : null; } catch (e) { if (e.name === 'NotFoundError') return null; if (i >= 3) throw e; } }, NOME);
      const ate = async (f, q = v => v, m = 'esperou demais', n = 160) => { let v; for (let i = 0; i < n; i++) { try { v = await f(); } catch (e) { v = undefined; } if (q(v)) return v; await A.p.waitForTimeout(100); } throw new Error(m + ': ' + JSON.stringify(v)); };
      const casca = X => X.p.evaluate(() => { window.dispatchEvent(new Event('focus')); return { cad: window.vacAppHost.cadastro && window.vacAppHost.cadastro.rev, grava: window.vacAppHost.canWrite('portal') }; });
      for (const X of E) await X.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D);
      const hash = await A.f.evaluate(s => sha256hex('sal' + s), SENHA), c0 = await ler(), adm = c0.perfis.find(p => p.codigo === 'ADMIN_TESTE'), todos = await A.f.evaluate(() => Object.fromEntries(ADM_ASSUNTOS.map(a => [a.id, 'editar']))); let rev = c0.rev + 10;
      const perfil = (codigo, assuntos, x) => ({ ...adm, codigo, nome: codigo, semSenha: true, assuntos, ...x });
      c0.perfis.push(perfil('T-LIVRE', todos), perfil('T-SENHA', todos, { semSenha: false }), perfil('T-GEL', { gel: 'editar' }), perfil('T-VER', {}), perfil('T-SEMMOD', todos, { permissoes: { ...adm.permissoes, portal: { ver: true, lancar: false, fechar: false, importar: false, excluir: false, configurar: false } } }));
      c0.seguranca = { ...c0.seguranca, salt: 'sal', senhaHash: hash, trocar: false, editores: [] };
      for (const X of E) await X.f.evaluate(() => {
        window.confirm = () => true; window.prompt = () => 'motivo de teste'; window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
        const o = Store.writeFile; window.__fora = false; Store.writeFile = async function (d, n) { if (__fora && n === CAD_FILE) throw new DOMException('pasta fora do ar (simulado)', 'NotReadableError'); return o.apply(this, arguments); };
        window.__par = (k, v) => Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { [k]: { antes: Cad.D.parametros[k] ?? null, depois: v } }, motivo: 'teste' });
      });
      /* cadastro bom na pasta, lido pelas duas estações (módulo e casca), fila vazia */
      const base = async (pA = 'T-LIVRE', pB = pA) => {
        rev += 100; const c = structuredClone(c0); c.rev = rev; c.revId = 'r' + rev; c.usuarios.find(u => u.codigo === '9099').perfil = pA; c.usuarios.find(u => u.codigo === '9089').perfil = pB;
        for (const X of E) { await ate(() => X.f.evaluate(() => !Cad.gravando)); await X.f.evaluate(async () => { __fora = false; Cad.fila = []; Cad.retidas = []; Cad.conflitos = null; Cad.status = 'salvo'; Cad._recria = null; await Cad.persistFila(); Modal.owner = ''; Modal.guard = null; Modal.close(true); Lock.off(); __av.length = 0; document.querySelector('#sumiuOk')?.click(); }); }
        await poe(c); for (const X of E) await lido(X, rev); return c; };
      const lido = async (X, r) => { await ate(async () => { await X.f.evaluate(() => Cad.ler()); return X.f.evaluate(() => Cad.base.rev + '|' + Cad.fonte); }, v => v === r + '|pasta', 'módulo'); await ate(() => casca(X), v => v.cad === r, 'casca'); await X.f.evaluate(() => { document.activeElement.blur(); Cad.ui.sec = 'inicio'; App.show('cad'); App.render(); }); };
      const some = async (X, zero) => { if (zero) await poe(null); else await tira(); if (!X) return; await ate(() => casca(X), v => v.cad == null && !v.grava, 'a casca não releu'); await ate(async () => { await X.f.evaluate(() => Cad.ler()); return X.f.evaluate(() => Cad.fonte); }, v => v === 'sumiu'); };
      const guarda = async (X, k, v) => { await X.f.evaluate(([k, v]) => { __fora = true; __par(k, v); }, [k, v]); await ate(() => X.f.evaluate(() => !Cad.gravando && Cad.status === 'pendente')); };
      const calmo = X => ate(() => X.f.evaluate(() => !Cad.gravando && (!Cad.denovo || !Cad.fila.length || Cad.status === 'conflito') && ['salvo', 'conflito', 'pendente'].includes(Cad.status) && Cad.status + '/' + Cad.fila.length));
      const senha = async X => { await X.f.evaluate(() => cadDesbloquear()); await X.f.fill('#pwS', SENHA, { timeout: 5000 }); await X.f.click('#pwOk'); await X.f.waitForSelector('#cadRecriar', { timeout: 5000 }); };
      const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 900)); } };
      await corpo({ A, B, E, poe, tira, ler, ate, casca, base, lido, some, guarda, calmo, senha, caso });
      await caso('sem erros na página', async () => { require('assert/strict').deepEqual([...A.erros, ...B.erros], []); });
    });
  } catch (e) { console.error(e); process.exit(1); }
  if (falhas.length) process.exitCode = 1; else console.log('ok ' + nome);
};
// sorteio repetível
module.exports.sorteio = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
