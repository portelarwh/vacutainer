// CASCA-ABA-RELIGA: a página aparece antes de a casca saber que a pasta conectou. Quando só a conexão muda, a casca repõe a aba dela com
// { religou: true }: se o módulo já saiu dessa aba (atalho interno, "Ver todas"), ele fica onde está, redesenhado. Se não saiu, nada muda.
// A volta ao módulo (sem religou) continua abrindo a aba da casca. Nos oito módulos, com a mesma chamada que a casca faz. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const M = [['perdas', 'Módulo Waste'], ['gel', 'Módulo Gestão de Gel'], ['paradas', 'Módulo Paradas'], ['equip', 'Módulo Equipamentos'], ['inic', 'Módulo Iniciativas / Ações'], ['linha', 'Módulo Linha 360°'], ['oee', 'Módulo Produção'], ['portal', 'Módulo Administração']];
(async () => {
  await duas('perdas', 'Módulo Waste', async A => {
    const falhas = [];
    for (const [rota, titulo] of M) {
      await A.p.evaluate(r => { location.hash = '#/' + r; }, rota);
      const f = await quadro(A.p, titulo); await f.waitForFunction(() => vacPagina.pronto() && vacPagina.conectado(), null, { timeout: 30000 }); await A.p.waitForTimeout(700);   // a reposição da casca já passou
      const r = await f.evaluate(async () => {
        const c = { from: '2026-11-01', to: '2026-11-15', turno: '' }, espera = () => new Promise(r => setTimeout(r, 120));
        const L = vacPagina.abas().map(a => a.route).filter(a => !['config', 'relatorios', 'importar'].includes(a)), atual = () => vacPagina.abaAtual ? vacPagina.abaAtual() : PAGE.id === 'oee' ? App.route : PAGE.id === 'gel' ? ui.tab : PAGE.id === 'perdas' ? document.querySelector('#nav button.on').dataset.t : App.tab;
        const muda = a => PAGE.id === 'oee' ? (App.route = a, renderNow()) : PAGE.id === 'gel' ? (ui.tab = a, render()) : PAGE.id === 'perdas' ? showTab(a) : PAGE.id === 'portal' ? App.show(a) : PAGE.id === 'paradas' ? App.go(a) : ir(a);
        const [a1, a2] = L, o = { mod: PAGE.id, a1, a2 };
        vacPagina.ir(a1, '', c); await espera(); o.posta = atual();
        vacPagina.ir(a1, '', c, { religou: true }); await espera(); o.semSair = atual();
        muda(a2); o.saiu = atual(); vacPagina.ir(a1, '', c, { religou: true }); await espera(); o.religou = atual();
        vacPagina.ir(a1, '', c, { religou: true }); await espera(); o.religou2 = atual();
        vacPagina.ir(a1, '', c); await espera(); o.volta = atual(); return o;
      });
      try { assert.notEqual(r.saiu, r.posta, 'o módulo mudou de aba'); assert.equal(r.semSair, r.posta); assert.equal(r.religou, r.saiu, 'a conexão desfez a aba aberta no módulo'); assert.equal(r.religou2, r.saiu, 'a segunda conexão desfez a aba'); assert.equal(r.volta, r.posta, 'voltar ao módulo abre a aba da casca'); console.log('ok ' + r.mod + ': ' + r.posta + ' → ' + r.saiu + ' fica depois da conexão'); }
      catch (e) { falhas.push(r.mod + ': ' + e.message.split('\n')[0] + ' ' + JSON.stringify(r)); }
    }
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' módulo(s):\n- ' + falhas.join('\n- '));
    console.log('ok casca-aba-religa');
  }, ['A']);
})().catch(e => { console.error(e.message); process.exit(1); });
