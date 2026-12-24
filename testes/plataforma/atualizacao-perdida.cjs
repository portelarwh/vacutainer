// ATUALIZACAO-PERDIDA (a), 24/12/2026: a base é conferida logo antes de escrever (vacEscreverSeIgual, comum/bases). Dados fictícios.
//   1 (5 motores) A leu a base e vai escrever; B grava e confirma nesse intervalo; A escreve: A relê, reaplica e o arquivo fica com as duas
//     alterações, sem depender da recuperação de B. Antes (medido: 42 ms de janela), A apagava o que B tinha acabado de confirmar.
//   2 (Produção e Equipamentos) a base muda antes de cada conferência: na 3ª vez nada é escrito, a fila fica guardada e o texto diz isso;
//     solta a trava, a gravação seguinte grava.
//   3 (Produção e Equipamentos) a conferência não consegue ler o arquivo: erro de leitura, nada escrito, fila guardada (nunca "igual").
//   4 (Equipamentos, Iniciativas, Linha 360°) uma releitura paralela durante a gravação não vira "mudou" (achado da bateria: 3 vezes "mudou" sem ninguém gravar).
// ATUALIZACAO-PERDIDA (b), só a Produção: as confirmadas ficam no IndexedDB e o que sumiu da base enquanto a página estava fechada é avisado.
//   4 B grava e confirma, fecha; outra gravação volta a base para antes da de B; B reabre a pasta: faixa com o item, o valor e quem; "Entendi"
//     tira a faixa e ela não volta.
//   5 a outra estação mudou o mesmo item depois, de propósito (sem o ID de B na base): sem aviso.
//   6 com mais de 24 h: sem aviso.   7 IndexedDB cheio: a gravação grava assim mesmo.
//   8 a escrita falhou depois da intenção: ao reabrir, sem aviso falso (a alteração continua na fila).
// Uso: node testes/plataforma/atualizacao-perdida.cjs [producao|paradas|equip|inic|linha]
const duas = require('./duas-estacoes.cjs'), prod = require('./prod-estacoes.cjs');
const so = process.argv[2] || '', falhas = [];
const caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };

/* trava no quadro da estação: A para logo antes da conferência (ou, no código anterior, antes do createWritable da base) até ser solta */
const TRAVA = nome => {
  window.__trava = { parada: false, solta: null, modo: 'uma', mexe: 0, erro: 0 };
  const T = window.__trava, espera = () => new Promise(r => { T.parada = true; T.solta = () => { T.parada = false; T.modo = 'nada'; r(); }; });
  if (typeof window.vacEscreverSeIgual === 'function' && !window.__vacEsiOrig) {
    const o = window.__vacEsiOrig = window.vacEscreverSeIgual;
    window.vacEscreverSeIgual = async (fh, texto, lido) => {
      if (T.modo === 'uma') await espera();
      else if (T.modo === 'mexe') { T.mexe++; const t = await (await fh.getFile()).text(), w = await fh.createWritable(); await w.write(t + ' '.repeat(T.mexe)); await w.close(); }   /* outra estação gravou: conteúdo igual, tamanho e data novos */
      else if (T.modo === 'erro') { T.erro++; const g = fh.getFile; fh.getFile = async () => { fh.getFile = g; throw new DOMException('arquivo em uso (teste)', 'NotReadableError'); }; }
      return o(fh, texto, lido);
    };
  } else if (!window.__vacEsiOrig) {
    window.__vacEsiOrig = 'antigo'; const P = FileSystemFileHandle.prototype, cw = P.createWritable;
    P.createWritable = async function (...a) { if (this.name === nome && T.modo === 'uma') await espera(); return cw.apply(this, a); };
  }
};

(async () => {
  /* ---------- Produção ---------- */
  if (!so || so === 'producao') await prod(async ({ A, B, arquivo }) => {
    const notas = async () => ((await arquivo('oee-vacutainer-base.json')).reportNotes || []).filter(n => !n.deleted).map(n => n.text);
    const est = X => X.f.evaluate(async () => ({ status: Store.S.status, dirty: Store.S.dirty, ops: (Store.S.ops || []).length, voltaram: Store.S.voltaram || 0, pend: !!(await Store.IDB.get('pending')) }));
    /* o estado e o arquivo no instante em que o flush volta (a nova tentativa agendada pode gravar logo depois) */
    const tenta = (X, modo, chave, texto) => X.f.evaluate(async ([modo, chave, texto]) => {
      window.__trava.modo = modo; window.__trava.mexe = 0; Actions.saveReportNote(chave, texto); await Store.flush().catch(() => { });
      const f = await Store.S.backend.read(), base = f ? JSON.parse(f.text) : {};
      return { noArquivo: (base.reportNotes || []).some(n => !n.deleted && n.text === texto), mexe: window.__trava.mexe, status: Store.S.status, dirty: Store.S.dirty, ops: (Store.S.ops || []).length, pend: !!(await Store.IDB.get('pending')), msg: String(Store.S.error || '').slice(0, 300) };   /* o texto que a página mostra na faixa de status */
    }, [modo, chave, texto]);
    await A.f.evaluate(TRAVA, 'oee-vacutainer-base.json');
    // 1
    await A.f.evaluate(() => { Actions.saveReportNote('ap|A', 'nota de A'); window.__fl = Store.flush().then(() => 'ok', e => 'erro: ' + e.message); });
    await A.f.waitForFunction(() => window.__trava.parada, null, { timeout: 20000 });
    await B.f.evaluate(() => Actions.saveReportNote('ap|B', 'nota de B')); await B.f.evaluate(() => Store.flush().catch(() => { }));
    await B.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
    const n1b = await notas();
    await A.f.evaluate(() => window.__trava.solta()); const r1 = await A.f.evaluate(() => window.__fl);
    await A.f.waitForFunction(() => !Store.S.saving, null, { timeout: 30000 });
    const n1 = await notas(), eA = await est(A), eB = await est(B);
    caso(n1b.includes('nota de B') && n1.includes('nota de A') && n1.includes('nota de B') && eA.status === 'salvo' && !eA.dirty && eB.voltaram === 0,
      'Produção · 1 B grava e confirma entre a leitura e a escrita de A: A relê e o arquivo fica com as duas, sem a recuperação de B', JSON.stringify({ r1, antes: n1b, depois: n1, A: eA, B: eB }));
    // 2
    const e2 = await tenta(A, 'mexe', 'ap|A2', 'nota A2');
    caso(!e2.noArquivo && e2.mexe >= 3 && e2.mexe % 3 === 0 && e2.dirty && e2.ops >= 1 && e2.pend && e2.status === 'pendente' && /3 vezes durante a sua gravação/.test(e2.msg) && /continuam guardadas na fila/.test(e2.msg),   /* cada flush para na 3ª (a edição também pede o seu) */
      'Produção · 2 a base muda antes de cada conferência: 3 tentativas, nada escrito, fila guardada e o texto diz', JSON.stringify(e2));
    await A.f.evaluate(() => { window.__trava.modo = 'nada'; return Store.flush().catch(() => { }); }); await A.f.waitForFunction(() => !Store.S.saving && !Store.S.dirty, null, { timeout: 30000 });
    const n2b = await notas();
    caso(n2b.includes('nota A2'), 'Produção · 2b sem a outra estação, a gravação seguinte grava', JSON.stringify(n2b));
    // 3
    const e3 = await tenta(A, 'erro', 'ap|A3', 'nota A3');
    caso(!e3.noArquivo && e3.dirty && e3.pend && e3.status === 'erro' && /conferir a base/.test(e3.msg), 'Produção · 3 a conferência não lê o arquivo: falha de leitura, nada escrito, fila guardada', JSON.stringify(e3));
    await A.f.evaluate(() => { window.__trava.modo = 'nada'; return Store.flush().catch(() => { }); }); await A.f.waitForFunction(() => !Store.S.saving && !Store.S.dirty, null, { timeout: 30000 });
    caso((await notas()).includes('nota A3'), 'Produção · 3b a gravação seguinte grava', '');
    /* (b) */
    const texto = () => A.f.evaluate(async () => (await Store.S.backend.read()).text);
    const volta = t => A.f.evaluate(t => Store.S.backend.write(t), t);   /* outra gravação, sem conferência: a base volta para antes */
    const fecha = X => X.f.evaluate(() => { Store.S.confirmadas = []; });   /* a página fechou: o que estava na memória some */
    const reabre = X => X.f.evaluate(async () => { await Store.connect(Store.S.backend, { ask: false }); await new Promise(r => setTimeout(r, 300));
      const el = document.getElementById('prodPerdidas'); return { n: (Store.S.perdidas || []).length, faixa: el ? el.innerText.replace(/\s+/g, ' ').slice(0, 400) : '', idb: ((await Store.IDB.get('confirmadas')) || []).length }; });
    const gravaB = async (k, t) => { await B.f.evaluate(([k, t]) => { Actions.saveReportNote(k, t); return Store.flush().catch(() => { }); }, [k, t]); await B.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }); };
    // 4
    let antes = await texto(); await gravaB('ap|B4', 'nota B4'); const tem4 = (await notas()).includes('nota B4'); await fecha(B); await volta(antes);
    const r4 = await reabre(B);
    caso(tem4 && r4.n === 1 && /alteração sua já gravada não está mais na base da Produção/.test(r4.faixa) && /nota B4/.test(r4.faixa) && /Pessoa Fictícia B/.test(r4.faixa) && /Entendi/.test(r4.faixa),
      'Produção · 4 B confirmou e fechou; a base voltou para antes: ao reabrir, faixa com o item, o valor gravado e quem', JSON.stringify({ tem4, r4 }));
    await B.f.click('#prodPerdidas [data-perd-ok]'); await B.f.waitForTimeout(200); const r4b = await reabre(B);
    caso(r4b.n === 0 && !r4b.faixa, 'Produção · 4b "Entendi" tira a faixa e ela não volta ao reabrir', JSON.stringify(r4b));
    // 5
    antes = await texto(); await gravaB('ap|B5', 'nota B5'); await fecha(B); await volta(antes);
    await A.clock.setFixedTime(new Date('2026-11-15T12:10:00Z')); await A.f.evaluate(() => Store.connect(Store.S.backend, { ask: false }));
    await A.f.evaluate(() => { Actions.saveReportNote('ap|B5', 'mudada por A'); return Store.flush().catch(() => { }); }); await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
    const n5 = await notas(), r5 = await reabre(B);
    caso(n5.includes('mudada por A') && !n5.includes('nota B5') && r5.n === 0 && !r5.faixa, 'Produção · 5 outra estação mudou o mesmo item depois, de propósito: sem aviso', JSON.stringify({ n5, r5 }));
    // 6
    antes = await texto(); await gravaB('ap|B6', 'nota B6'); await fecha(B); await volta(antes);
    await B.f.evaluate(async () => { const L = (await Store.IDB.get('confirmadas')) || []; await Store.IDB.set('confirmadas', L.map(x => ({ ...x, at: x.at - 25 * 3600e3 }))); });
    const r6 = await reabre(B);
    caso(r6.n === 0 && !r6.faixa, 'Produção · 6 com mais de 24 h: sem aviso', JSON.stringify(r6));
    // 7
    const r7 = await A.f.evaluate(async () => { const I = Store.IDB, s0 = I.set; I.set = async (k, v) => { if (k === 'confirmadas') throw new DOMException('cota esgotada (teste)', 'QuotaExceededError'); return s0.call(I, k, v); };
      try { Actions.saveReportNote('ap|A7', 'nota A7'); await Store.flush().catch(() => { }); while (Store.S.saving) await new Promise(r => setTimeout(r, 50)); return { status: Store.S.status, dirty: Store.S.dirty, sem: !!Store.S.semProtecao }; } finally { I.set = s0; } });
    caso((await notas()).includes('nota A7') && r7.status === 'salvo' && !r7.dirty && r7.sem, 'Produção · 7 IndexedDB cheio: a gravação grava assim mesmo', JSON.stringify(r7));
    // 8
    await A.f.evaluate(() => { Store.S.confirmadas = []; }); const e8 = await tenta(A, 'erro', 'ap|A8', 'nota A8'); await A.f.evaluate(() => { window.__trava.modo = 'nada'; });
    const i8 = await A.f.evaluate(async () => ((await Store.IDB.get('confirmadas')) || []).filter(x => x.est === 'i').length);
    const r8 = await A.f.evaluate(async () => { const r = await Store.connect(Store.S.backend, { ask: false }); return { r: typeof r === 'string' ? r : Object.keys(r || {}).join(','), n: (Store.S.perdidas || []).length, i: ((await Store.IDB.get('confirmadas')) || []).filter(x => x.est === 'i').length }; });
    caso(!e8.noArquivo && i8 >= 1 && r8.n === 0 && r8.i === 0, 'Produção · 8 a escrita falhou depois da intenção: ao reabrir, sem aviso falso e a intenção sai', JSON.stringify({ e8, i8, r8 }));
  });

  /* ---------- Paradas, Equipamentos, Iniciativas, Linha 360° ---------- */
  const MODS = [['paradas', 'Módulo Paradas', 'paradas-base.json'], ['equip', 'Módulo Equipamentos', 'equipamentos-base.json'], ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json'], ['linha', 'Módulo Linha 360°', 'linha360-base.json']];
  for (const [rota, titulo, arq] of MODS) {
    if (so && so !== rota) continue;
    await duas(rota, titulo, async (A, B) => {
      const n = titulo.replace('Módulo ', ''), ids = async () => { const b = JSON.parse(await A.p.evaluate(async n => (await (await fixtureDir.getFileHandle(n)).getFile()).text(), arq)); return (b.auditoria || []).map(a => a.id); };
      for (const X of [A, B]) await X.f.waitForFunction(() => Store.dir && Store.perm && !Store.saving, null, { timeout: 30000 });
      const poe = (X, id) => X.f.evaluate(id => { Store.queue.push({ k: 'teste-atualizacao-perdida', id, qid: id, em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia', _pasta: Store.origem }); }, id);
      const grava = X => X.f.evaluate(async () => { await Store.save(); while (Store.saving) await new Promise(r => setTimeout(r, 50)); return { fila: Store.queue.length, erro: [Store.lastErr, Store.readErr].filter(Boolean).join(' · ').slice(0, 300) }; });
      await A.f.evaluate(TRAVA, arq);
      // 1
      await poe(A, 'apA-' + rota); await A.f.evaluate(() => { window.__sv = Store.save(); });
      await A.f.waitForFunction(() => window.__trava.parada, null, { timeout: 20000 });
      await poe(B, 'apB-' + rota); const rB = await grava(B); const i1b = await ids();
      await A.f.evaluate(async () => { window.__trava.solta(); await window.__sv; while (Store.saving) await new Promise(r => setTimeout(r, 50)); });
      const i1 = await ids(), rA = await A.f.evaluate(() => ({ fila: Store.queue.length, erro: [Store.lastErr, Store.readErr].filter(Boolean).join(' · ').slice(0, 300) }));
      caso(i1b.includes('apB-' + rota) && i1.includes('apA-' + rota) && i1.includes('apB-' + rota) && rA.fila === 0 && !rA.erro,
        `${n} · 1 B grava e confirma entre a leitura e a escrita de A: A relê e o arquivo fica com as duas`, JSON.stringify({ B: rB, antes: i1b.slice(-3), depois: i1.slice(-3), A: rA }));
      // 4 · uma releitura paralela (a de voltar à janela) durante a gravação não vira "mudou" (o que ler() viu fica preso ao objeto lido, VAC_LIDO)
      if (rota !== 'paradas') {
        await poe(A, 'apA4-' + rota);
        const r4 = await A.f.evaluate(async () => { const o = Store.ler; let dentro = false, vezes = 0;
          Store.ler = async function (...a) { const v = await o.apply(this, a); if (!dentro) { dentro = true; vezes++; o.apply(this, a).catch(() => { }).finally(() => { dentro = false; }); } return v; };
          try { await Store.save(); while (Store.saving) await new Promise(r => setTimeout(r, 50)); } finally { Store.ler = o; }
          return { fila: Store.queue.length, erro: [Store.lastErr, Store.readErr].filter(Boolean).join(' · ').slice(0, 300), vezes }; });
        caso((await ids()).includes('apA4-' + rota) && r4.fila === 0 && !r4.erro && r4.vezes >= 1, `${n} · 4 uma releitura paralela durante a gravação não vira "mudou"`, JSON.stringify(r4));
      }
      if (rota !== 'equip') return;
      // 2
      await A.f.evaluate(() => { window.__trava.modo = 'mexe'; window.__trava.mexe = 0; }); await poe(A, 'apA2-' + rota); const r2 = await grava(A), i2 = await ids(), mx = await A.f.evaluate(() => window.__trava.mexe);
      caso(!i2.includes('apA2-' + rota) && mx === 3 && r2.fila === 1 && /3 vezes durante a sua gravação/.test(r2.erro) && /continuam guardadas na fila/.test(r2.erro),
        `${n} · 2 a base muda antes de cada conferência: 3 tentativas, nada escrito, fila guardada e o texto diz`, JSON.stringify({ mexe: mx, A: r2 }));
      await A.f.evaluate(() => { window.__trava.modo = 'nada'; }); const r2b = await grava(A);
      caso((await ids()).includes('apA2-' + rota) && r2b.fila === 0, `${n} · 2b sem a outra estação, a gravação seguinte grava`, JSON.stringify(r2b));
      // 3
      await A.f.evaluate(() => { window.__trava.modo = 'erro'; }); await poe(A, 'apA3-' + rota); const r3 = await grava(A), i3 = await ids();
      caso(!i3.includes('apA3-' + rota) && r3.fila === 1 && /conferir a base/.test(r3.erro), `${n} · 3 a conferência não lê o arquivo: falha de leitura, nada escrito, fila guardada`, JSON.stringify(r3));
      await A.f.evaluate(() => { window.__trava.modo = 'nada'; }); const r3b = await grava(A);
      caso((await ids()).includes('apA3-' + rota) && r3b.fila === 0, `${n} · 3b a gravação seguinte grava`, JSON.stringify(r3b));
    });
  }
  if (falhas.length) { console.error(`\n${falhas.length} vermelho(s)`); process.exit(1); }
  console.log('ok atualizacao-perdida');
})().catch(e => { console.error(e); process.exit(1); });
