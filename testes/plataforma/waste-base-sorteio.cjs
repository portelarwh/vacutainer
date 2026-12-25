// Waste, WASTE-BASE-INTEIRA, teste sorteado (sementes fixas): duas abas do computador A e a estação B na mesma pasta, com F5, escrita que falha, pasta fora do ar, navegador sem
// espaço, troca de pasta, Restaurar e comentário. Regras, conferidas a cada passo:
// 1. o que está na pasta só sai dela por um Restaurar de quem já tinha lido aquilo na hora de restaurar (nunca por uma cópia velha);
// 2. o que a pessoa fez e não está na pasta está na fila ou na tela de alguma aba, em arquivo baixado ou num aviso.
// Uso: node waste-base-sorteio.cjs [semente inicial] [quantas] [passos]. Dados fictícios.
const assert = require('assert/strict'), fs = require('fs'), duas = require('./duas-estacoes.cjs'), { fim, caso, prep, pasta, espera } = require('./waste-fila-aux.cjs');
// sem argumentos: as sementes que reprovavam na versão anterior (cópia velha por cima da pasta ou restauração perdida calada) e uma comum
const SEM = process.argv[2] ? Array.from({ length: +process.argv[3] || 8 }, (_, i) => +process.argv[2] + i) : [1, 8, 29, 33, 35, 42, 52, 55], NP = +process.argv[4] || 20;
const sorteio = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const COM = .1, REST = .3, SINC = .5, CAI = .65, FORA = .72, VOLTA = .8, COTA = .84, F5 = .9;   // um valor dentro da faixa de cada ação
const RESTAURA = 'Base restaurada de cópia', PASTAS = ['Somente-Ficticio', 'Waste-Sorteio'];
(async () => {
  await duas('perdas', 'Módulo Waste', async (A1, A2, B) => {
    const E = [A1, A2, B], nomes = ['A1', 'A2', 'B'], arq = [];   // arq: textos baixados e avisos de todas as páginas
    const leEm = n => B.p.evaluate(async n => { for (let i = 0; ; i++) try { return await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(n)).getDirectoryHandle('00. Bases')).getFileHandle('perdas-base.json')).getFile()).text(); } catch (e) { if (i > 100) throw e; await new Promise(r => setTimeout(r, 30)); } }, n).then(JSON.parse);
    const poeEm = (n, d) => B.p.evaluate(async ([n, t]) => { const w = await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(n)).getDirectoryHandle('00. Bases')).getFileHandle('perdas-base.json', { create: true })).createWritable(); await w.write(t); await w.close(); }, [n, JSON.stringify(d)]);
    const arma = async x => { await prep(x, true); await x.f.evaluate(() => {
      window.__viu = {}; const c0 = commit; window.__c0 = c0;
      // o que a página tinha lido no instante em que a restauração foi aplicada (a última aplicação vale)
      commit = (l, f, d, ...r) => c0(l, l === RESTAURA ? Object.assign(b => { const v = b.comments.map(c => c.ordem); f(b); __viu[d] = v; }, f) : f, d, ...r);
      window.__rest = (bk, nome, tela) => tela ? restoreBase(JSON.parse(bk), nome) : ST.pending ? 'recusado' : commit(RESTAURA, b => { const keep = b.rev, n = fixBase(JSON.parse(bk)); for (const k in n) b[k] = n[k]; b.rev = keep; }, nome);   // a tela recusa Restaurar com alteração pendente: o caminho direto também
      const P = FileSystemFileHandle.prototype, cw = P.createWritable, s = IDB.set.bind(IDB), esp = WF.fila().espelhar;
      window.__cai = onde => { P.createWritable = async function (...a) { const w = await cw.apply(this, a); if (this.name !== BASE_FN) return w; const e = () => Promise.reject(new DOMException('a rede caiu (teste)', 'NetworkError'));
        return { write: t => onde === 'antes' ? w.abort().then(e) : w.write(t), abort: () => w.abort().catch(() => {}), close: async () => { if (onde === 'depois') await w.close(); else await w.abort(); return e(); } }; }; };
      window.__sara = () => { P.createWritable = cw; };
      window.__cota = v => { IDB.set = v ? async (k, x) => k === 'base' || (x && x.base) || (v === 2 && /^nao:/.test(k)) ? false : s(k, x) : s; WF.fila().espelhar = v ? async () => false : esp; };
      window.__tudo = async () => ({ viu: __viu, dl: __dl.splice(0).map(x => JSON.stringify(x.o)), av: __av.splice(0), faixa: ['#sumiu', '#naoGrav'].map(q => (document.querySelector(q) || {}).innerText || '').join(' '), fila: JSON.stringify([WF.Q, WF.nao.map(y => y.op)]), tela: ST.pending ? JSON.stringify([B.comments, B.audit]) : '' }); }); };
    for (const x of E) { x.p.on('download', async d => { try { arq.push(fs.readFileSync(await d.path(), 'utf8')); } catch (e) { } }); await arma(x); }
    await B.f.evaluate(async c => { await eval(c); }, pasta(PASTAS[1]));
    const orig = await leEm(PASTAS[0]); orig.comments = []; orig.audit = [{ t: '2026-11-01T10:00:00.000Z', u: 'Outra', uid: '1', a: 'Causas', d: '' }];
    const conecta = (x, i) => x.f.evaluate(async n => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n); if (await connectDir(d).catch(e => { if (e.name !== 'VacAbaBloqueada') throw e; })) await IDB.set('dir', d); }, PASTAS[i]);
    const f5 = async x => { await x.p.reload(); await x.p.evaluate(() => { location.hash = '#/perdas'; }); x.f = await require('./quadro-pronto.cjs')(x.p, 'Módulo Waste'); await x.f.waitForFunction(() => window.vacPagina && vacPagina.pronto(), null, { timeout: 60000 }); await x.f.waitForFunction(() => ST.dir, null, { timeout: 5000 }).catch(() => {});   /* com outra aba pendente, a página abre sem conectar */ await arma(x); };
    let serie = 0;
    const roda = async semente => { for (const x of E) if (!await x.f.evaluate(() => typeof __tudo).then(t => t === 'function', () => false)) await f5(x);
      const R = sorteio(semente), um = L => L[Math.floor(R() * L.length)], log = [], viu = {}; let trecho = []; const copias = [], vistos = [new Map(), new Map()], ruim = e => { e.message += log.length && !e.message.includes(log[0]) ? '\n' + log.join('\n') : ''; throw e; }, restNaPasta = [new Set(), new Set()], feitos = new Map(), id = semente + 'x' + (++serie);
      for (const n of PASTAS) await poeEm(n, { ...orig, rev: 100 + serie * 1000, updatedAt: 'z' + n + id, comments: [{ id: 'c' + n + id, ordem: 'ini' + n + id, tipo: 'comentário', texto: 'x', user: 'Outra', data: '2026-11-01T10:00:00.000Z', ativo: true }] });
      for (const x of E) await x.f.evaluate(async () => { closeModals(); __on(); __sara(); __cota(0); WF.Q = []; await WF.salvar(); await WF.tiraNao(WF.nao.map(y => y.op.qid)); ST.pending = false; ST.mod = 0; for (const k of ['confirmadas', 'sumiu', 'descartadas']) await IDB.set(k, []); await IDB.set('pending', { p: false }); document.querySelectorAll('#sumiu,#naoGrav').forEach(e => e.remove()); });
      for (const x of E) { await conecta(x, 0); await x.f.evaluate(() => __tudo()); } arq.length = 0; const passou = [];
      const junta = async () => { const L = []; for (const x of E) { const t = await x.f.evaluate(() => __tudo()); Object.assign(viu, t.viu); arq.push(...t.dl); passou.push(...t.av, t.faixa); L.push(t.fila + t.tela); } return L.join(' '); };
      const confere = async passo => { const agora = await junta();
        for (const i of [0, 1]) { const d = await leEm(PASTAS[i]), tem = new Set(d.comments.map(c => c.ordem)); copias.push(JSON.stringify(d)); for (const a of d.audit) if (a.a === RESTAURA) restNaPasta[i].add(a.d);
          for (const o of tem) vistos[i].set(o, 1);
          for (const o of vistos[i].keys()) if (!tem.has(o) && ![...restNaPasta[i]].some(r => (viu[r] || []).includes(o))) assert.fail(`${o} saiu da pasta ${i + 1} sem ninguém restaurar por cima dele sabendo (passo ${passo})\n${log.join('\n')}`); }
        for (const [o, k] of feitos) { if (k === 'c' ? vistos.some(v => v.has(o)) : restNaPasta.some(r => r.has(o))) { feitos.delete(o); continue; } if (agora.includes(o) || arq.some(t => t.includes(o)) || passou.some(t => t.includes(o))) continue;
          assert.fail(`${o} sumiu calado: não está na pasta, na fila, em arquivo nem em aviso (passo ${passo})\n${log.join('\n')}`); } };
      const faz = async (x, nome, k, fn) => { const r = await x.f.evaluate(fn[0], fn[1]).then(v => v, e => String(e.message)); const ok = r === undefined || r === true || r === 'feito'; log.push('   ' + nome + (ok ? '' : ' (não fez: ' + String(r).slice(0, 80) + ')')); if (ok) feitos.set(nome, k); };
      try { await confere(0);
      for (let i = 1; i <= NP; i++) { 
        /* às vezes sorteia o trecho perigoso inteiro, com cada parte opcional: B grava, A lê (ou não), a gravação de A falha, A restaura ou comenta, B grava de novo, F5 */
        if (!trecho.length && R() < .2) { const a = R() < .6 ? 0 : 1, o = 1 - a, c = p => R() < p; trecho = [c(.4) && [a, COTA], [2, COM], c(.6) && [a, SINC], c(.5) && [o, SINC], [a, c(.5) ? CAI : FORA], [a, c(.7) ? REST : COM], c(.3) && [2, COM], c(.3) && [a, VOLTA], [a, F5], c(.5) && [o, SINC]].filter(Boolean); }
        const t0 = trecho.shift(), q = t0 ? t0[1] : R(), ix = t0 ? t0[0] : R() < (q < .27 ? .5 : .12) ? 2 : R() < .7 ? 0 : 1, x = E[ix]; let n = nomes[ix] + ': ', t;   // B quase só comenta; as falhas ficam mais em A
        if (q < .27) { t = `com${id}n${i}.`; log.push(n + 'comentário'); await faz(x, t, 'c', [async o => { await __com(o, 'texto ' + o); if (!B.comments.some(c => c.ordem === o) && !WF.Q.some(z => z.a.ordem === o)) return 'recusado'; }, t]); }
        else if (q < .44) { t = `res${id}n${i}.`; const bk = um(copias.slice(-8)), tela = R() < .6; log.push(n + 'Restaurar' + (tela ? ' (tela)' : '')); await faz(x, t, 'r', [async ([bk, o, tela]) => { const r = await __rest(bk, o, tela); if (r === 'recusado') return r; if (tela && !r && !B.audit.some(a => a.d === o)) return 'recusado'; }, [bk, t, tela]]); }
        else if (q < .60) { log.push(n + 'sincroniza'); await x.f.evaluate(() => syncNow(true).catch(() => {})); }
        else if (q < .70) { const o = um(['antes', 'fechar', 'depois']); log.push(n + 'a escrita passa a falhar (' + o + ')'); await x.f.evaluate(o => __cai(o), o); }
        else if (q < .75) { log.push(n + 'pasta fora do ar'); await x.f.evaluate(() => __off()); }
        else if (q < .82) { log.push(n + 'a pasta volta'); await x.f.evaluate(() => { __sara(); __on(); return syncNow(true).catch(() => {}); }); }
        else if (q < .87) { const v = t0 || R() < .7 ? 1 : 0; log.push(n + (v ? 'sem espaço' : 'com espaço')); await x.f.evaluate(v => __cota(v), v); }
        else if (q < .95) { await junta(); log.push(n + 'F5'); await f5(x); }
        else { const p = um([0, 1]); log.push(n + 'conecta a pasta ' + (p + 1)); await conecta(x, p); }
        await confere(i); }
      // no fim tudo volta: nada fica preso nem some
      log.push('fim'); for (const x of E) { await x.f.evaluate(() => { __sara(); __on(); __cota(0); }); } for (let k = 0; k < 2; k++) for (const x of E) if (!await x.f.evaluate(() => !!ST.dir)) await conecta(x, 0);
      for (let k = 0; k < 2; k++) for (const x of E) await x.f.evaluate(() => syncNow(true).catch(() => {})); await confere('fim');
      if (process.env.VER) console.log(log.join('\n')); assert.deepEqual(E.flatMap(x => x.erros), []); } catch (e) { ruim(e); }
    };
    for (const s of SEM) await caso('semente ' + s + ' (' + NP + ' passos)', () => roda(s));
  }, ['A', 'A', 'B']);
  fim('waste-base-sorteio');
})().catch(e => { console.error(e.message); process.exit(1); });
