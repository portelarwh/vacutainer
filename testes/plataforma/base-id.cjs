// TROCA-BASE-ID (26/12/2026): cada base tem identidade (baseId) e cada alteração pendente leva a da base em que foi feita (_base). Modo normal (pasta
// OPFS, sem ?demo=1), nas dez bases. Dados fictícios.
//   1 a base foi recriada no mesmo lugar (outra identidade, história curta, revisão maior): a alteração feita sobre a anterior não entra e continua guardada.
//   2 F5: continua sem entrar.   3 a original volta: grava.   4 a saída da tela grava na base de agora, e a identidade dela não muda.
//   7 feita com a gravação falhando, base trocada antes de a pasta voltar: idem 1 (cadastro, Administração, Waste e Gel; as Ordens já são assim no 1).
//   5 base da versão nova sem baseId: não recebe nada, e a tela diz o motivo.   6 arquivo ausente, base criada pela página: nasce com baseId e o mantém.
// Uso: node testes/plataforma/base-id.cjs [cad,portal,oee,ordens,perdas,gel,paradas,equip,inic,linha]
process.env.FIXTURE_ADM_EDITA = '1';
const duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs'), so = (process.argv[2] || '').split(',').filter(Boolean), falhas = [];
const caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) falhas.push(nome); };
/* motor de fila comum (Paradas, Equipamentos, Iniciativas, Linha 360°) */
const comum = (titulo, arq) => ({ titulo, arq,
  pronto: () => Store.dir && Store.perm && !Store.saving, faz: t => { Store.commit({ k: 'teste-base-id', tag: t, det: t, r: t }); const o = Store.queue.at(-1); (window.__ids = window.__ids || {})[t] = o.qid || o.id; return o.qid || o.id; },
  grava: () => Store.save().catch(() => { }), calmo: () => !Store.saving, fila: () => Store.queue.length, desenha: () => { if (typeof render === 'function') render(); else if (typeof App !== 'undefined' && App.render) App.render(); },
  motivo: () => [Store.lastErr, Store.readErr, Store.formato].filter(Boolean).join(' · ') || Store._novaErr || '', saida: '[data-vac-troca="gravar"]' });
const M = {
  paradas: comum('Módulo Paradas', 'paradas-base.json'), equip: comum('Módulo Equipamentos', 'equipamentos-base.json'), inic: comum('Módulo Iniciativas / Ações', 'iniciativas-base.json'), linha: comum('Módulo Linha 360°', 'linha360-base.json'),
  oee: { titulo: 'Módulo Produção', arq: 'oee-vacutainer-base.json', pronto: () => Store.S.mode === 'pasta' && !Store.S.saving, faz: t => { Actions.saveReportNote('teste|' + t, t); }, grava: () => Store.flush().catch(() => { }), calmo: () => !Store.S.saving,
    fila: () => +Store.S.dirty || (Store.S.guardadas || []).length,
    nasce: async A => { await A.f.waitForTimeout(1500); await A.f.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); await Store.connect(FolderBackend(vacRaiz(d)), { criar: true }); }); },   /* o que "Conectar pasta" faz depois do OK em "Criar a base" */ desenha: () => render(), motivo: () => String(Store.S.error || Store.S.erroLeitura || Store.S.formato || ''), saida: '[data-troca-gravar]' },
  ordens: { rota: 'oee', titulo: 'Módulo Produção', arq: 'ordens-base.json', cria: 1, pronto: () => Store.S.mode === 'pasta' && !Store.S.saving, faz: async t => { await Ord.carregar(); const c = '2020-' + String(1 + t.charCodeAt(1) % 12).padStart(2, '0'); const f = Ord.gravar; window.__c = c; Ord.B.competencias[c] = { planta: 'PF01', marca: t, mb51: { arquivo: t + '.xlsx', em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia A' } }; Ord.comp = c; Ord.aud('MB51 importado', t);
      /* a gravação só acontece quando o teste pede: a rede falha nesta primeira */
      const be = Store.S.backend, o = be.writeSiblingSeLido; if (window.__cai) be.writeSiblingSeLido = async () => { throw new Error('rede caiu (teste)'); }; try { await f.call(Ord, c, 'importação'); } catch (e) { } finally { if (window.__cai) delete be.writeSiblingSeLido; if (be.writeSiblingSeLido !== o) be.writeSiblingSeLido = o; } },
    grava: async () => { await Ord.carregar(true); if (Ord.pend) await Ord.gravar([], 'importação').catch(() => { }); }, calmo: () => !Ord._grav, fila: () => Ord.pend ? Ord.pend.comps.length : 0, desenha: async () => { App.route = 'ordens'; await Ord.carregar(); render(); }, motivo: () => Ord.err || '', saida: '[data-od="minha"]', confirma: 1 },
  perdas: { titulo: 'Módulo Waste', arq: 'perdas-base.json', pronto: () => ST.mode === 'pasta' && !ST.busy, faz: t => { window.confirm = () => true; return commit('Comentário', opMut('comentario', { ed: false, id: null, novoId: uid(), ordem: '900', v: { tipo: 'comentário', texto: t } }), t); }, grava: () => syncNow(true), calmo: () => !ST.busy, fila: () => WF.Q.length + WF.nao.length + +(!!ST.pending && !WF.Q.length), desenha: () => { }, motivo: () => [ST.err, document.body.innerText].join(' '), saida: '#naoGrav [data-nga="meu"]' },
  portal: { titulo: 'Módulo Administração', arq: 'portal-base.json', copia: 1, pronto: () => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta' && !Store.busy, faz: async t => { window.__cop = window.__cop || []; window.downloadBlob = async (b, n) => __cop.push(n + ' ' + (b && b.text ? await b.text() : b)); await Store.commit('teste', b => { b.testeBaseId = Object.assign({}, b.testeBaseId, { [t]: 1 }); }).catch(e => { if (!/trocada por outra|identidade/.test(e.message)) throw e; }); }, grava: () => Store.sync ? Store.sync(true) : Store.save(), calmo: () => !Store.busy, fila: () => +!!Store.pending, desenha: () => { }, motivo: () => [Store.err, document.body.innerText].join(' ') },
  cad: { rota: 'portal', titulo: 'Módulo Administração', arq: 'vacutainer-cadastros.json', nasce: async A => { await A.f.waitForSelector('#cadNovoVazio', { timeout: 30000 }); await A.f.evaluate(async () => { for (const [k, v] of [['cnId', '9099'], ['cnNome', 'Pessoa Fictícia A'], ['cnS1', '482915'], ['cnS2', '482915']]) document.getElementById(k).value = v; await cadCriarInicial(); }); },
    pronto: () => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta' && !Cad.gravando, faz: async t => { Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar'; await Cad.confirmar(Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { [t]: { antes: Cad.D.parametros?.[t] ?? null, depois: t } }, motivo: null }), 'Salvo'); }, grava: async () => { Cad.mod = 0; await Cad.ler(); if (Cad.fila.length) await Cad.gravar(); }, calmo: () => !Cad.gravando, fila: () => Cad.fila.length + Cad.retidas.length, desenha: () => { }, motivo: () => [Cad.err, Cad._m, document.body.innerText].join(' '), saida: '[data-vac-troca="gravar"]' },
  gel: { titulo: 'Módulo Gestão de Gel', arq: 'fifo-base.json', pronto: () => S.mode === 'file' && FS.on && !FS.busy, faz: async t => { const ch = newCh(); ch.events.push({ id: uid(), type: 'obs', at: nowDT(), lp: '', batch: '', material: '', resp: 'Pessoa Fictícia A', text: t, blocking: false }); try { await backend.commit(ch); } catch (e) { } }, grava: () => fsRefresh().then(() => FS.pending.length ? fsFlush() : 0), calmo: () => !FS.busy, fila: () => FS.pending.length + FS.troc.length, desenha: () => render(), motivo: () => [FS.err, document.body.innerText].join(' '), saida: '[data-vac-troca="gravar"]' }
};
module.exports = { M };   /* base-id-copia usa os mesmos motores */
if (require.main === module) (async () => {
  for (const [id, m] of Object.entries(M)) {
    if (so.length && !so.includes(id)) continue;
    await duas(m.rota || id, m.titulo, async A => {
      const N = m.arq, ler = () => A.p.evaluate(n => __ler(n), N), por = d => A.p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }, [N, JSON.stringify(d)]);
      const ev = (f, x) => A.f.evaluate(([f, x]) => (0, eval)('(' + f + ')')(x), [String(f), x]);
      const ate = (f, ms = 20000) => A.f.waitForFunction(f => (0, eval)('(' + f + ')')(), String(f), { timeout: ms }).then(() => 1, () => 0);
      const assenta = async () => { await A.f.waitForTimeout(1000); await ate(m.calmo); }, grava = async () => { await ev(m.grava); await assenta(); };
      const pronto = async () => { if (!await ate(m.pronto, 60000)) throw new Error(id + ' não ficou pronto: ' + await ev(m.motivo).catch(() => '')); await ev(() => { window.confirm = () => true; }); };
      const f5 = async () => { await A.p.reload(); await A.p.waitForTimeout(300);
        await A.p.evaluate(async () => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), dir = window.fixtureDir = await root.getDirectoryHandle('00. Bases'); window.showDirectoryPicker = async () => root;
          window.__ler = async n => { for (let i = 0; ; i++) try { return JSON.parse(await (await (await dir.getFileHandle(n)).getFile()).text()); } catch (e) { if (i > 20) throw e; await new Promise(r => setTimeout(r, 50)); } }; }); A.f = await quadro(A.p, m.titulo); await A.f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); };
      const faz = async t => { const q = await ev(m.faz, t); await assenta(); return typeof q === 'string' ? q : JSON.stringify(t); }, tem = async t => JSON.stringify(await ler()).includes(t);
      const saida = async () => m.saida ? A.f.evaluate(s => { const b = document.querySelector(s); return !!b && b.getBoundingClientRect().height > 0; }, m.saida) : A.f.evaluate(() => (window.__cop || []).length);
      await pronto(); await assenta();
      if (id === 'ordens') { await ev(async () => { window.__cai = 0; }); await faz('z0'); }
      /* X e Y: duas bases sem história em comum, com o mesmo conteúdo de partida; Y nasceu depois, no mesmo lugar */
      const limpa = d => { for (const k of ['auditoria', 'auditLog', 'audit', 'events']) if (Array.isArray(d[k])) d[k] = []; return d; }, passo = d => { for (const k of ['rev', 'databaseVersion']) if (k in d) d[k] = (d[k] || 0) + 1; return d; };
      const X = passo(limpa(await ler())); X.baseId = 'base-x'; if ('revId' in X) X.revId = 'x1'; if ('saveId' in X) X.saveId = 'sx'; await por(X);
      await f5(); await pronto(); await assenta(); if (id === 'ordens') await ev(() => { Ord._x = 1; return Ord.carregar(true); });
      const Y = (d, idN) => { const y = passo(limpa(structuredClone(d))); y.baseId = idN; y.rev = 'rev' in y ? y.rev + 1 : undefined; if ('revId' in y) y.revId = 'r' + idN; if ('saveId' in y) y.saveId = 's' + idN; if ('revBy' in y) y.revBy = 'Outra pessoa'; if ('createdAt' in y) y.createdAt = '2026-12-01T00:00:00.000Z'; if ('criadoEm' in y) y.criadoEm = '2026-12-01T00:00:00.000Z'; return y; };
      // 1
      const orig = await ler();
      if (id === 'ordens') { await ev(() => { window.__cai = 1; }); await faz('a1'); await ev(() => { window.__cai = 0; }); await por(Y(orig, 'base-y')); await grava(); }
      else { await por(Y(orig, 'base-y')); }
      const t1 = id === 'ordens' ? 'a1' : await faz('zzbid1'); await grava(); await ev(m.desenha); await A.f.waitForTimeout(500);
      const e1 = { entrou: await tem(t1), fila: await ev(m.fila), saida: await saida(), id: (await ler()).baseId, motivo: (await ev(m.motivo)).slice(0, 160) };
      const guardada = e => m.copia ? e.saida > 0 : e.fila > 0 && e.saida;
      caso(!e1.entrou && guardada(e1) && e1.id === 'base-y', `${id} · 1 base recriada no mesmo lugar: a pendente não entra nela, fica guardada e a tela dá a saída`, e1);
      if (e1.entrou) return 0;   /* antes da correção: os casos seguintes partem deste */
      if (!m.copia) {
        // 2
        await f5(); await A.f.waitForTimeout(1500); if (id !== 'oee') { await pronto(); await grava(); await ev(m.desenha); await A.f.waitForTimeout(500); }
        const e2 = { entrou: await tem(t1), fila: id === 'oee' ? await A.f.waitForFunction(() => !!document.querySelector('[data-vac-pend-outra]'), null, { timeout: 30000 }).then(() => 1, () => 0) : await ev(m.fila), saida: id === 'oee' || await saida() };
        caso(!e2.entrou && e2.fila > 0 && e2.saida, `${id} · 2 depois do F5: continua sem entrar e a saída continua na tela`, e2);
        if (id === 'oee') return;   /* 3 e 4 da Produção: troca-base 11 a 15 */
        // 3
        if (id !== 'perdas') { const o3 = structuredClone(orig); await por(o3); await grava(); await ev(m.desenha); await A.f.waitForTimeout(400);   /* no Waste a recusada espera a escolha da pessoa, como hoje */
          const e3 = { entrou: await tem(t1), fila: await ev(m.fila), id: (await ler()).baseId, m: (await ev(m.motivo)).slice(0, 160) };
          caso(e3.entrou && !e3.fila && e3.id === 'base-x' && !/"_base"|"_anc"/.test(JSON.stringify(await ler())), `${id} · 3 a base original volta: a guardada grava nela, sem _base no arquivo`, e3); }
        // 4
        let t4 = t1; if (id !== 'perdas') { const o4 = await ler(); if (id === 'ordens') { await ev(() => { window.__cai = 1; }); await faz('b4'); await ev(() => { window.__cai = 0; }); t4 = 'b4'; await por(Y(o4, 'base-w')); } else { await por(Y(o4, 'base-w')); t4 = await faz('zzbid4'); } await grava(); await ev(m.desenha); await A.f.waitForTimeout(500); }
        const antes4 = await tem(t4), idAntes = (await ler()).baseId; await A.f.locator(m.saida).first().click({ timeout: 10000 }).catch(e => console.log(id + ' · clique na saída: ' + e.message.slice(0, 300)));   /* clique de verdade: botão oculto não vale */
        if (m.confirma) { await A.f.locator('.modal .btn.primary, .modal .btn.danger, .overlay .btn.primary, .overlay .btn.danger').last().click({ timeout: 5000 }).catch(() => { }); }
        await A.f.waitForTimeout(1500); await assenta(); const e4 = { antes4, entrou: await tem(t4), fila: await ev(m.fila), id: (await ler()).baseId, idAntes, m: (await ev(m.motivo)).slice(0, 160) };
        caso(!antes4 && e4.entrou && !e4.fila && e4.id === idAntes, `${id} · 4 a saída da tela grava na base de agora e a identidade dela não muda`, e4);
      }
      // 7: feita com a pasta sem gravar e a base trocada antes da volta
      if (/perdas|portal|cad|gel/.test(id)) {
        const o7 = await ler(); await ev(m.grava); await assenta(); await ev(n => { const P = FileSystemFileHandle.prototype, cw = window.__cw = P.createWritable; P.createWritable = async function (...a) { if (this.name === n) throw new DOMException('a rede caiu (teste)', 'NetworkError'); return cw.apply(this, a); }; }, N);
        const c0 = m.copia ? await saida() : 0; const t7 = await faz('zzbid7'); const f7 = await ev(m.fila); await por(Y(o7, 'base-v')); await ev(() => { FileSystemFileHandle.prototype.createWritable = __cw; }); await grava(); await ev(m.desenha); await A.f.waitForTimeout(500);
        const e7 = { f7, entrou: await tem(t7), fila: await ev(m.fila), saida: await saida() - c0, id: (await ler()).baseId };
        caso(f7 > 0 && !e7.entrou && guardada(e7) && e7.id === 'base-v', `${id} · 7 feita sem conseguir gravar e base trocada antes da volta: não entra, fica guardada e a tela dá a saída`, e7);
      }
      // 5
      { const o5 = await ler(), s5 = structuredClone(o5); delete s5.baseId; if ('rev' in s5) s5.rev++; if ('revId' in s5) s5.revId = 'semid'; await por(s5); if (id === 'ordens') await ev(() => Ord.carregar(true)); const antes = JSON.stringify(await ler()); await ev(m.faz, id === 'ordens' ? 'c5' : 'zzbid5').catch(() => { }); await assenta(); await ev(m.grava).catch(() => { }); await assenta();
        const e5 = { igual: JSON.stringify(await ler()) === antes, motivo: await ev(m.motivo) }; caso(e5.igual && /identidade \(baseId\)/.test(e5.motivo), `${id} · 5 base sem baseId: nada gravado e a tela diz o motivo`, { igual: e5.igual, motivo: e5.motivo.slice(0, 300) }); }
    }, ['A']);
    // 6
    await duas(m.rota || id, m.titulo, async A => {
      const ev = (f, x) => A.f.evaluate(([f, x]) => (0, eval)('(' + f + ')')(x), [String(f), x]), ler = () => A.p.evaluate(n => __ler(n), m.arq).catch(() => null);
      const espera = async f => { for (let i = 0; i < 60; i++) { if (await f()) return 1; await A.f.waitForTimeout(250); } return 0; };
      if (m.nasce) await m.nasce(A); await ev(() => { window.confirm = () => true; });
      await espera(() => ev(m.pronto).catch(() => 0)); await ev(m.faz, id === 'ordens' ? 'a6' : 'zzbid6a').catch(() => { }); await ev(m.grava).catch(() => { });
      await espera(async () => (await ler())?.baseId); const b1 = await ler(); await espera(() => ev(m.pronto).catch(() => 0)); await ev(m.faz, id === 'ordens' ? 'b6' : 'zzbid6b').catch(() => { }); await ev(m.grava).catch(() => { });
      const tag = id === 'ordens' ? '"b6"' : 'zzbid6b'; if (/paradas|equip|inic|linha/.test(id)) await A.f.waitForTimeout(3000); else await espera(async () => JSON.stringify(await ler()).includes(tag)); const b2 = await ler(), rv = b => b && (b.rev ?? b.databaseVersion);
      const e6 = { id1: b1 && b1.baseId, id2: b2 && b2.baseId, v: b2 && b2.schemaVersion, r: [rv(b1), rv(b2)], motivo: (await ev(m.motivo).catch(e => e.message)).slice(0, 200) };
      caso(e6.id1 && !/^demo-/.test(e6.id1) && e6.id1 === e6.id2 && rv(b2) > rv(b1), `${id} · 6 base criada pela página: nasce com baseId e a gravação seguinte o mantém`, e6);
    }, ['A'], { bases: b => { delete b[id]; } });
  }
  console.log(falhas.length ? `\n${falhas.length} VERMELHO(S)` : '\nbase-id: tudo verde'); if (falhas.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
