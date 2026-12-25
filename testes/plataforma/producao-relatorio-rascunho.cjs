// RP-RASC (juiz da coordenação, 22/12/2026, medido pelo chat do Gel): na Produção › Relatórios, o comentário escrito e não salvo se perdia
// quando a pessoa saía do campo e mudava o período (ou o dia virava, ou a outra estação gravava e a tela se refazia). Com pasta e sessão:
//   1 comentário: escreve, sai do campo, muda o período e volta → o texto volta, marcado "Rascunho não salvo", com aviso na troca
//   1d outro tipo de relatório: o rascunho não vai para ele, nem pelo Salvar
//   1b outro período do próprio relatório: aviso; ao voltar, o texto volta
//   2 a outra estação grava e a tela se refaz: o comentário escrito continua
//   3 resumo editado: muda o período e volta → a edição continua
//   7 outra estação salvou o mesmo relatório: Salvar avisa com o texto dela · 8 exportar com rascunho avisa · 9 F5 pede confirmação
//   10 outra pessoa ou pasta: o rascunho não passa · 10b sair e entrar outra pessoa sem a tela se refazer: ela não vê nem salva o de A
//   4 Salvar comentário grava na base e tira a marca · 5 Descartar volta ao salvo
//   11 a releitura traz o comentário da outra estação antes da 1ª tecla (tela ainda sem se refazer): Salvar avisa e não grava por cima
//   12 Salvar sem mudar o comentário (12b: digitar e voltar ao mostrado; 12c: só um espaço no fim) não cobre o da outra estação; a tela passa a mostrar o dela
// A observação do dia (Lançamento) já grava ao sair do campo, no dia certo: caso 6 guarda isso. Exclusivamente dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  /* juiz (24/12/2026): a gravação da outra estação tem de estar no arquivo antes do passo seguinte; se não estiver, o teste para e diz
     o estado dela (status, dirty, ops, rev) e o que o arquivo tem, para a causa aparecer na própria falha */
  const gravaConfere = async (p, texto) => {
    await grava(p); const base = await arquivo('oee-vacutainer-base.json'), notas = (base.reportNotes || []).filter(n => !n.deleted).map(n => n.text);
    if (notas.includes(texto)) return;
    const st = await p.f.evaluate(async () => ({ status: Store.S.status, mode: Store.S.mode, dirty: Store.S.dirty, saving: !!Store.S.saving, erro: Store.S.error, ops: (Store.S.ops || []).length, rev: Store.S.baseVersion, notasNaTela: (Store.S.db.reportNotes || []).filter(n => !n.deleted).map(n => n.text), pendente: (await Store.IDB.chaves('pend:')).length > 0 }));
    const aud = (base.auditLog || []).slice(-4).map(a => [a.ts, a.user, a.action, a.entity, a.dbVersion].join(' '));
    throw new Error('gravação da outra estação não chegou ao arquivo: ' + JSON.stringify({ texto, estacao: st, arquivo: { rev: base.databaseVersion, em: base.lastModifiedAt, por: base.lastModifiedBy, notas, aud } }));
  };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const fail = [], caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  await A.bringToFront();
  const dia = await A.f.evaluate(() => curDay().id), data = await A.f.evaluate(() => curDay().date);
  const ontem = await A.f.evaluate(d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); }, data);
  const periodo = async d => { await A.f.evaluate(d => vacPagina.periodo({ from: d, to: d }), d); await A.f.waitForTimeout(1500); };
  const tela = () => A.f.evaluate(() => ({ nota: (document.querySelector('#rpNote') || {}).value, resumo: (document.querySelector('#rpSum') || {}).value, marca: !!document.querySelector('#rpRasc') && !document.querySelector('#rpRasc').hidden, chave: App.rep && App.rep.model && App.rep.model.key, avisos: [...document.querySelectorAll('.toast,#toast')].map(e => e.textContent).join(' | ') }));
  const fora = () => A.f.click('body', { position: { x: 5, y: 5 } });

  // 6 (antes de tudo) observação do dia: sair do campo e mudar o período grava no dia certo
  await A.f.click('[data-dayf="note"]'); await A.keyboard.press('Control+A'); await A.keyboard.type('Obs do dia A');
  await fora(); await periodo(ontem); await grava(A);
  const obs = (await arquivo('oee-vacutainer-base.json')).productionDays.find(x => x.id === dia).note;
  caso(obs === 'Obs do dia A', '6 observação do dia: sair do campo e mudar o período grava no dia certo (' + JSON.stringify(obs) + ')');
  await periodo(data);

  await A.f.evaluate(() => { App.route = 'reports'; renderNow(); }); await A.f.waitForTimeout(800);
  assert.ok(await A.f.$('#rpNote'), 'Relatórios na tela de A');
  // 1 comentário escrito e não salvo: sai do campo, muda o período e volta
  await A.f.click('#rpNote'); await A.keyboard.type('Comentário de A'); await fora();
  await periodo(ontem); const t1a = await tela(); await periodo(data); const t1 = await tela();
  caso(t1.nota === 'Comentário de A' && t1.marca && (t1a.chave === t1.chave || /não foi salvo/.test(t1a.avisos + t1.avisos)), '1 comentário: sair do campo, mudar o período e voltar → o texto volta, marcado como rascunho, com aviso se o relatório mudou (' + JSON.stringify({ t1a: [t1a.chave, t1a.nota, t1a.avisos], t1 }) + ')');
  // 1b muda o período do próprio relatório (outro relatório): aviso de rascunho não salvo; ao voltar, o texto volta
  const k0 = await A.f.evaluate(() => { const R = rpState(); window.__mes0 = R.month; return App.rep.model.key; });
  await A.f.evaluate(() => { const R = rpState(); const [y, m] = R.month.split('-').map(Number); const d = new Date(Date.UTC(y, m - 2, 1)); R.month = d.toISOString().slice(0, 7); renderNow(); }); await A.f.waitForTimeout(300);
  const t1b = await tela();
  await A.f.evaluate(() => { rpState().month = window.__mes0; renderNow(); }); await A.f.waitForTimeout(300);
  const t1c = await tela();
  caso(t1b.chave !== k0 && t1b.nota === '' && /não foi salvo/.test(t1b.avisos) && t1c.nota === 'Comentário de A' && t1c.marca, '1b outro período do relatório: aviso "não foi salvo"; ao voltar, o comentário escrito volta marcado (' + JSON.stringify({ k0, t1b: [t1b.chave, t1b.nota, t1b.avisos.slice(0, 80)], t1c: [t1c.nota, t1c.marca] }) + ')');

  // 1d o rascunho nunca vai para outro relatório: outro tipo e outro período mostram o deles, e Salvar lá não leva o texto
  const r1d = await A.f.evaluate(async () => { const R = rpState(), t0 = R.type, m0 = R.month, out = {};
    for (const t of ['week', 'day']) { R.type = t; renderNow(); await new Promise(r => setTimeout(r, 200)); out[t] = { chave: App.rep.model.key, nota: document.querySelector('#rpNote').value };
      document.querySelector('#rpNoteSave').click(); await new Promise(r => setTimeout(r, 300)); }
    R.type = t0; R.month = m0; renderNow(); await new Promise(r => setTimeout(r, 200)); out.volta = document.querySelector('#rpNote').value;
    out.base = (db().reportNotes || []).filter(n => !n.deleted).map(n => n.key + '=' + n.text); return out; });
  caso(r1d.week.nota === '' && r1d.day.nota === '' && !r1d.base.some(x => /Comentário de A/.test(x)) && r1d.volta === 'Comentário de A', '1d outro tipo de relatório: o campo vem vazio, Salvar lá não grava o rascunho e ao voltar ele está no seu relatório (' + JSON.stringify(r1d) + ')');

  // 2 a outra estação grava e a tela se refaz
  await A.f.click('#rpNote'); await A.keyboard.press('End'); await A.keyboard.type(' e mais');
  const iv = await B.f.evaluate(() => curDay().shifts.flatMap(s => s.intervals).filter(i => i.kind !== 'extra').map(i => i.id).pop());
  await B.f.evaluate(([d, i]) => Actions.setIv(d, i, 'good', 21000), [dia, iv]); await grava(B); await reler(A); await fora(); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(500);
  const t2 = await tela();
  caso(t2.nota === 'Comentário de A e mais', '2 a outra estação grava e a tela se refaz: o comentário escrito continua (' + JSON.stringify(t2.nota) + ')');
  // 3 resumo editado
  await A.f.fill('#rpSum', 'Resumo editado por A'); await A.f.dispatchEvent('#rpSum', 'input'); await fora();
  await periodo(ontem); await periodo(data); const t3 = await tela();
  caso(t3.resumo === 'Resumo editado por A', '3 resumo editado: mudar o período e voltar mantém a edição (' + JSON.stringify(t3.resumo) + ')');
  // 4 salvar
  await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(500); await grava(A);
  const base4 = ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).map(n => n.text), t4 = await tela();
  caso(base4.includes('Comentário de A e mais') && !t4.marca, '4 Salvar comentário grava na base e tira a marca (' + JSON.stringify({ base4, marca: t4.marca }) + ')');
  // 5 descartar
  await A.f.click('#rpNote'); await A.keyboard.type(' (rascunho)'); await fora();
  const t5a = await tela(); await A.f.click('#rpNoteDesc'); await A.f.waitForTimeout(300); const t5 = await tela();
  caso(t5a.marca && t5.nota === 'Comentário de A e mais' && !t5.marca, '5 Descartar volta ao comentário salvo e tira a marca (' + JSON.stringify({ antes: t5a.marca, t5 }) + ')');

  // 7 rascunho aberto em A e B salva outro comentário no mesmo relatório: Salvar de A avisa com o texto de B e não apaga calado.
  // PRR-CONFIRMA (25/12/2026): o rascunho de A abre ANTES de B salvar. Antes, A só digitava depois (o caso 5 tinha descartado o rascunho) e o
  // resultado dependia de a tela de A já ter mostrado o comentário de B: se mostrou, A edita o de B e salvar sem aviso está certo; se não, é
  // o caso 11 (tela ainda sem se refazer), que sem a correção gravava por cima calado
  await A.bringToFront(); await A.f.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await A.f.click('#rpNote'); await A.keyboard.press('End'); await A.keyboard.type(' versão A'); await fora();
  await B.bringToFront(); await B.f.evaluate(k => { Actions.saveReportNote(k, 'Comentário salvo por B'); }, await A.f.evaluate(() => App.rep.model.key)); await gravaConfere(B, 'Comentário salvo por B');
  await A.bringToFront(); await reler(A);
  await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(1500);
  const t7 = await tela(), base7 = ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).filter(n => !n.deleted).map(n => n.text);
  caso(/Outra estação salvou outro comentário/.test(t7.avisos) && /Comentário salvo por B/.test(t7.avisos) && base7.includes('Comentário salvo por B') && t7.nota === 'Comentário de A e mais versão A' && t7.marca, '7 outra estação salvou o mesmo relatório: Salvar avisa com o texto dela, a base fica com o dela e o seu continua no campo (' + JSON.stringify({ base7, nota: t7.nota, aviso: t7.avisos.slice(0, 160) }) + ')');
  await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(800); await grava(A);
  const base7b = ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).filter(n => !n.deleted).map(n => n.text);
  caso(base7b.includes('Comentário de A e mais versão A'), '7b Salvar de novo grava o de A (' + JSON.stringify(base7b) + ')');
  // 8 exportar e imprimir com rascunho: sai o que está no campo, com aviso de que não está salvo
  await A.f.click('#rpNote'); await A.keyboard.type(' (só no PDF)'); await fora();
  await A.f.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await A.f.click('#rpTxt'); await A.f.waitForTimeout(800);
  const t8 = await tela(), doc8 = await A.f.evaluate(() => document.querySelector('#rpDoc .rp-note').textContent);
  caso(/não está salvo na base/.test(t8.avisos) && /\(só no PDF\)/.test(doc8), '8 exportar com rascunho: leva o que está no campo e avisa que não está salvo (' + JSON.stringify({ aviso: t8.avisos.slice(0, 160), doc8 }) + ')');
  // 9 F5 ou fechar com rascunho: o navegador pede confirmação
  const f5 = await A.f.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
  caso(f5, '9 F5 ou fechar a página com rascunho de comentário: o navegador pede confirmação');
  // 10 outra pessoa ou outra pasta: o rascunho não passa
  const t10 = await A.f.evaluate(async () => { const S = Store.S, q0 = S.quem, u0 = S.user, b = S.backend, n0 = b.name, ler = () => ({ nota: document.querySelector('#rpNote').value, marca: !document.querySelector('#rpRasc').hidden });
    const r = {}, id0 = localStorage.getItem('vac.userId');   /* outra pessoa = outro ID (contrato 8); só o nome mudar é renomear */
    S.quem = null; S.user = 'Outra pessoa'; localStorage.setItem('vac.userId', '9098'); renderNow(); r.pessoa = ler(); S.quem = q0; S.user = u0; if (id0 == null) localStorage.removeItem('vac.userId'); else localStorage.setItem('vac.userId', id0); renderNow(); r.volta = ler();
    b.name = 'Outra pasta'; renderNow(); r.pasta = ler(); b.name = n0; renderNow(); r.fim = ler();
    const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); r.f5 = e.defaultPrevented; return r; });
  caso(!t10.pessoa.marca && !/só no PDF/.test(t10.pessoa.nota) && !t10.pasta.marca && !/só no PDF/.test(t10.pasta.nota) && !t10.fim.marca && !t10.f5, '10 outra pessoa (ou sair da sessão) e outra pasta abrem sem o rascunho; ele não volta e o F5 não pergunta mais (' + JSON.stringify(t10) + ')');

  // 10b (2ª devolução do juiz do #385) A escreve, sai da sessão e entra outra pessoa, sem a tela se refazer: a outra não vê nem salva o de A
  await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300);
  await A.f.click('#rpNote'); await A.keyboard.press('Control+A'); await A.keyboard.type('Comentário de A antes de sair'); await fora();
  const u0 = await A.f.evaluate(() => Store.S.user);
  const id0b = await A.f.evaluate(() => { const i = localStorage.getItem('vac.userId'); vacAoTrocarUsuario(''); localStorage.setItem('vac.userId', '9098'); vacAoTrocarUsuario('Pessoa Fictícia Z'); return i; });   /* outra pessoa = outro ID (contrato 8) */ await A.f.waitForTimeout(500);
  const v10b = await A.f.evaluate(() => (document.querySelector('#rpNote') || {}).value);
  await A.f.click('#rpNoteSave').catch(() => { }); await A.f.waitForTimeout(800); await grava(A);
  const n10b = ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).filter(n => !n.deleted).map(n => n.text + ' · ' + n.by);
  await A.f.evaluate(([u, i]) => { if (i == null) localStorage.removeItem('vac.userId'); else localStorage.setItem('vac.userId', i); vacAoTrocarUsuario(u); }, [u0, id0b]); await A.f.waitForTimeout(400);
  const v10c = await A.f.evaluate(() => (document.querySelector('#rpNote') || {}).value);
  caso(v10b !== 'Comentário de A antes de sair' && !n10b.some(x => /Comentário de A antes de sair/.test(x)) && v10c !== 'Comentário de A antes de sair', '10b sair da sessão e entrar outra pessoa: a tela se refaz, a outra não vê nem salva o comentário de A, e ele não volta (' + JSON.stringify({ v10b, n10b, v10c }) + ')');

  // 11 (juiz, 25/12/2026) a releitura traz o comentário da outra estação antes da 1ª tecla e a tela ainda não se refez: o ponto de partida
  // é o texto que a tela mostrou, então Salvar avisa com o texto dela e não grava por cima. Determinístico: o redesenho fica parado enquanto
  // a releitura entra e a 1ª tecla é digitada (é a janela entre a troca da base e o quadro seguinte)
  await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300);
  const k11 = await A.f.evaluate(() => App.rep.model.key), antes11 = await A.f.evaluate(() => document.querySelector('#rpNote').value);
  await B.bringToFront(); await B.f.evaluate(() => Store.checkExternal().catch(() => { })); await B.f.evaluate(k => { Actions.saveReportNote(k, 'Comentário de B no caso 11'); }, k11); await gravaConfere(B, 'Comentário de B no caso 11');
  await A.bringToFront(); await A.f.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); });
  await A.f.click('#rpNote'); await A.keyboard.press('End');
  const r11 = await A.f.evaluate(async () => { window.__rd = render; render = () => { }; await Store.checkExternal(); const n = (db().reportNotes || []).find(x => x.key === App.rep.model.key && !x.deleted);
    return { naBase: n ? n.text : '', naTela: document.querySelector('#rpNote').value }; });
  await A.keyboard.type(' e A no 11');
  await A.f.evaluate(() => { render = window.__rd; delete window.__rd; });
  await fora(); await A.f.waitForTimeout(300);
  await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(1500); await grava(A);
  const t11 = await tela(), base11 = ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).filter(n => !n.deleted && n.key === k11).map(n => n.text);
  caso(r11.naBase === 'Comentário de B no caso 11' && r11.naTela === antes11 && /Outra estação salvou outro comentário/.test(t11.avisos) && /Comentário de B no caso 11/.test(t11.avisos) && base11.includes('Comentário de B no caso 11') && t11.nota === antes11 + ' e A no 11' && t11.marca,
    '11 a releitura traz o comentário da outra estação antes da 1ª tecla, com a tela ainda sem se refazer: Salvar avisa com o texto dela e não grava por cima (' + JSON.stringify({ r11, antes11, base11, nota: t11.nota, aviso: (t11.avisos || '').slice(0, 160) }) + ')');

  // 12 (juiz, 25/12/2026) Salvar sem ter mudado o comentário não cobre o da outra estação: A mostra X, B salva Y, A clica Salvar com a tela
  // ainda mostrando X (12) ou depois de digitar e voltar ao texto mostrado (12b): nada é gravado e a tela passa a mostrar Y
  for (const [nome, digita] of [['12', false], ['12b', true], ['12c', 'espaço']]) {   /* 12c (aprovação, 25/12/2026): espaço no fim não é mudança */
    await A.bringToFront(); await A.f.evaluate(() => { const d = document.querySelector('#rpNoteDesc'); if (d) d.click(); renderNow(); }); await A.f.waitForTimeout(300);
    const k12 = await A.f.evaluate(() => App.rep.model.key), antes12 = await A.f.evaluate(() => document.querySelector('#rpNote').value), deB = 'Comentário de B no caso ' + nome;
    await A.f.evaluate(() => { window.__rd = render; render = () => { }; });   /* a tela de A fica com o texto de antes enquanto B grava */
    await B.bringToFront(); await B.f.evaluate(() => Store.checkExternal().catch(() => { })); await B.f.evaluate(([k, t]) => { Actions.saveReportNote(k, t); }, [k12, deB]); await gravaConfere(B, deB);
    await A.bringToFront(); await A.f.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); });
    if (digita) { await A.f.click('#rpNote'); await A.keyboard.press('End'); await A.keyboard.type(' x'); await A.keyboard.press('Backspace'); if (digita !== 'espaço') await A.keyboard.press('Backspace'); await fora(); }
    const mostrou = await A.f.evaluate(() => document.querySelector('#rpNote').value);
    await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(1500);
    await A.f.evaluate(() => { render = window.__rd; delete window.__rd; renderNow(); }); await A.f.waitForTimeout(400); await grava(A);
    const t12 = await tela(), base12 = ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).filter(n => !n.deleted && n.key === k12).map(n => n.text);
    caso((digita === 'espaço' ? mostrou === antes12 + ' ' : mostrou === antes12) && antes12 !== deB && JSON.stringify(base12) === JSON.stringify([deB]) && t12.nota === deB && !t12.marca && !/Comentário salvo\./.test(t12.avisos),
      nome + (digita === 'espaço' ? ' só um espaço no fim' : digita ? ' digitar e voltar ao texto mostrado' : ' Salvar sem ter digitado') + ': não cobre o comentário que a outra estação salvou; a tela passa a mostrar o dela (' + JSON.stringify({ antes12, mostrou, base12, nota: t12.nota, marca: t12.marca, aviso: (t12.avisos || '').slice(0, 160) }) + ')');
  }

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}).catch(e => { console.error(e); process.exit(1); });
