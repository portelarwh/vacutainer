// NAV-04-B com PROD-ABRE: a pasta cai de verdade e volta, sem o teste chamar vacPagina.ir. O arquivo da base sai da pasta (OPFS) e volta:
//  1. no meio da digitação: a gravação é recusada e refeita quando o arquivo volta; a casca não vê queda (a página continua na pasta);
//  2. na abertura: a Produção fica aguardando a pasta; o arquivo volta, a página lê sozinha e a casca repõe a página como reconexão
//     (religou): "7 dias" escolhido na espera continua;
//  3. idem no Lançamento, com a virada do dia durante a espera; logo depois da volta, a pessoa digita e Tab grava no dia da tela.
//     A reconexão da casca vem no ciclo de até 1,8 s depois que a página volta; neste teste ela chega antes da digitação. A reconexão com
//     o campo em uso é o caso 7 de nav04b-periodo-edicao.
// Pasta fictícia em OPFS, dados fictícios.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, arquivo, erros }) => {
  const f = A.f, espera = ms => A.waitForTimeout(ms);
  const BASE = 'oee-vacutainer-base.json';
  const diaB = async d => (await arquivo(BASE)).productionDays.find(x => x.date === d);
  const hora = async (dia, id) => { const d = await diaB(dia); return d ? d.shifts.flatMap(s => s.intervals).find(i => i.id === id)?.good : undefined; };
  /* tira o arquivo da base da pasta e devolve depois (o mesmo conteúdo), como uma pasta de rede que some e volta */
  let guardado = '';   /* fica no teste: a página é reaberta com o arquivo fora */
  const tirar = async () => { guardado = await A.evaluate(async n => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes')).getDirectoryHandle('00. Bases'); const t = await (await (await d.getFileHandle(n)).getFile()).text(); await d.removeEntry(n); return t; }, BASE); };
  const devolver = () => A.evaluate(async ([n, t]) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes')).getDirectoryHandle('00. Bases'); const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }, [BASE, guardado]);
  const estado = () => f.evaluate(() => ({ modo: Store.S.mode, rota: App.route, dia: App.sel.date, de: App.filters.from, ate: App.filters.to, foco: document.activeElement?.dataset?.good || '', valor: document.activeElement?.value }));

  await A.bringToFront();
  await A.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.vac.sessao'; localStorage.setItem(k, JSON.stringify({ id: '9099', ate: Date.now() + 30 * 864e5 })); });
  await f.evaluate(() => { localStorage.setItem('vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 30 * 864e5 })); if (typeof vacTravas !== 'undefined' && vacTravas.aplicar) vacTravas.aplicar(); });
  /* chamadas da casca: vacPagina.ir (com religou) e vacPagina.periodo */
  await f.evaluate(() => { window.__ir = []; const ir = vacPagina.ir, pe = vacPagina.periodo; vacPagina.ir = (a, h, c, o) => { window.__ir.push({ a, h, c, religou: !!(o && o.religou) }); return ir(a, h, c, o); }; vacPagina.periodo = (c, h) => { window.__per = c; return pe(c, h); }; });
  const t = await f.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno)[0]);
  if (t && await f.evaluate(id => document.querySelector(`section.tl[data-tl="${id}"]`)?.classList.contains('tr-oculto'), t)) await f.click(`[data-trturno="${t}"]`);
  const ids = await f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  assert.ok(ids.length > 4, 'horas do turno na tela');
  const dia0 = await f.evaluate(() => App.sel.date); assert.equal(dia0, '2026-11-15');

  // 1. a base some da pasta no meio da digitação (Tab grava): a gravação é recusada e guardada neste navegador, a página continua na pasta
  //    (a casca não vê queda de conexão); quando o arquivo volta, a gravação refeita leva o número ao dia da tela. Aba, dia e período não mudam
  const antes = await estado();
  await f.click(`input[data-good="${ids[2]}"]`); await A.keyboard.press('Control+A'); await A.keyboard.type('73');
  await tirar();
  await A.keyboard.press('Tab');
  await f.waitForFunction(() => /não está na pasta/.test(Store.S.error || ''), null, { timeout: 30000 });
  const caiu = await estado(), foco1 = caiu.foco;
  await devolver();
  for (let i = 0; i < 20 && await hora(dia0, ids[2]) !== 73000; i++) { await f.evaluate(() => window.dispatchEvent(new Event('focus'))); await espera(1500); }
  const voltou = await estado(), chamadas = await f.evaluate(() => window.__ir);
  console.log('base fora e de volta:', JSON.stringify({ caiu, voltou, chamadas: chamadas.map(c => [c.a, c.religou]) }));
  assert.equal(await hora(dia0, ids[2]), 73000, 'o 73 digitado com a base fora é gravado no dia da tela quando ela volta');
  assert.deepEqual([voltou.rota, voltou.dia, voltou.de, voltou.ate], [antes.rota, antes.dia, antes.de, antes.ate], 'aba, dia e período continuam');
  assert.ok(!chamadas.length, 'a casca não repôs a página');
  console.log('ok 1. a base some no meio da digitação e volta: o número vai para o dia da tela; aba, dia e período não mudam' + (foco1 ? '' : ' (o foco saiu do campo seguinte com o aviso de gravação recusada)'));

  // 2. reconexão de verdade: a página reabre com o arquivo da base fora da pasta (pasta de rede que ainda não voltou); a Produção fica
  //    aguardando a pasta, sem criar a base (PROD-ABRE). Na espera escolhe-se "7 dias"; o arquivo volta, a página lê sozinha, a casca vê a conexão
  //    voltar e repõe a página como reconexão: "7 dias" e a aba continuam (PROD-ABRE com NAV-04-B)
  await tirar();
  await A.evaluate(() => { location.hash = '#/oee?tab=overview'; }); await A.reload();
  const f2 = await (async () => { const q = A.locator('iframe[title="Módulo Produção"]'); return (await q.elementHandle({ timeout: 60000 })).contentFrame(); })();
  await f2.waitForFunction(() => typeof Store !== 'undefined' && Store.S && Store.S.mode === 'aguardando', null, { timeout: 60000 }).catch(async e => { console.log('DIAG', JSON.stringify(await f2.evaluate(() => ({ st: typeof Store !== 'undefined' && Store.S ? [Store.S.mode, Store.S.status, Store.S.error, Store.S.erroTipo] : 'sem Store', vp: typeof vacPagina, ov: [...document.querySelectorAll('.overlay')].map(o => o.innerText.slice(0, 150)) })).catch(x => x.message)), JSON.stringify(erros.A).slice(0, 600), await B.evaluate(async n => { try { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes')).getDirectoryHandle('00. Bases'); await (await (await d.getFileHandle(n)).getFile()).text(); return 'leu'; } catch (x) { return x.name; } }, BASE)); throw e; });
  await f2.evaluate(() => { localStorage.setItem('vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 30 * 864e5 })); if (typeof vacTravas !== 'undefined' && vacTravas.aplicar) vacTravas.aplicar(); });
  await f2.waitForFunction(() => App.route === 'overview' && document.querySelector('#gFilters [data-qp="7"]'), null, { timeout: 30000 });
  /* a conexão da casca confere 3 vezes que o arquivo não está na pasta (0,9 s ou mais) e abre a pergunta "Criar base nova nesta pasta?", que cobre a tela. O teste
     clicava em "7 dias" antes de ela abrir; com a máquina carregada ela já estava aberta e barrava o clique. Como a pessoa: responde Cancelar (nada é criado) e escolhe
     "7 dias". A pergunta que fecha sozinha quando o arquivo volta é o caso 8 de producao-redesenho-formularios */
  const perguntas = fr => fr.evaluate(() => [...document.querySelectorAll('.overlay')].filter(o => /Criar base (nova )?nesta pasta\?/.test(o.innerText)).length);
  const pergunta = f2.locator('.overlay').filter({ hasText: /Criar base (nova )?nesta pasta\?/ });
  await pergunta.waitFor({ timeout: 60000 }); assert.equal(await perguntas(f2), 1, 'uma pergunta só');
  await pergunta.locator('button').filter({ hasText: /^Cancelar$/ }).click(); await pergunta.waitFor({ state: 'detached' });
  await assert.rejects(arquivo(BASE), /NotFoundError|could not be found/, 'Cancelar não cria a base');
  await f2.locator('#gFilters [data-qp="7"]').first().click(); await espera(600);
  const sete = await f2.evaluate(() => ({ de: App.filters.from, ate: App.filters.to, modo: Store.S.mode, motivo: Store.S.erroTipo }));
  await f2.evaluate(() => { const ir = vacPagina.ir; window.__ir = []; vacPagina.ir = (a, h, c, o) => { const el = document.activeElement; window.__ir.push({ a, religou: !!(o && o.religou), campo: !!el && /^(INPUT|TEXTAREA)$/.test(el.tagName) }); return ir(a, h, c, o); }; });   /* a reconexão só pode vir depois que o arquivo volta */
  await devolver();
  await f2.waitForFunction(() => Store.S.mode === 'pasta', null, { timeout: 40000 });
  /* a pergunta "Criar base nova nesta pasta?" da abertura sem o arquivo continua aberta depois que a página leu a base que voltou; até a
     pessoa responder, a página não se diz conectada à casca (achado mandado à coordenação, 22/12/2026). A pessoa fecha com Cancelar */
  const fechar = async fr => { await espera(1500); const c = fr.locator('.overlay button').filter({ hasText: /^Cancelar$/ }); const tinha = await c.count(); if (tinha) await c.first().click(); return !!tinha; };
  const pergunta2 = await fechar(f2);
  await f2.waitForFunction(() => (window.__ir || []).some(c => c.religou), null, { timeout: 15000 }).catch(() => { });
  await espera(1500);
  const depois = await f2.evaluate(() => ({ de: App.filters.from, ate: App.filters.to, rota: App.route, ir: window.__ir }));
  console.log('arquivo fora e de volta:', JSON.stringify({ sete, depois, pergunta2 }));
  assert.equal(sete.modo, 'aguardando', 'a leitura recusada deixa a página aguardando a pasta');
  assert.ok(depois.ir.some(c => c.religou), 'a casca repôs a página como reconexão (religou), sozinha');
  assert.deepEqual({ de: depois.de, ate: depois.ate }, { de: sete.de, ate: sete.ate }, '"7 dias" continua quando a pasta volta');
  assert.equal(depois.rota, 'overview', 'a aba continua');
  console.log('ok 2. a página abre sem o arquivo da base e ele volta: a página lê sozinha; "7 dias" e a aba continuam');

  // 3. de novo sem o arquivo, agora no Lançamento: o dia vira com a pasta fora (sem campo em uso: a tela vai para o dia novo); o arquivo volta e,
  //    logo que os campos voltam, a pessoa digita; Tab grava no dia da tela
  await tirar();
  await A.evaluate(() => { location.hash = '#/oee?tab=launch'; }); await A.reload();
  const f3 = await (async () => { const q = A.locator('iframe[title="Módulo Produção"]'); return (await q.elementHandle({ timeout: 60000 })).contentFrame(); })();
  await f3.waitForFunction(() => typeof Store !== 'undefined' && Store.S && Store.S.mode === 'aguardando' && App.route === 'launch', null, { timeout: 60000 });
  await f3.evaluate(() => { localStorage.setItem('vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 30 * 864e5 })); if (typeof vacTravas !== 'undefined' && vacTravas.aplicar) vacTravas.aplicar(); const pe = vacPagina.periodo; vacPagina.periodo = (c, h) => { window.__per = c; return pe(c, h); }; });
  await A.clock.setFixedTime(new Date('2026-11-16T00:00:40-03:00'));
  await A.evaluate(() => window.dispatchEvent(new Event('focus')));
  await f3.waitForFunction(() => window.__per?.to === '2026-11-16', null, { timeout: 90000 });
  await espera(1000);
  const dia3 = await f3.evaluate(() => App.sel.date);
  assert.equal(dia3, '2026-11-16', 'sem campo em uso, a virada com a pasta fora vai para o dia novo');
  await f3.evaluate(() => { const ir = vacPagina.ir; window.__ir = []; vacPagina.ir = (a, h, c, o) => { const el = document.activeElement; window.__ir.push({ a, religou: !!(o && o.religou), campo: !!el && /^(INPUT|TEXTAREA)$/.test(el.tagName) }); return ir(a, h, c, o); }; });
  await devolver();
  await f3.waitForFunction(() => Store.S.mode === 'pasta', null, { timeout: 40000 });
  const pergunta3 = await fechar(f3);
  const t3 = await f3.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno)[0]);
  if (t3 && await f3.evaluate(id => document.querySelector(`section.tl[data-tl="${id}"]`)?.classList.contains('tr-oculto'), t3)) await f3.click(`[data-trturno="${t3}"]`);
  const horas3 = () => f3.evaluate(() => [...document.querySelectorAll('input[data-good]')].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good));
  for (let i = 0; i < 3 && !(await horas3()).length; i++) {   /* abre o turno (e cria o lançamento do dia novo, se for o caso), como a pessoa */
    const criar = f3.locator('button', { hasText: 'Criar lançamento do dia' }); if (await criar.count()) { await criar.first().click(); await espera(800); continue; }
    const tt = await f3.evaluate(() => document.querySelector('[data-trturno]')?.dataset.trturno); if (tt) await f3.locator(`[data-trturno="${tt}"]`).first().click(); await espera(600);
  }
  const alvo = (await horas3())[1];
  assert.ok(alvo, 'hora do dia na tela: ' + JSON.stringify(await f3.evaluate(() => ({ dia: App.sel.date, modo: Store.S.mode, ov: [...document.querySelectorAll('.overlay')].map(o => o.innerText.slice(0, 120)), bt: [...document.querySelectorAll('#main button')].filter(b => b.offsetParent).map(b => b.innerText.trim()).filter(Boolean).slice(0, 30) }))));
  await f3.click(`input[data-good="${alvo}"]`); await A.keyboard.press('Control+A'); await A.keyboard.type('41');
  await f3.waitForFunction(() => (window.__ir || []).some(c => c.religou), null, { timeout: 15000 }).catch(() => { });
  await espera(1500);
  const e3 = await f3.evaluate(() => ({ dia: App.sel.date, rota: App.route, foco: document.activeElement?.dataset?.good || '', valor: document.activeElement?.value, ir: window.__ir }));
  console.log('reconexão com o campo em uso:', JSON.stringify(e3));
  const comCampo = e3.ir.some(c => c.religou && c.campo);
  assert.ok(e3.dia === '2026-11-16' && e3.rota === 'launch' && e3.foco === alvo && e3.valor === '41', 'depois da reconexão, a tela, o foco e o número continuam: ' + JSON.stringify(e3));
  await A.keyboard.press('Tab'); await espera(500);
  await f3.evaluate(() => Store.flush().catch(() => { })); await f3.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  assert.equal(await hora('2026-11-16', alvo), 41000, 'gravado no dia da tela');
  console.log('ok 3. a pasta volta com a virada do dia durante a espera: dia novo, aba e foco continuam; Tab grava no dia da tela' + (comCampo ? ' (a reconexão chegou com o campo em uso)' : ' (a reconexão chegou antes da digitação)'));

  // 4. clique da pessoa aplica o período da plataforma: "7 dias" na Visão geral da Produção; na Visão da linha escolhe "Mês"; de volta à
  //    Produção, vale o mês (o "7 dias" só fica na reconexão automática)
  await f3.evaluate(() => { App.route = 'overview'; renderNow(); }); await espera(800);
  await f3.locator('#gFilters [data-qp="7"]').first().click(); await espera(600);
  const sete4 = await f3.evaluate(() => ({ de: App.filters.from, ate: App.filters.to }));
  await A.evaluate(() => { location.hash = '#/'; }); await espera(2500);
  const mes = A.locator('.period-presets button').filter({ hasText: /^Mês$/ });
  assert.ok(await mes.count(), 'atalho "Mês" na Visão da linha');
  await mes.first().click(); await espera(800);
  await A.evaluate(() => { location.hash = '#/oee'; }); await espera(3000);
  const mes4 = await f3.evaluate(() => ({ de: App.filters.from, ate: App.filters.to, rota: App.route }));
  console.log('clique em Mês:', JSON.stringify({ sete4, mes4 }));
  assert.ok(sete4.de !== mes4.de && /-01$/.test(mes4.de) && mes4.ate === '2026-11-16', 'o mês escolhido na plataforma vale ao voltar à Produção: ' + JSON.stringify({ sete4, mes4 }));
  console.log('ok 4. "Mês" escolhido na Visão da linha vale ao voltar à Produção (o "7 dias" da página não fica)');

  assert.deepEqual(erros.A, [], 'sem erro de JavaScript'); console.log('sem erro de JavaScript');
}, { relogio: '2026-11-15T23:58:30-03:00' }).catch(e => { console.error(e); process.exit(1); });
