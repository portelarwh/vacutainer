// AJUSTES (entrega 24, 01/01/2027) na plataforma. Demonstração, dados fictícios, cliques reais.
//  1. reunião: a foto guarda que o dia era parcial (campo aditivo) e mostra; dia completo não ganha o campo;
//  2. Rever lançamento: quem fecha turnos edita e exclui a parada, com auditoria e origem; sem essa permissão não há botão e a ação recusa; turno fechado recusa;
//  3. Excel da Produção: código do turno e da máquina em colunas no fim, as antigas no mesmo lugar;
//  4. limpeza concluída sugere OS do NOK e parada 203; nada grava sem confirmar; a mesma origem nunca vira duas; sem permissão recusa;
//  5. equipe da limpeza pelo cadastro do turno; 6. Projetos cita o PENDENCIAS.md; 7. alvos de toque de 44 px no tablet, sem mudar o computador.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), pronto = require('./quadro-pronto.cjs');
const ok = m => console.log('ok ' + m), so = process.argv[2];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [];
    const abre = async (rota, titulo, o = {}) => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', ...o }), page = await ctx.newPage(); page.on('pageerror', e => erros.push(rota + ': ' + e.message));
      const dlg = []; page.dlg = dlg; page.aceita = true; page.on('dialog', d => { dlg.push(d.message()); page.aceita ? d.accept() : d.dismiss(); });
      await page.clock.setFixedTime(new Date('2026-11-19T10:00:00-03:00')); await page.goto(base + '?demo=1#/' + rota); return { ctx, page, f: await pronto(page, titulo) }; };
    const casos = {
      async reuniao() {
        const { ctx, page, f } = await abre('portal', 'Módulo Administração');
        await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && MOD.data && MOD.data.paradas);
        const foto = geradoEm => f.evaluate(async g => { const ev = { dia: '2026-11-19', turno: 'T1', classe: 'quebra', minutos: 10, ocorrencias: 1, equipamento: 'EQ03', codigo: 'X' };
          MOD.data.paradas = { ex: { geradoEm: g, eventos: [ev], eventosCobertura: { de: '2026-11-01', ate: '2026-11-19', cortado: false } } }; if (MOD.data.oee && MOD.data.oee.ex) MOD.data.oee = null;
          Reu.dia = '2026-11-19'; Reu.rec = 'dia'; const m = document.createElement('div'); document.querySelectorAll('.prova').forEach(x => x.remove()); m.className = 'prova'; document.body.append(m); viewReuniao(m); document.querySelector('#rFoto').click(); await new Promise(r => setTimeout(r, 900));
          viewReuniao(m); const x = (Store.B.reunioes || {})['2026-11-19|dia']; return { foto: x && x.foto, tela: (document.querySelector('#rFotoParcial') || {}).textContent || '' }; }, geradoEm);
        const cedo = await foto('2026-11-19T09:30:00'); assert.deepEqual(cedo.foto.parcial, ['Paradas: resumo do Paradas das 09:30']); assert.match(cedo.tela, /Dia parcial/); assert.equal(cedo.foto.k.length, 6, 'os seis números continuam');
        const tarde = await foto('2026-11-20T09:30:00'); assert.equal('parcial' in tarde.foto, false, 'dia completo: sem campo'); assert.equal(tarde.tela, '');
        ok('1 foto da reunião guarda o dia parcial, com o motivo'); await ctx.close();
      },
      async rever() {
        const { ctx, page, f } = await abre('oee', 'Módulo Produção');
        await f.waitForFunction(() => typeof SrvUI !== 'undefined' && Store.S.db && Store.S.db.productionDays.length);
        const alvo = await f.evaluate(() => { const d = db().productionDays.filter(x => !x.deleted && x.events.some(e => !e.deleted && !e.abono && e.nivel !== 'dia' && e.start != null)).pop(); d.status = 'em lançamento'; d.shifts.forEach(p => { p.status = 'aberto'; }); const e = d.events.find(x => !x.deleted && !x.abono && x.nivel !== 'dia' && x.start != null); return { dia: d.id, ev: e.id, n: d.events.length }; });
        const abrir = () => f.evaluate(id => { document.querySelectorAll('.overlay').forEach(x => x.remove()); SrvUI.reviewModal(db().productionDays.find(x => x.id === id), true); }, alvo.dia);
        await abrir(); await f.click(`[data-rvev="${alvo.ev}"]`); await f.fill('#eNote', 'Conferido pelo líder'); await f.click('#eOk'); await f.waitForFunction(() => !document.querySelector('#evF'));
        assert.match(await f.innerText(`[data-rvlin="${alvo.ev}"]`), /Conferido pelo líder/, 'a lista da revisão mostra o que foi gravado');
        const a = await f.evaluate(id => { const L = db().auditLog.filter(x => x.entityId === id); return L[L.length - 1]; }, alvo.ev); assert.equal(a.origin, 'Rever lançamento'); assert.equal(a.action, 'edição'); assert.match(a.after, /Conferido pelo líder/); assert.ok(a.before && a.user && a.ts, 'antes, quem e quando');
        // turno fechado: sem botão e a ação recusa
        const fechado = await f.evaluate(({ dia, ev }) => { const d = db().productionDays.find(x => x.id === dia), e = d.events.find(x => x.id === ev), antes = JSON.stringify(e); d.shifts.forEach(p => { p.status = 'fechado'; }); SrvUI.reviewModal(d, true); const bt = !!document.querySelectorAll('.overlay')[document.querySelectorAll('.overlay').length - 1].querySelector(`[data-rvev="${ev}"]`); let err = '';
          try { Actions.saveEvent(dia, { ...e, note: 'x', _rever: true }); } catch (x) { err = x.message; } let del = ''; try { Actions.deleteEvent(dia, ev, 'outro', null, 'parada', true); } catch (x) { del = x.message; } const igual = JSON.stringify(db().productionDays.find(x => x.id === dia).events.find(x => x.id === ev)) === antes; db().productionDays.find(x => x.id === dia).shifts.forEach(p => { p.status = 'aberto'; }); return { bt, err, del, igual }; }, alvo);
        assert.equal(fechado.bt, false); assert.match(fechado.err, /está fechado/); assert.match(fechado.del, /está fechado/); assert.ok(fechado.igual, 'turno fechado: nada muda');
        // sem "fechar" (operador): sem botão, e a ação também recusa
        const sem = await f.evaluate(({ dia, ev }) => { const v = vacPodeAqui; vacPodeAqui = fn => fn !== 'fechar'; document.querySelectorAll('.overlay').forEach(x => x.remove()); SrvUI.reviewModal(db().productionDays.find(x => x.id === dia), true); const o = { bt: document.querySelectorAll('[data-rvev]').length, t: document.querySelector('#rvLanc').textContent }; const e = db().productionDays.find(x => x.id === dia).events.find(x => x.id === ev);
          try { Actions.saveEvent(dia, { ...e, note: 'operador', _rever: true }); } catch (x) { o.err = x.message; } try { Actions.deleteEvent(dia, ev, 'outro', null, 'parada', true); } catch (x) { o.del = x.message; } o.nota = e.note; o.apagada = !!e.deleted; vacPodeAqui = v; return o; }, alvo);
        assert.equal(sem.bt, 0); assert.match(sem.t, /Líder/); assert.match(sem.err, /Líder/); assert.match(sem.del, /Líder/); assert.equal(sem.nota, 'Conferido pelo líder'); assert.equal(sem.apagada, false);
        // excluir pela revisão
        await abrir(); await f.click(`[data-rvev="${alvo.ev}"]`); await f.click('#eDel'); await f.selectOption('#rsSel', { index: 1 }); await f.click('#rsOk'); await f.waitForFunction(id => !document.querySelector(`[data-rvlin="${id}"]`), alvo.ev);
        const x = await f.evaluate(({ dia, ev }) => { const d = db().productionDays.find(y => y.id === dia), L = db().auditLog.filter(y => y.entityId === ev); return { del: d.events.find(y => y.id === ev).deleted, n: d.events.length, a: L[L.length - 1] }; }, alvo); assert.equal(x.del, true); assert.equal(x.n, alvo.n); assert.equal(x.a.origin, 'Rever lançamento'); assert.ok(x.a.reason);
        ok('2 paradas em Rever lançamento: edita e exclui com auditoria; turno fechado e perfil sem fechar recusam na ação');
        const t = await f.evaluate(() => { const dd = db().productionDays.filter(d => !d.deleted), e0 = dd.flatMap(d => d.events).find(e => !e.deleted && !e.abono && e.nivel !== 'dia' && e.start != null); e0.equipmentId = db().machines[0].id; const T = Exporter.tables(db().productionDays.filter(d => !d.deleted)), fim = n => T[n][0].slice(-2), col = (n, c) => T[n].slice(1).map(r => r[T[n][0].indexOf(c)]); return { fim: Object.fromEntries(['Turnos', 'Hora a hora', 'Paradas', 'Scrap', 'Metas'].map(n => [n, fim(n)])), tur: [...new Set(col('Turnos', 'turno_codigo'))], hh: [...new Set(col('Hora a hora', 'turno_codigo'))], par: T.Paradas.slice(1).map(r => [r[1], r[T.Paradas[0].indexOf('turnos_codigo')], r[11], r[T.Paradas[0].indexOf('equipamento_codigo')]]), cad: db().machines.map(m => [m.name, m.code]), larg: T.Turnos.every(r => r.length === T.Turnos[0].length) && T.Paradas.every(r => r.length === T.Paradas[0].length) && T['Hora a hora'].every(r => r.length === T['Hora a hora'][0].length) }; });
        assert.deepEqual(t.fim, { Turnos: ['observacao', 'turno_codigo'], 'Hora a hora': ['id_intervalo', 'turno_codigo'], Paradas: ['turnos_codigo', 'equipamento_codigo'], Scrap: ['qualidade', 'turno_codigo'], Metas: ['alterado_em', 'maquina_codigo'] });
        assert.ok(t.larg, 'cada linha com todas as colunas'); assert.ok(t.tur.length && t.tur.every(c => /^T\d$/.test(c)), 'turno: ' + t.tur); assert.ok(t.hh.every(c => /^T\d$/.test(c))); assert.ok(t.par.some(p => p[3])); for (const [, tc, n, c] of t.par) { assert.match(tc, /^T\d(\+T\d)*$/); if (n) assert.ok(t.cad.some(m => m[0] === n && m[1] === c), n + ' ' + c); }
        ok('3 Excel da Produção com o código do turno e da máquina'); await ctx.close();
      },
      async limpeza() {
        const { ctx, page, f } = await abre('linha', 'Módulo Linha 360°');
        await f.waitForFunction(() => typeof cilExecs === 'function' && Store.data && Ext.par);
        const r = await f.evaluate(async () => { const g = cilItens().filter(i => i.equip && i.equip !== 'GERAL' && (cilEquipCad(i) || {}).codigo)[0], e = { ...cilNova(1), id: 'CIL-TESTE-24', inicio: '2026-11-18T06:10', fim: '2026-11-18T08:25', dia: '2026-11-18', turno: 'T1', executorId: '1001', verificadorId: '2002' }; delete e.novo;
          e.itens = Object.fromEntries(cilItensExec(e).map(i => [i.id, i.id === g.id ? { v: 'nok', obs: 'Vazamento fictício' } : { v: 'ok' }])); Ext.par = { ...Ext.par, eventos: (Ext.par.eventos || []).filter(x => x.dia !== e.dia), eventosCobertura: { de: '2026-09-01', ate: '2026-11-19' } };
          window.__t = { e, g, ver: ex => { const d = document.createElement('div'); d.innerHTML = cilSugHtml(ex, ''); return [...d.querySelectorAll('[data-cilsug]')].map(x => [x.dataset.cilsug, (x.querySelector('a') || {}).getAttribute ? x.querySelector('a').getAttribute('href') : '']); } };
          const o = { aberta: __t.ver(e) }; e.status = 'concluida'; e.concluidaEm = '2026-11-18T11:30:00Z'; o.item = g.id; o.eq = cilEquipCad(g).codigo; o.L = __t.ver(e);
          const par = Ext.par, eq = Ext.equip; Ext.par = { ...par, eventos: [...par.eventos, { id: 'EV1', dia: e.dia, turno: 'T1', codigo: 'CIL', minutos: 130 }] }; Ext.equip = { ...(eq || {}), os: [{ id: 'OS-7', status: 'aberta', origem: { tipo: 'linha360', ref: cilRef(e, g.id) } }] }; o.ja = __t.ver(e);
          Ext.par = { ...par, eventos: [...par.eventos, { id: 'EV2', dia: '2026-11-17', turno: 'T3', codigo: 'XX', minutos: 9, origemRef: 'cil|' + e.id }] }; o.ref = __t.ver(e); Ext.par = par; Ext.equip = eq; const v = vacPode; vacPode = (m, fn) => m !== 'paradas' && v(m, fn); o.sem = __t.ver(e); vacPode = v; return o; });
        assert.deepEqual(r.aberta, [], 'execução aberta não sugere'); assert.deepEqual(r.L.map(x => x[0]), ['os|' + r.item, 'parada']);
        assert.deepEqual(r.ja.map(x => x[0]), ['parada-ja'], 'OS e parada que já existem não são sugeridas'); assert.match(r.ja[0][1], /evento(%3D|=)EV1/); assert.deepEqual(r.ref.map(x => x[0]), ['parada-ja'], 'achada pela origem'); assert.deepEqual(r.sem.map(x => x[0]), ['os|' + r.item], 'sem lançar no Paradas, a parada não é oferecida');
        // equipe do turno pelo cadastro
        const eq = await f.evaluate(() => { const t = vacPessoa.lista().filter(u => u.ativo !== false && u.turno === 'T1').map(u => String(u.codigo)); App.go ? App.go('cil') : 0; App.tab = 'cil'; App.cil = App.cil || {}; App.cil.plano = { ...cilPlanoPadrao(), turno: 'T1', pessoas: 3 }; const d = document.createElement('div'); d.innerHTML = cilEqTurnoHtml(App.cil.plano); return { t: t.sort(), tela: [...d.querySelectorAll('[data-cileqp]')].map(x => x.dataset.cileqp).sort() }; });
        assert.ok(eq.t.length, 'há gente no T1'); assert.deepEqual(eq.tela, eq.t, 'só pessoas ativas do turno, por ID');
        const m = await f.evaluate(() => { const p = App.cil.plano, ids = cilEqTurno('T1').map(u => String(u.codigo)); cilEqMarca(ids); const a = { n: [...p.nomes], q: p.pessoas, c: p.eqCad }; cilEqMarca([]); return { ids, a, b: { n: [...p.nomes], q: p.pessoas } }; });
        assert.deepEqual(m.a, { n: m.ids, q: m.ids.length, c: true }); assert.deepEqual(m.b.n, [], 'desmarcar tira só quem é do turno'); ok('5 equipe da limpeza vem do cadastro do turno, por ID');
        // parada: o formulário abre preenchido, nada grava sem confirmar e a mesma origem não repete
        const decod = h => JSON.parse(decodeURIComponent(h.slice(h.indexOf('{') < 0 ? h.search(/%7B/i) : h.indexOf('{')))), dp = decod(r.L[1][1]), dos = decod(r.L[0][1]);
        assert.deepEqual([dp.dia, dp.turno, dp.codigo, dp.inicio, dp.minutos, dp.origemRef], ['2026-11-18', 'T1', 'CIL', '06:10', 135, 'cil|CIL-TESTE-24']); assert.equal(dos.equipamento, r.eq); assert.equal(dos.origem.ref, 'cil|CIL-TESTE-24|' + r.item); await ctx.close();
        const P = await abre('paradas', 'Módulo Paradas'), g = P.f; await g.waitForFunction(() => typeof novoEvento === 'function' && Store.data);
        const rota = () => g.evaluate(d => { location.hash = '#novaParada=' + encodeURIComponent(JSON.stringify(d)); }, dp), conta = () => g.evaluate(() => Store.data.eventos.filter(e => e.origemRef === 'cil|CIL-TESTE-24' && !e.excluido).length);
        await rota(); await g.waitForSelector('#nSug'); assert.equal(await conta(), 0, 'abrir não grava'); assert.deepEqual(await g.evaluate(() => ['nDia', 'nTur', 'nCod', 'nIni', 'nMin', 'nEq'].map(i => document.getElementById(i).value)), ['2026-11-18', 'T1', 'CIL', '06:10', '135', 'LINHA']);
        await g.getByRole('button', { name: 'Lançar', exact: true }).click(); await g.waitForFunction(() => !document.querySelector('#nSug')); assert.equal(await conta(), 1); const ev = await g.evaluate(() => Store.data.eventos.find(e => e.origemRef === 'cil|CIL-TESTE-24')); assert.ok(ev.porId !== undefined && ev.minutos === 135 && ev.codigo === 'CIL');
        await rota(); await g.waitForFunction(() => /já foi lançada/.test(document.body.textContent)); assert.equal(await g.locator('#nSug').count(), 0); assert.equal(await conta(), 1, 'a mesma origem não repete');
        const fila = await g.evaluate(() => { const D = structuredClone(Store.data); applyOp(D, { k: 'list', c: 'eventos', ed: [], items: [{ id: 'M-outra', dia: '2026-11-18', origemRef: 'cil|CIL-TESTE-24' }] }); return D.eventos.filter(e => e.origemRef === 'cil|CIL-TESTE-24').length; }); assert.equal(fila, 1, 'nem quando outra estação lançou antes');
        const pub = await g.evaluate(() => calcExports(Store.data).eventos.filter(e => e.origemRef).length); assert.equal(pub, 1, 'a Linha 360° enxerga a origem');
        const semP = await g.evaluate(d => { const v = vacPodeAqui; vacPodeAqui = fn => fn !== 'lancar'; rotaNovaParada(JSON.stringify({ ...d, origemRef: 'cil|OUTRA' })); const a = document.querySelectorAll('#nSug').length; vacPodeAqui = v; rotaNovaParada(JSON.stringify({ ...d, origemRef: 'cil|OUTRA' })); vacPodeAqui = fn => fn !== 'lancar'; [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Lançar').pop().click(); vacPodeAqui = v; return { a, n: Store.data.eventos.filter(e => e.origemRef === 'cil|OUTRA').length }; }, dp); assert.deepEqual(semP, { a: 0, n: 0 }, 'sem permissão: nem abre nem grava');
        P.page.aceita = false; await g.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.textContent.trim() === 'Lançar').pop().click()); assert.match(P.page.dlg.join('|'), /Já existe parada CIL/); assert.equal(await g.evaluate(() => Store.data.eventos.filter(e => e.origemRef === 'cil|OUTRA').length), 0, 'mesmo dia, turno e código: pergunta antes'); await P.ctx.close();
        const E = await abre('equip', 'Módulo Equipamentos'), q = E.f; await q.waitForFunction(() => typeof formOS === 'function' && Store.data); const nOS = () => q.evaluate(ref => Store.data.os.filter(o => o.origem && o.origem.ref === ref).length, dos.origem.ref), bt = () => q.evaluate(() => [...document.querySelectorAll('.mod-bg button')].filter(b => b.textContent.trim() === 'Abrir OS').pop().click());
        await q.evaluate(d => formOS(null, d), dos); assert.equal(await nOS(), 0, 'abrir não grava'); await bt(); assert.equal(await nOS(), 1); await q.evaluate(d => formOS(null, d), dos); await bt(); assert.equal(await nOS(), 1, 'um NOK, uma OS');
        assert.equal(await q.evaluate(ref => { const D = structuredClone(Store.data); applyOp(D, { k: 'os', it: { id: 'OS-X', origem: { ref }, status: 'aberta' } }); return D.os.filter(o => o.origem && o.origem.ref === ref).length; }, dos.origem.ref), 1); await E.ctx.close();
        ok('4 a limpeza sugere OS e parada 203; a pessoa confirma; nada repete');
      },
      async projetos() { const { ctx, f } = await abre('projetos', 'Módulo Projetos'); const t = await f.evaluate(() => document.documentElement.outerHTML); assert.ok(t.includes('PENDENCIAS.md') && !t.includes('PLANO-DE-MELHORIAS')); ok('6 Projetos cita o PENDENCIAS.md'); await ctx.close(); },
    };
    // alvos de toque: com dedo, todo botão, campo e aba visível tem 44 px de altura; com mouse, a tela não muda
    casos.toque = async () => {
      const mede = f => f.evaluate(() => { const v = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0' ? r : null; };
        return [...document.querySelectorAll('button,select,input:not([type=checkbox]):not([type=radio]):not([type=hidden]):not([type=file]),a.b,[role=tab],summary')].filter(e => !e.closest('svg,table,#tip,.vmenu') && v(e)).map(e => ({ h: Math.round(v(e).height), q: e.tagName + '#' + e.id + '.' + e.className + ' ' + (e.textContent || '').trim().slice(0, 25) })).filter(x => x.h < 44); });
      for (const [rota, tit] of [['portal', 'Módulo Administração'], ['oee', 'Módulo Produção'], ['paradas', 'Módulo Paradas'], ['linha', 'Módulo Linha 360°'], ['equip', 'Módulo Equipamentos'], ['gel', 'Módulo Gestão de Gel'], ['perdas', 'Módulo Waste']]) {
        const { ctx, page, f } = await abre(rota, tit, { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true }).catch(e => { throw new Error(rota + ': ' + e.message); });
        await page.waitForTimeout(600); const a = await mede(f), c = await mede(page.mainFrame()), l = await f.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        console.log(rota, a.length, c.length, l, process.env.VER ? JSON.stringify([...a, ...c].slice(0, 12)) : ''); if (!process.env.VER) { assert.deepEqual([...a, ...c], [], rota + ': alvo menor que 44 px no toque'); assert.ok(l <= 0, rota + ': sem rolagem lateral'); } await ctx.close();
      }
      ok('7 alvos de toque de 44 px no tablet');
    };
    for (const k of Object.keys(casos)) if (!so || so === k) await casos[k]();
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
