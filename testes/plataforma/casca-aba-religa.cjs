// CASCA-ABA-RELIGA: a página aparece antes de a casca saber que a pasta conectou. Quando só a conexão muda, a casca repõe a aba dela com
// { religou: true }: se o módulo já saiu dessa aba (atalho interno, "Ver todas"), ele fica onde está, redesenhado. Se não saiu, nada muda.
// A volta ao módulo (sem religou) continua abrindo a aba da casca. Nos oito módulos, com a mesma chamada que a casca faz. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const M = [['perdas', 'Módulo Waste'], ['gel', 'Módulo Gestão de Gel'], ['paradas', 'Módulo Paradas'], ['equip', 'Módulo Equipamentos'], ['inic', 'Módulo Iniciativas / Ações'], ['linha', 'Módulo Linha 360°'], ['oee', 'Módulo Produção'], ['portal', 'Módulo Administração']];
(async () => {
  await duas('perdas', 'Módulo Waste', async A => {
    if (process.env.CPU) await (await A.p.context().newCDPSession(A.p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU });   // CPU=6 repete com a máquina lenta
    const falhas = [];
    for (const [rota, titulo] of M) {
      await A.p.evaluate(r => { location.hash = '#/' + r; }, rota);
      const f = await quadro(A.p, titulo); await f.waitForFunction(() => vacPagina.pronto() && vacPagina.conectado(), null, { timeout: 30000 }); await A.p.waitForTimeout(700);   // a reposição da casca já passou
      const r = await f.evaluate(async () => {
        /* a casca de verdade também entrega durante o teste (a Administração avisa a aba nova e ela a repõe, ~1 s depois com a máquina lenta): aqui só valem as chamadas do teste */
        const casca = vacPagina.ir; vacPagina.ir = () => { }; try {
        const c = { from: '2026-11-01', to: '2026-11-15', turno: '' }, espera = () => new Promise(r => setTimeout(r, 120));
        const L = vacPagina.abas().map(a => a.route).filter(a => !['config', 'relatorios', 'importar'].includes(a)), atual = () => vacPagina.abaAtual ? vacPagina.abaAtual() : PAGE.id === 'oee' ? App.route : PAGE.id === 'gel' ? ui.tab : PAGE.id === 'perdas' ? document.querySelector('#nav button.on').dataset.t : App.tab;
        const muda = a => PAGE.id === 'oee' ? (App.route = a, renderNow()) : PAGE.id === 'gel' ? (ui.tab = a, render()) : PAGE.id === 'perdas' ? showTab(a) : PAGE.id === 'portal' ? App.show(a) : PAGE.id === 'paradas' ? App.go(a) : ir(a);
        const [a1, a2] = L, o = { mod: PAGE.id, a1, a2 };
        casca(a1, '', c); await espera(); o.posta = atual();
        casca(a1, '', c, { religou: true }); await espera(); o.semSair = atual();
        muda(a2); o.saiu = atual(); casca(a1, '', c, { religou: true }); await espera(); o.religou = atual();
        casca(a1, '', c, { religou: true }); await espera(); o.religou2 = atual();
        casca(a1, '', c); await espera(); o.volta = atual();
        casca('', '#aba=' + a1, c); await espera(); o.link = atual(); muda(a2); casca('', '#aba=' + a1, c, { religou: true }); await espera(); o.linkReligou = atual();
        casca(a1, '', c); await espera(); casca(a1, '', c, { religou: true }); muda(a2); await espera(); o.meio = atual();   /* a pessoa troca de aba nos 40 ms entre o pedido da casca e a reposição */
        /* a casca põe a aba que já está na tela com um campo em uso (a Produção abre assim): não redesenha, mas a aba posta é essa */
        casca(a1, '', c); await espera(); muda(a2); const campo = document.body.appendChild(document.createElement('input')); campo.focus(); o.foco = document.hasFocus() && document.activeElement === campo;
        casca(a2, '', c); await espera(); campo.remove(); muda(a1); casca(a2, '', c, { religou: true }); await espera(); o.campo = atual();
        if (PAGE.id === 'portal') { const sec = () => App.tab + ':' + Cad.ui.sec; casca('cadastros', '', c); await espera(); o.sec = sec(); Cad.ui.sec = 'usuarios'; App.show('cad'); o.sec2 = sec(); casca('cadastros', '', c, { religou: true }); await espera(); o.secReligou = sec(); casca('cadastros', '', c); await espera(); o.secVolta = sec(); }
        return o; } finally { vacPagina.ir = casca; }
      });
      try { assert.notEqual(r.saiu, r.posta, 'o módulo mudou de aba'); assert.equal(r.semSair, r.posta); assert.equal(r.religou, r.saiu, 'a conexão desfez a aba aberta no módulo'); assert.equal(r.religou2, r.saiu, 'a segunda conexão desfez a aba'); assert.equal(r.volta, r.posta, 'voltar ao módulo abre a aba da casca'); assert.equal(r.link, r.posta, 'o link abre a aba dele'); assert.equal(r.linkReligou, r.saiu, 'a conexão desfez a aba aberta depois de um link'); assert.equal(r.meio, r.saiu, 'a conexão desfez a aba aberta no meio da reposição'); assert.ok(r.foco, 'o campo do teste ficou com o foco'); assert.equal(r.campo, r.posta, 'a conexão desfez a aba aberta depois de uma entrega com campo em uso');
        if (r.sec) { assert.equal(r.sec, 'cad:inicio'); assert.equal(r.secReligou, 'cad:usuarios', 'a conexão desfez a seção da Administração'); assert.equal(r.secVolta, 'cad:inicio'); } console.log('ok ' + r.mod + ': ' + r.posta + ' → ' + r.saiu + ' fica depois da conexão'); }
      catch (e) { falhas.push(r.mod + ': ' + e.message.split('\n')[0] + ' ' + JSON.stringify(r)); }
    }
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' módulo(s):\n- ' + falhas.join('\n- '));
    console.log('ok casca-aba-religa');
  }, ['A']);
})().catch(e => { console.error(e.message); process.exit(1); });
