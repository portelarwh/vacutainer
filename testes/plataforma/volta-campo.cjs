// VOLTA-CAMPO (01/01/2027) · a gravação que outra estação cobriu volta sozinha, mas só se o campo que ela mudou continua, na pasta, com o valor de antes dela.
// Se a outra pessoa já mudou o mesmo campo, fica o dela e quem foi coberto é avisado. Antes, a alteração velha voltava por cima da nova, sem aviso.
// Ensaio de laço: duas estações abertas, com gravações cobertas dos dois lados (no mesmo campo e em campos diferentes), terminam paradas e iguais.
// Duas estações, pasta fictícia (OPFS), dados fictícios. Uso: node volta-campo.cjs [inic|equip|paradas|linha|portal]
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), so = process.argv[2], falhas = [];
const M = {
  inic: { t: 'Módulo Iniciativas / Ações', arq: 'iniciativas-base.json', cria: id => ({ k: 'nova', a: { id, titulo: 'Ação fictícia ' + id, descricao: '', proximosPassos: '', status: 'a fazer', prioridade: 'media', responsavel: '', apoios: [], prazo: null, prazoOriginal: null, criadaEm: '2026-11-15T12:00:00Z', criadaPor: 't', origem: { tipo: 'manual' }, vinculos: [] } }),
    um: (id, v) => ({ k: 'campos', ac: id, f: { descricao: v }, ev: { tipo: 'edição', para: '' } }), dois: (id, v) => ({ k: 'campos', ac: id, f: { proximosPassos: v }, ev: { tipo: 'edição', para: '' } }), le: (b, id) => { const a = b.acoes.find(x => x.id === id); return [a.descricao, a.proximosPassos]; } },
  equip: { t: 'Módulo Equipamentos', arq: 'equipamentos-base.json', cria: id => ({ k: 'os', it: { id, equipamento: 'EQ-FICT', titulo: 'OS fictícia', descricao: '', sapNota: '', tipo: 'corretiva', prioridade: 'media', responsavel: '', responsavelId: '', programadaPara: null, status: 'aberta', origem: { tipo: 'manual' }, criadaEm: '2026-11-15T12:00:00Z', criadaPor: '', apontamentos: [] } }),
    um: (id, v) => ({ k: 'osc', ac: id, f: { descricao: v }, ev: { tipo: 'edição' } }), dois: (id, v) => ({ k: 'osc', ac: id, f: { sapNota: v }, ev: { tipo: 'edição' } }), le: (b, id) => { const a = b.os.find(x => x.id === id); return [a.descricao, a.sapNota]; } },
  paradas: { t: 'Módulo Paradas', arq: 'paradas-base.json', cria: id => ({ k: 'mapf', c: 'tecnico', id, f: { acao: 'x' } }),
    um: (id, v) => ({ k: 'mapf', c: 'tecnico', id, f: { causa: v } }), dois: (id, v) => ({ k: 'mapf', c: 'tecnico', id, f: { componente: v } }), le: (b, id) => { const a = b.tecnico[id] || {}; return [a.causa || '', a.componente || '']; } },
  linha: { t: 'Módulo Linha 360°', arq: 'linha360-base.json', cria: id => ({ k: 'chk', it: { id, titulo: 'Item fictício', ponto: null, posto: null, frequencia: 'turno', ativo: true } }),
    um: (id, v) => ({ k: 'chk', it: { id, titulo: v } }), dois: (id, v) => ({ k: 'chk', it: { id, frequencia: v } }), le: (b, id) => { const a = b.checklists.find(x => x.id === id); return [a.titulo, a.frequencia]; } },
  portal: { t: 'Módulo Administração', arq: 'portal-base.json', adm: 1, le: (b, id) => { const i = b.reunioes['2026-11-14|dia'].itens.find(x => x.id === id); return [i.decisao || '', i.obs || '']; } },
};
const igual = async (fn, alvo, nome, ms = 30000) => { let v; for (const t = Date.now(); Date.now() - t < ms; await new Promise(r => setTimeout(r, 200))) { v = await fn(); if (JSON.stringify(v) === JSON.stringify(alvo)) return; } assert.deepEqual(v, alvo, nome); };
(async () => {
  for (const [id, m] of Object.entries(M)) {
    if (so && so !== id) continue;
    await duas(id, m.t, async (A, B) => {
      const base = () => A.p.evaluate(n => __ler(n), m.arq), val = async r => m.le(await base(), r);
      const pronto = X => X.f.waitForFunction(adm => adm ? Store.mode === 'pasta' && !Store.pending && !Store.emCurso : Store.dir && Store.perm && !Store.saving && !Store.queue.length, m.adm, { timeout: 60000 });
      const rele = X => X.f.evaluate(adm => adm ? Store.sync(true) : Store.reload().then(() => typeof topo === 'function' && topo()), m.adm);
      /* grava sem esperar o fim (a estação presa espera __solta) */
      const poe = (X, qual, r, v) => m.adm ? X.f.evaluate(([q, r, v]) => { void (q === 'cria' ? reuGravarEm('Item ' + r, R => { R.itens.push({ id: r, txt: 'Item ' + r, decisao: '', obs: '' }); }) : reuGravarEm('Reunião ' + r + ' ' + v, R => { R.itens.find(x => x.id === r)[q === 'um' ? 'decisao' : 'obs'] = v; })); }, [qual, r, v]) : X.f.evaluate(o => { Store.commit(o); clearTimeout(Store.t); void Store.save(); }, m[qual](r, v));
      const grava = async (X, ...x) => { await poe(X, ...x); await pronto(X); };
      const faixa = X => X.f.evaluate(() => [...document.querySelectorAll('#vacNaoVoltou,#sumiu,[data-velha]')].map(x => x.innerText).join(' | ') || document.querySelector('#main,main').innerText.slice(0, 1500));
      const tudo = async nome => { console.log('ok    ' + id + ' · ' + nome); }, caso = async (nome, fn) => { try { await fn(); await tudo(nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + id + ' · ' + nome + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); } };
      for (const X of [A, B]) { await pronto(X); await X.f.evaluate(arq => {
        if (typeof reuGravar === 'function') window.reuGravarEm = (t, f) => { App.show('reuniao'); Reu.dia = '2026-11-14'; Reu.rec = 'dia'; return reuGravar(t, f); };
        window.__prende = () => { const P = FileSystemFileHandle.prototype, cw = P.createWritable; window.__preso = false; P.createWritable = async function (...a) { const w = await cw.apply(this, a); if (this.name !== arq) return w; P.createWritable = cw; const c = w.close.bind(w); w.close = async () => { window.__preso = true; await new Promise(r => { window.__solta = r; }); return c(); }; return w; }; }; }, m.arq); }
      /* Y confere e segura o fechamento; X grava e confirma; Y fecha por cima: a de X sai do arquivo */
      const cobre = async (X, x, Y, y) => { await Y.f.evaluate(() => __prende()); await poe(Y, ...y); await Y.f.waitForFunction(() => window.__preso, null, { timeout: 20000 }); await grava(X, ...x); await Y.f.evaluate(() => __solta()); await pronto(Y); };
      const cria = async (...L) => { for (const r of L) await grava(A, 'cria', r); await rele(B); };
      await caso('outra pessoa já mudou o mesmo campo: fica o dela, e a pessoa coberta é avisada', async () => {
        await cria('V1', 'V2'); await cobre(A, ['um', 'V1', 'Texto velho da A'], B, ['um', 'V2', 'outro']); await grava(B, 'um', 'V1', 'Texto novo da B');
        await rele(A); await pronto(A); for (let i = 0; i < 5; i++) { await A.p.waitForTimeout(600); await rele(i % 2 ? B : A); } assert.deepEqual([(await val('V1'))[0], (await val('V2'))[0]], ['Texto novo da B', 'outro']);
        assert.match(await faixa(A), /Texto velho da A|outra estação|outra pessoa|sobrepos/i); if (['inic', 'equip', 'paradas'].includes(id)) { assert.match(await faixa(A), /Texto velho da A" não voltou; ficou "Texto novo da B/); await A.f.click('[data-vac-naovoltou]'); await rele(A); assert.equal(await A.f.locator('#vacNaoVoltou').count(), 0); } });
      await caso('outra pessoa mudou outro campo do mesmo registro: a coberta volta e os dois ficam', async () => {
        await cria('V3', 'V4'); await cobre(A, ['um', 'V3', 'Um da A'], B, ['um', 'V4', 'outro']); await grava(B, 'dois', 'V3', 'Dois da B'); await rele(A); await igual(() => val('V3'), ['Um da A', 'Dois da B'], 'a coberta não voltou'); await pronto(A); });
      await caso('ensaio de laço: cobertas dos dois lados terminam paradas e iguais', async () => {
        await cria('L1', 'L2', 'L3'); for (let i = 0; i < 3; i++) for (const [X, Y] of [[A, B], [B, A]]) { const n = X.nome + i; await cobre(X, ['um', 'L1', 'Um ' + n], Y, ['dois', 'L1', 'Dois ' + Y.nome + i]); await cobre(X, ['um', 'L2', 'L2 ' + n], Y, ['um', 'L2', 'L2 ' + Y.nome + i]); await grava(Y, 'um', 'L3', 'L3 ' + n); await rele(X); }
        for (let i = 0; i < 4; i++) for (const X of [A, B]) { await rele(X); await pronto(X); await X.p.waitForTimeout(300); }
        const marca = async () => { const b = await base(); return [b.rev, b.revId || '', JSON.stringify(['L1', 'L2', 'L3'].map(r => m.le(b, r)))]; }, um = await marca(); for (let i = 0; i < 6; i++) { await rele(i % 2 ? A : B); await A.p.waitForTimeout(700); }
        assert.deepEqual(await marca(), um, 'as estações continuam gravando uma por cima da outra'); const tela = X => X.f.evaluate(adm => JSON.stringify(adm ? Store.B.reunioes['2026-11-14|dia'].itens : [Store.data.acoes, Store.data.os, Store.data.tecnico, Store.data.checklists]), m.adm); assert.equal(await tela(A), await tela(B), 'as telas terminam diferentes'); });
      assert.deepEqual([A.erros, B.erros], [[], []]);
    });
  }
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok VOLTA-CAMPO');
})().catch(e => { console.error(e.message.slice(0, 900)); process.exit(1); });
