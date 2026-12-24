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
// Devolução do juiz (24/12/2026):
//   5 e 13 só a data mudou (a mesma base regravada): grava na primeira.   6 outra estação grava antes do close(): abort() e refaz sobre ela.
//   2c depois da 3ª vez, a gravação é tentada de novo sozinha.   7 outra base posta na pasta durante a gravação: não recebe a fila.
//   9 primeira alteração sem auditoria e primeira hora lançada: avisadas.   11 edições seguidas: um aviso, com o último valor.
//   12 a intenção espera a trava de outra aba.   4 a faixa não sai na impressão e fala "gravada neste navegador".
// Uso: node testes/plataforma/atualizacao-perdida.cjs [producao|paradas|equip|inic|linha]
const duas = require('./duas-estacoes.cjs'), prod = require('./prod-estacoes.cjs');
const so = process.argv[2] || '', falhas = [];
const caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };

/* trava no quadro da estação: A para logo antes da conferência (ou, no código anterior, antes do createWritable da base) até ser solta */
const TRAVA = nome => {
  window.__trava = { parada: false, solta: null, modo: 'uma', mexe: 0, erro: 0, toca: 0, fecha: 0, chamadas: 0 };
  const T = window.__trava, espera = () => new Promise(r => { T.parada = true; T.solta = () => { T.parada = false; T.modo = 'nada'; r(); }; });
  if (typeof window.vacEscreverSeIgual === 'function' && !window.__vacEsiOrig) {
    const o = window.__vacEsiOrig = window.vacEscreverSeIgual;
    window.vacEscreverSeIgual = async (fh, texto, lido) => {
      T.chamadas++;
      if (T.modo === 'uma') await espera();
      else if (T.modo === 'toca') { T.toca++; await new Promise(r => setTimeout(r, 30)); const t = await (await fh.getFile()).text(), w = await fh.createWritable(); await w.write(t); await w.close(); }   /* a mesma base regravada (pasta sincronizada): data nova, tamanho e conteúdo iguais */
      else if (T.modo === 'fecha') { T.fecha++; T.modo = 'nada'; const cw0 = fh.createWritable;   /* outra estação grava e fecha enquanto este texto é escrito, antes do close() */
        fh.createWritable = async (...a) => { delete fh.createWritable; const w = await cw0.apply(fh, a), wr = w.write.bind(w);
          w.write = async x => { await wr(x); const b = JSON.parse(await (await fh.getFile()).text()); (b.auditoria || (b.auditoria = [])).push({ id: 'outra-fecha', em: '2026-11-15T12:00:00.000Z', por: 'Outra Estação Fictícia', k: 'teste' });
            const w2 = await cw0.apply(fh, []); await w2.write(JSON.stringify(b)); await w2.close(); }; return w; }; }
      else if (T.modo === 'troca') { T.modo = 'nada'; const b = JSON.parse(await (await fh.getFile()).text()); b.auditoria = [{ id: 'outra-base', em: '2026-11-15T12:00:00.000Z', por: 'Outra Estação Fictícia', k: 'teste' }]; b.rev = 1; b.revId = 'outra-base';   /* outra base posta na pasta */
        const w = await fh.createWritable(); await w.write(JSON.stringify(b)); await w.close(); }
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
      const el = document.getElementById('prodPerdidas'); return { n: (Store.S.perdidas || []).length, faixa: el ? el.innerText.replace(/\s+/g, ' ').slice(0, 900) : '', itens: el ? el.querySelectorAll('li').length : 0, idb: ((await Store.IDB.get('confirmadas')) || []).length }; });
    const imprime = async X => { await X.emulateMedia({ media: 'print' }); const d = await X.f.evaluate(() => { const el = document.getElementById('prodPerdidas'); return el ? getComputedStyle(el).display : ''; }); await X.emulateMedia({ media: 'screen' }); return d; };
    const gravaB = async (k, t) => { await B.f.evaluate(([k, t]) => { Actions.saveReportNote(k, t); return Store.flush().catch(() => { }); }, [k, t]); await B.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }); };
    // 4
    let antes = await texto(); await gravaB('ap|B4', 'nota B4'); const tem4 = (await notas()).includes('nota B4'); await fecha(B); await volta(antes);
    const r4 = await reabre(B); r4.imprime = await imprime(B);
    caso(tem4 && r4.n === 1 && /alteração gravada neste navegador não está mais na base da Produção/.test(r4.faixa) && r4.imprime === 'none' && /nota B4/.test(r4.faixa) && /Pessoa Fictícia B/.test(r4.faixa) && /Entendi/.test(r4.faixa),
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
    // 9 · primeira alteração de um campo sem auditoria (45.000 → 4.321) e primeiro lançamento numa hora vazia (P2-3)
    const H = await B.f.evaluate(() => { const d0 = db(), log = d0.auditLog || [], semAud = iv => !log.some(l => l.entityId === iv.id && l.field === 'good'); let cheio = null, vazio = null;
      for (const d of d0.productionDays || []) { if (d.deleted || d.status === 'fechado') continue; for (const ps of d.shifts || []) { if (ps.status === 'fechado' || (ps.lancamento && ps.lancamento.modo === 'total')) continue;
        for (const iv of ps.intervals || []) { if (iv.deleted || !semAud(iv) || iv.good == null || iv.good === 4321) continue; if (!cheio) cheio = { d: d.id, iv: iv.id, v: iv.good }; else if (!vazio) vazio = { d: d.id, iv: iv.id }; } } }
      return { cheio, vazio }; });
    { const b = JSON.parse(await texto()); for (const d of b.productionDays) for (const ps of d.shifts || []) for (const iv of ps.intervals || []) if (H.vazio && iv.id === H.vazio.iv) iv.good = null; await volta(JSON.stringify(b)); await reabre(B); }   /* a base fictícia não tem hora vazia sem auditoria: esvazia uma */
    antes = await texto();
    const e9 = await B.f.evaluate(async H => { const tenta = fn => { try { fn(); return ''; } catch (e) { return e.message; } }; const r = [tenta(() => Actions.setIv(H.cheio.d, H.cheio.iv, 'good', 4321)), tenta(() => Actions.setIv(H.vazio.d, H.vazio.iv, 'good', 1234))]; await Store.flush().catch(() => { }); return r.filter(Boolean).join(' · '); }, H);
    await B.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }); await fecha(B); await volta(antes);
    const r9 = await reabre(B), v9 = String(H.cheio && H.cheio.v);
    caso(!e9 && r9.itens === 2 && /4321|4\.321/.test(r9.faixa) && (r9.faixa.includes(v9) || r9.faixa.includes(Number(v9).toLocaleString('pt-BR'))) && /1234|1\.234/.test(r9.faixa) && /vazio/.test(r9.faixa),
      'Produção · 9 primeira alteração sem auditoria (o valor de antes) e primeira hora lançada (vazia): os dois avisados', JSON.stringify({ H, e9, r9 }));
    if (r9.n) { await B.f.click('#prodPerdidas [data-perd-ok]'); await B.f.waitForTimeout(200); }
    // 11 · edições seguidas do mesmo item: um aviso, com o último valor (P2-3)
    antes = await texto(); for (const v of ['valor 1', 'valor 2', 'valor 3']) await gravaB('ap|B11', v); await fecha(B); await volta(antes);
    const r11 = await reabre(B), r11b = await reabre(B);
    caso(r11.itens === 1 && /valor 3/.test(r11.faixa) && !/valor 1|valor 2/.test(r11.faixa) && r11b.itens === 1 && /valor 3/.test(r11b.faixa),
      'Produção · 11 três edições seguidas do mesmo item: um aviso só, com o último valor (também ao reabrir de novo)', JSON.stringify({ r11, r11b }));
    if (r11b.n) { await B.f.click('#prodPerdidas [data-perd-ok]'); await B.f.waitForTimeout(200); }
    // 12 · outra aba com a trava das confirmadas: a intenção espera por ela (duas abas não se apagam, P3)
    const r12 = await B.f.evaluate(async () => { let solta; const segura = new Promise(r => { solta = r; });
      const pegou = new Promise(r => navigator.locks.request('vac-oee-confirmadas', () => { r(); return segura; })); await pegou;
      let feito = false; const p = Store.Duraveis.intencao([{ ids: ['au_teste_aba'], aud: [] }], { pasta: 'x', baseId: 'y' }).then(() => { feito = true; });
      await new Promise(r => setTimeout(r, 400)); const antesDeSoltar = feito; solta(); await p;
      const L = (await Store.IDB.get('confirmadas')) || []; await Store.Duraveis.esquecer(['au_teste_aba']); return { antesDeSoltar, depois: feito, gravou: L.some(x => x.ids[0] === 'au_teste_aba') }; });
    caso(!r12.antesDeSoltar && r12.depois && r12.gravou, 'Produção · 12 a intenção espera a trava de outra aba e é gravada depois', JSON.stringify(r12));
    // 13 · só a data mudou (a mesma base regravada): não é "mudou" (P2-1)
    await A.f.evaluate(() => { Store.S.confirmadas = []; }); const e13 = await tenta(A, 'toca', 'ap|A13', 'nota A13'); const t13 = await A.f.evaluate(() => window.__trava.toca); await A.f.evaluate(() => { window.__trava.modo = 'nada'; });
    caso(e13.noArquivo && e13.status === 'salvo' && !e13.dirty && t13 === 1, 'Produção · 13 a mesma base regravada (só a data nova): grava na primeira, sem "mudou"', JSON.stringify({ e13, t13 }));
    /* TROCA-BASE (3.2.225) */
    const notaNo = t => A.f.evaluate(async t => { const b = JSON.parse((await Store.S.backend.read()).text); return { nota: (b.reportNotes || []).some(n => !n.deleted && n.text === t), baseId: b.baseId }; }, t);
    const assenta = () => A.f.waitForFunction(() => !Store.S.saving, null, { timeout: 30000 }).catch(() => { });
    // 14 · outra base na pasta (outro baseId, a mesma versão): a pendência não entra nela; a faixa aparece; a original volta e grava
    { const orig = await texto(), o = JSON.parse(orig); o.baseId = 'outra-base-id'; await volta(JSON.stringify(o));
      const e14 = await tenta(A, 'nada', 'ap|A14', 'nota A14'), fx14 = await A.f.evaluate(() => { const el = document.getElementById('prodTrocada'); return el ? [...el.querySelectorAll('button')].map(b => b.textContent) : null; });
      await A.f.evaluate(() => Store.checkExternal && Store.checkExternal()).catch(() => { }); await assenta(); const e14b = await notaNo('nota A14');
      await volta(orig); await A.f.evaluate(() => Store.flush().catch(() => { })); await assenta();
      const f14 = await notaNo('nota A14'), s14 = await A.f.evaluate(() => ({ status: Store.S.status, dirty: Store.S.dirty, faixa: !!document.getElementById('prodTrocada') }));
      caso(!e14.noArquivo && e14.status === 'erro' && /Produção em 00\. Bases é outra/.test(e14.msg) && e14.dirty && e14.pend && JSON.stringify(fx14) === JSON.stringify(['Gravar na base que está agora na pasta', 'Baixar a alteração e ler a base atual']) && !e14b.nota
        && f14.nota && f14.baseId !== 'outra-base-id' && !s14.dirty && s14.status === 'salvo' && !s14.faixa,
        'Produção · 14 outra base na pasta (outro baseId, a mesma versão): nada gravado nela, nem na releitura; faixa com as saídas; a original volta e grava', JSON.stringify({ e14, fx14, e14b, f14, s14 })); }
    // 15 · trocada de novo; a pessoa confirma "Gravar na base que está agora na pasta": grava nela
    { const orig = await texto(), o = JSON.parse(orig); o.baseId = 'outra-base-15'; await volta(JSON.stringify(o));
      const e15 = await tenta(A, 'nada', 'ap|A15', 'nota A15'); await A.f.evaluate(async () => { if (!Store.trocaInfo) return; const i = await Store.trocaInfo(); await Store.trocaGravar(i.baseId); }); await assenta();
      const f15 = await notaNo('nota A15'), s15 = await A.f.evaluate(() => ({ status: Store.S.status, dirty: Store.S.dirty }));
      caso(!e15.noArquivo && e15.status === 'erro' && f15.nota && f15.baseId === 'outra-base-15' && !s15.dirty && s15.status === 'salvo', 'Produção · 15 a pessoa confirma: grava na base que está agora na pasta', JSON.stringify({ e15, f15, s15 }));
      await volta(orig); await A.f.evaluate(() => Store.resolveReload()); }
    // 16 · Importar a base JSON com outro baseId grava (não é base trocada) e continua depois de reabrir
    { const o = JSON.parse(await texto()); o.baseId = 'importada-16';
      const e16 = await A.f.evaluate(async t => { try { await Store.replaceWithImported(t, 'teste TROCA-BASE'); return ''; } catch (e) { return e.message; } }, JSON.stringify(o)); await assenta();
      const f16 = await A.f.evaluate(async () => { const b = JSON.parse((await Store.S.backend.read()).text); return { baseId: b.baseId, dirty: Store.S.dirty, status: Store.S.status }; });
      await A.f.evaluate(async () => { await Store.connect(Store.S.backend, { ask: false }); }); await assenta();
      const e16b = await tenta(A, 'nada', 'ap|A16', 'nota A16');
      caso(!e16 && f16.baseId === 'importada-16' && !f16.dirty && f16.status === 'salvo' && e16b.noArquivo && e16b.status === 'salvo', 'Produção · 16 Importar a base JSON com outro baseId grava, e depois de reabrir a gravação seguinte também', JSON.stringify({ e16, f16, e16b })); }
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
      const solto = () => A.f.evaluate(() => ({ fila: Store.queue.length, erro: [Store.lastErr, Store.readErr].filter(Boolean).join(' · ').slice(0, 300) }));
      // 5 · só a data mudou (a mesma base regravada): não é "mudou" (devolução do juiz, P2-1)
      await A.f.evaluate(() => { window.__trava.modo = 'toca'; window.__trava.toca = 0; }); await poe(A, 'apT-' + rota); const r5 = await grava(A), t5 = await A.f.evaluate(() => window.__trava.toca); await A.f.evaluate(() => { window.__trava.modo = 'nada'; });
      caso((await ids()).includes('apT-' + rota) && r5.fila === 0 && !r5.erro && t5 === 1, `${n} · 5 a mesma base regravada (só a data nova): grava na primeira, sem "mudou"`, JSON.stringify({ toca: t5, A: r5 }));
      // 6 · outra estação grava entre a escrita e o close(): abort() e relê (P3)
      await A.f.evaluate(() => { window.__trava.modo = 'fecha'; window.__trava.fecha = 0; window.__trava.chamadas = 0; }); await poe(A, 'apF-' + rota); const r6 = await grava(A), i6 = await ids(), c6 = await A.f.evaluate(() => window.__trava.chamadas);
      caso(i6.includes('outra-fecha') && i6.includes('apF-' + rota) && r6.fila === 0 && !r6.erro && c6 >= 2, `${n} · 6 outra estação grava antes do close(): nada dela se perde e a gravação é refeita sobre ela`, JSON.stringify({ chamadas: c6, A: r6, fim: i6.slice(-3) }));
      // 2
      await A.f.evaluate(() => { window.__trava.modo = 'mexe'; window.__trava.mexe = 0; }); await poe(A, 'apA2-' + rota); const r2 = await grava(A), i2 = await ids(), mx = await A.f.evaluate(() => window.__trava.mexe);
      caso(!i2.includes('apA2-' + rota) && mx === 3 && r2.fila === 1 && /3 vezes durante a sua gravação/.test(r2.erro) && /continuam guardadas na fila/.test(r2.erro),
        `${n} · 2 a base muda antes de cada conferência: 3 tentativas, nada escrito, fila guardada e o texto diz`, JSON.stringify({ mexe: mx, A: r2 }));
      // 2c · sem a outra estação, a gravação é tentada de novo sozinha (P2-2: o texto promete)
      await A.f.evaluate(() => { window.__trava.modo = 'nada'; }); let sozinha = true; await A.f.waitForFunction(() => !Store.queue.length && !Store.saving, null, { timeout: 30000 }).catch(() => { sozinha = false; });
      caso(sozinha && (await ids()).includes('apA2-' + rota), `${n} · 2c sem a outra estação, a gravação é tentada de novo sozinha e grava`, JSON.stringify(await solto()));
      if (rota === 'equip') {
        // 3
        await A.f.evaluate(() => { window.__trava.modo = 'erro'; }); await poe(A, 'apA3-' + rota); const r3 = await grava(A), i3 = await ids();
        caso(!i3.includes('apA3-' + rota) && r3.fila === 1 && /conferir a base/.test(r3.erro), `${n} · 3 a conferência não lê o arquivo: falha de leitura, nada escrito, fila guardada`, JSON.stringify(r3));
        await A.f.evaluate(() => { window.__trava.modo = 'nada'; }); const r3b = await grava(A);
        caso((await ids()).includes('apA3-' + rota) && r3b.fila === 0, `${n} · 3b a gravação seguinte grava`, JSON.stringify(r3b));
      }
      // 7 · outra base posta na pasta entre a leitura e a escrita: não recebe a fila (P3)
      const lerTxt = () => A.p.evaluate(async n => (await (await fixtureDir.getFileHandle(n)).getFile()).text(), arq), porTxt = t => A.p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n)).createWritable(); await w.write(t); await w.close(); }, [arq, t]);
      const orig7 = await lerTxt();
      await A.f.evaluate(() => { window.__trava.modo = 'troca'; }); await poe(A, 'apX-' + rota); const r7 = await grava(A), i7 = await ids();
      caso(i7.includes('outra-base') && !i7.includes('apX-' + rota) && r7.fila === 1 && /trocada por outra/.test(r7.erro), `${n} · 7 outra base posta na pasta durante a gravação: nada gravado nela, fila guardada e o texto diz`, JSON.stringify({ A: r7, arquivo: i7.slice(-3) }));
      /* TROCA-BASE (3.2.225) */
      const faixa = () => A.f.evaluate(() => { if (typeof vacFaixaTroca !== 'function') return null; vacFaixaTroca(Store); const el = document.getElementById('vacTroca'); return el ? [...el.querySelectorAll('[data-vac-troca]')].map(x => x.textContent) : null; });
      const fx7 = await faixa();
      caso(JSON.stringify(fx7) === JSON.stringify(['Gravar na base que está agora na pasta', 'Baixar as alterações e ler a base atual']), `${n} · 7a a faixa aparece com as duas saídas`, JSON.stringify(fx7));
      // 7b · a recusa continua depois da releitura do foco e sem a memória da página (F5): está guardada junto da fila
      await A.f.evaluate(() => Store.reload()); await A.f.evaluate(() => { Store._trocada = ''; }); const r7b = await grava(A), i7b = await ids();
      caso(!i7b.includes('apX-' + rota) && r7b.fila === 1 && /trocada por outra/.test(r7b.erro), `${n} · 7b depois da releitura e sem a memória da página, a gravação seguinte também não entra na base trocada`, JSON.stringify({ A: r7b, arquivo: i7b.slice(-3) }));
      // 7c · a base original volta: grava nela e a faixa some
      await porTxt(orig7); const r7c = await grava(A), i7c = await ids(), fx7c = await faixa();
      caso(i7c.includes('apX-' + rota) && !i7c.includes('outra-base') && r7c.fila === 0 && !r7c.erro && fx7c === null, `${n} · 7c a base original volta à pasta: a fila grava nela e a faixa some`, JSON.stringify({ A: r7c, fx7c, arquivo: i7c.slice(-3) }));
      // 7d · trocada de novo; a pessoa confirma "Gravar na base que está agora na pasta": grava nela
      await A.f.evaluate(() => { window.__trava.modo = 'troca'; }); await poe(A, 'apY-' + rota); const r7d0 = await grava(A);
      await A.f.evaluate(() => typeof vacTrocaGravar === 'function' && vacTrocaGravar(Store)); await A.f.waitForFunction(() => !Store.saving, null, { timeout: 20000 }).catch(() => { }); const r7d = await solto(), i7d = await ids();
      caso(/trocada por outra/.test(r7d0.erro) && i7d.includes('apY-' + rota) && i7d.includes('outra-base') && r7d.fila === 0 && !r7d.erro, `${n} · 7d a pessoa confirma: grava na base que está agora na pasta`, JSON.stringify({ antes: r7d0, A: r7d, arquivo: i7d.slice(-3) }));
      // 7e · trocada de novo; "Baixar as alterações e ler a base atual": baixa, a fila sai, a base não muda e a recusa sai
      await A.f.evaluate(() => { window.__trava.modo = 'troca'; }); await poe(A, 'apZ-' + rota); const r7e0 = await grava(A), antes7e = await lerTxt();
      const [dl] = await Promise.all([A.p.waitForEvent('download', { timeout: 15000 }).catch(() => null), A.f.evaluate(() => typeof vacTrocaBaixar === 'function' && vacTrocaBaixar(Store))]);
      const r7e = await solto(), i7e = await ids(), depois7e = await lerTxt(), guard7e = await A.f.evaluate(() => typeof vacTroca === 'undefined' ? 'sem vacTroca' : vacTroca.esperada(Store));
      caso(/trocada por outra/.test(r7e0.erro) && !!dl && /recuperacao-/.test(dl ? dl.suggestedFilename() : '') && r7e.fila === 0 && !i7e.includes('apZ-' + rota) && depois7e === antes7e && !guard7e,
        `${n} · 7e baixar e ler a base atual: arquivo baixado, a fila sai, nada gravado e a recusa sai`, JSON.stringify({ antes: r7e0, A: r7e, dl: dl && dl.suggestedFilename(), guard7e, arquivo: i7e.slice(-3) }));
    });
  }
  if (falhas.length) { console.error(`\n${falhas.length} vermelho(s)`); process.exit(1); }
  console.log('ok atualizacao-perdida');
})().catch(e => { console.error(e); process.exit(1); });
