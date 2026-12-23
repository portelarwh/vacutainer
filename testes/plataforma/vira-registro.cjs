// VIRA-DIGITA, segunda parte: o texto digitado e não salvo num registro nunca vai para outro. Mesmo campo (mesmo id ou nome), vazio nos dois registros. Em cada página:
//  1. digita em A, a pessoa abre B, o período muda e a casca reabre a aba: B continua vazio;
//  2. digita em A e a própria virada troca a tela para B (o pior caso: o redesenho encontra o mesmo campo, com o mesmo valor antigo): B continua vazio;
//  3. o texto não aparece em nenhuma base da pasta. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = []; let dia = 15;
const BASES = ['portal-base.json', 'oee-vacutainer-base.json', 'perdas-base.json', 'fifo-base.json', 'paradas-base.json', 'equipamentos-base.json', 'iniciativas-base.json', 'linha360-base.json', 'vacutainer-cadastros.json'];
/* ids(): dois registros com o campo vazio · abre(id): como a página abre · troca(id): só muda a escolha, sem desenhar (null = a janela não é redesenhada na virada) */
const CASOS = [
  { mod: 'linha', tit: 'Módulo Linha 360°', aba: 'pessoas', nome: 'Linha 360°, Pessoas: observação de outro posto', campo: '#fPosto [name="nota"]', ids: () => postos().filter(p => !p.nota).map(p => p.id).slice(0, 2), abre: id => { App.posto = id; if (App.tab === 'pessoas') render(); else ir('pessoas'); }, troca: id => { App.posto = id; } },
  { mod: 'linha', tit: 'Módulo Linha 360°', aba: 'form', nome: 'Linha 360°, Formulários A4: observação de um formulário novo', campo: '#fmObs', ids: () => ['A', 'B'], abre: id => { if (App.tab !== 'form') ir('form'); App.fm.d = fmNovo(); App.fm.d.titulo = 'Formulário ' + id; App.fm.sujo = false; render(); }, troca: id => { App.fm.d = fmNovo(); App.fm.d.titulo = 'Formulário ' + id; } },
  { mod: 'equip', tit: 'Módulo Equipamentos', aba: 'os', nome: 'Equipamentos, OS: apontamento de outra OS', campo: '#apNovo', ids: () => Store.data.os.slice(0, 2).map(o => o.id), abre: id => { App.f.st = ''; App.osSel = id; if (App.tab === 'os') render(); else ir('os'); }, troca: id => { App.osSel = id; } },
  { mod: 'inic', tit: 'Módulo Iniciativas / Ações', aba: 'acoes', nome: 'Iniciativas, Ações: comentário de outra ação', campo: '#coNovo', ids: () => Store.data.acoes.slice(0, 2).map(o => o.id), abre: id => { App.sel = id; if (App.tab === 'acoes') render(); else ir('acoes'); }, troca: id => { App.sel = id; } },
  { mod: 'paradas', tit: 'Módulo Paradas', aba: 'eventos', nome: 'Paradas: causa de outra parada', campo: '#tCausa', ids: () => eventosTodos().filter(e => !(e.tecnico || {}).causa).slice(0, 2).map(e => e.id), abre: id => { [...document.querySelectorAll('[role="dialog"] button')].filter(b => b.textContent.trim() === '✕').forEach(b => b.click()); abrirEvento(id); }, troca: null },
  { mod: 'perdas', tit: 'Módulo Waste', aba: 'painel', nome: 'Waste: comentário de outra ordem', campo: '#cmTxt', prepara: () => commit('Ordem fictícia de teste', b => { const o = b.rows[0].ordem; b.rows.push(...b.rows.filter(r => r.ordem === o).map(r => ({ ...r, id: r.id ? r.id + '-b' : undefined, ordem: '555000777' }))); }), ids: () => buildExports().porOrdem.slice(0, 2).map(o => o.ordem), abre: o => { closeModals(); openOrder(o); commentForm(o, ''); }, troca: null },
  { mod: 'gel', tit: 'Módulo Gestão de Gel', aba: 'sim', nome: 'Gel, Simulador: lote de outro planejamento', campo: id => `[data-pcplot="${id}"]`, prepara: () => pcpSave({ lots: [...pcpCfg().lots, ...['pl-a', 'pl-b'].map(id => ({ id, cat: '', size: 250000, lot: '', ord: '', start: '', startFixed: false, done: false, createdAt: todayISO() }))] }), ids: () => ['pl-a', 'pl-b'], abre: () => { document.activeElement.blur(); ui.tab = 'sim'; render(); document.querySelectorAll('#panel details').forEach(d => { d.open = true; }); }, troca: null },
  { mod: 'portal', tit: 'Módulo Administração', aba: 'reuniao', nome: 'Administração, Reunião diária: pauta de outro dia', campo: '#rNovo', ids: () => ['2026-11-12', '2026-11-13'], abre: d => { Reu.dia = d; App.show('reuniao'); }, troca: d => { Reu.dia = d; } },
  { mod: 'portal', tit: 'Módulo Administração', aba: 'reuniao', nome: 'Administração, Reunião diária: pauta de outro turno do mesmo dia', campo: '#rNovo', ids: () => ['T1', 'T2'], abre: t => { Reu.dia = '2026-11-14'; Reu.rec = t; App.show('reuniao'); }, troca: t => { Reu.rec = t; } },
];
(async () => {
  const so = process.argv[2] ? CASOS.filter(c => c.mod === process.argv[2]) : CASOS;
  for (const mod of [...new Set(so.map(c => c.mod))]) await duas(mod, CASOS.find(c => c.mod === mod).tit, async A => {
    await A.p.waitForTimeout(3500);   /* a casca ainda repõe a aba dela logo depois de conectar */
    const espera = ms => A.p.waitForTimeout(ms), vira = () => { dia++; return A.f.evaluate(d => vacPagina.periodo({ from: '2026-11-01', to: d, turno: '' }, ''), new Date(Date.UTC(2026, 10, dia)).toISOString().slice(0, 10)); };
    for (const c of so.filter(c => c.mod === mod)) try {
      if (c.prepara) { await A.f.evaluate(c.prepara); await espera(1500); }
      const [a, b] = await A.f.evaluate(c.ids), sel = id => typeof c.campo === 'function' ? c.campo(id) : c.campo, vb = () => A.f.locator(sel(b)).inputValue(); assert.ok(a && b && a !== b, 'precisa de dois registros');
      const digita = async t => { await A.f.evaluate(c.abre, a); await espera(500); assert.equal(await A.f.locator(sel(a)).inputValue(), '', 'A começa vazio'); await A.f.locator(sel(a)).focus(); await A.p.keyboard.type(t); await A.f.evaluate(() => document.activeElement.blur()); await espera(500); };
      await digita('TEXTO-DE-A-1'); await A.f.evaluate(c.abre, b); await espera(300); assert.equal(await vb(), '', 'ao abrir B'); await vira(); await espera(200); assert.equal(await vb(), '', 'B depois da virada'); await A.f.evaluate(t => vacPagina.ir(t, ''), c.aba); await espera(500); if (await A.f.locator(sel(b)).count()) assert.equal(await vb(), '', 'B depois de a casca reabrir a aba'); await vira(); if (await A.f.locator(sel(b)).count()) assert.equal(await vb(), '', 'B na segunda virada');
      if (c.troca) {
        await digita('TEXTO-DE-A-2'); await A.f.evaluate(([mod, troca, b]) => { const f = eval('(' + troca + ')'); if (mod === 'portal') { const o = App.render; App.render = function () { f(b); App.render = o; return o.apply(this, arguments); }; } else { const o = render; render = function () { f(b); render = o; return o.apply(this, arguments); }; } }, [mod, String(c.troca), b]);
        await vira(); await espera(200); assert.equal(await vb(), '', 'a virada trocou para B e levou o texto de A'); await vira(); await espera(200); assert.equal(await vb(), '', 'B na virada seguinte');
      }
      await espera(1200); const tudo = await A.p.evaluate(async L => { const o = []; for (const n of L) try { if (JSON.stringify(await __ler(n)).includes('TEXTO-DE-A')) o.push(n); } catch (e) { } return o; }, BASES); assert.deepEqual(tudo.filter(n => c.mod !== 'gel'), [], 'o texto foi gravado');
      if (c.mod === 'gel') assert.equal((JSON.stringify((await A.p.evaluate(() => __ler('fifo-base.json')))).match(/TEXTO-DE-A/g) || []).length <= 1, true, 'gel: só o próprio lote A pode ter o texto (grava ao sair do campo)');
      console.log('ok ' + c.nome);
    } catch (e) { falhas.push(c.nome); console.error('FALHA ' + c.nome + ': ' + e.message.slice(0, 500)); }
    if (A.erros.length) { falhas.push(mod + ' erros'); console.error(mod, A.erros); }
  }, ['A']);
  if (falhas.length) process.exitCode = 1; else console.log('ok vira-registro');
})().catch(e => { console.error(e); process.exitCode = 1; });
