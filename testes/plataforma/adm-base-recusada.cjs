// Plataforma 3.2.133 · Administração: gravação recusada (achados do juiz da 3.2.132). Dados fictícios. Prova:
//  1. com alteração pendente, a base que muda entre a leitura e a gravação não é sobrescrita: de versão mais nova, recusa; de outra estação, preserva a dela;
//  2. sem pendência, base mais nova que chega nesse intervalo também é recusada, sem virar pendência;
//  3. gravação recusada nunca diz que a alteração foi aplicada;
//  4. "Salvar módulos" e "Salvar links" recusados avisam, não deixam erro sem tratamento e não mudam a lista deste navegador.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
(async () => {
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => Store.mode === 'pasta' && Vers.dados && !Vers._p, null, { timeout: 30000 });   // a abertura grava 'Versões das páginas' sozinha
    const r = await f.evaluate(async () => {
      const h = () => parent.fixtureDir.getFileHandle('portal-base.json'), arq = async () => JSON.parse(await (await (await h()).getFile()).text()), esc = async o => { const w = await (await h()).createWritable(); await w.write(JSON.stringify(o)); await w.close(); };
      const copia = o => JSON.parse(JSON.stringify(o)), avisos = [], t0 = window.toast; window.toast = (...x) => { avisos.push(String(x[0])); return t0(...x); };
      const a = await arq(), out = {}, dl = window.downloadBlob; let baixou = 0; let copiaBx = new Blob(['{}']); window.downloadBlob = b => { baixou++; copiaBx = b; };
      const prepara = async pend => { await esc(a); avisos.length = 0; baixou = 0; Store.B = Store.fix(copia(a)); Store.mod = null; Store.pending = pend; Store.pendFrom = a.rev; if (pend) Store.B.zzPendente = 'P'; await Store.idb.set('base', Store.B); await Store.idb.set('pending', { p: pend, from: a.rev }); };
      // a base muda logo depois da primeira leitura da gravação
      const comTroca = async nova => { const orig = Store.readRemote; let n = 0; Store.readRemote = async function (...x) { const v = await orig.apply(this, x); if (++n === 1) await esc(nova); return v; }; let erro = ''; try { await Store.commit('alteração de teste', B => { B.zzLocal = 'L'; }); } catch (e) { erro = e.message; } Store.readRemote = orig; const c = await arq(); return { recusou: /mais nova/.test(erro), v: c.schemaVersion, novo: c.campoNovo, externo: c.zzExterno, gravou: c.zzLocal, pendente: Store.pending, tela: Store.B.zzLocal, guardada: Store.B.zzPendente, baixou, aplicada: avisos.some(x => /foi aplicada/.test(x)), avisou: avisos.some(x => /mais nova da página/.test(x)) }; };
      await prepara(true); out.pendNova = await comTroca({ ...a, schemaVersion: 99, campoNovo: 'NAO-APAGAR' });
      await prepara(true); out.pendOutra = await comTroca({ ...a, rev: a.rev + 1, zzExterno: 'E' });
      out.copiaCompleta = await (async () => { const c = JSON.parse(await copiaBx.text()); return c.zzPendente === 'P' && c.zzLocal === 'L'; })();
      // já na primeira leitura: base mais nova com revisão maior não descarta a pendência
      await prepara(true); await esc({ ...a, rev: a.rev + 1, schemaVersion: 99, campoNovo: 'NAO-APAGAR' }); let e1 = ''; try { await Store.commit('alteração de teste', B => { B.zzLocal = 'L'; }); } catch (x) { e1 = x.message; }
      out.pendRevMaior = { recusou: /mais nova/.test(e1), v: (await arq()).schemaVersion, pendente: Store.pending, guardada: Store.B.zzPendente, tela: Store.B.zzLocal, baixou, avisos: avisos.length, noIdb: (await Store.idb.get('pending') || {}).p };
      // outra estação grava antes da primeira leitura e a base mais nova chega no intervalo: só o aviso da recusa
      await prepara(false); await esc({ ...a, rev: a.rev + 1, zzExterno: 'E' }); out.duasTrocas = await comTroca({ ...a, rev: a.rev + 2, schemaVersion: 99, campoNovo: 'NAO-APAGAR' });
      // aplicada de verdade sobre a de outra estação: o aviso continua
      await prepara(false); await esc({ ...a, rev: a.rev + 1, zzExterno: 'E' }); await Store.commit('alteração de teste', B => { B.zzLocal = 'L'; }); { const c = await arq(); out.aplicadaMesmo = { externo: c.zzExterno, gravou: c.zzLocal, aplicada: avisos.some(x => /foi aplicada/.test(x)) }; }
      await prepara(false); out.semNova = await comTroca({ ...a, schemaVersion: 99, campoNovo: 'NAO-APAGAR' });
      await prepara(false); await esc({ ...a, rev: a.rev + 1, schemaVersion: 99, campoNovo: 'NAO-APAGAR' }); let e = ''; try { await Store.commit('alteração de teste', B => { B.zzLocal = 'L'; }); } catch (x) { e = x.message; }
      out.revMaior = { recusou: /mais nova/.test(e), v: (await arq()).schemaVersion, aplicada: avisos.some(x => /foi aplicada/.test(x)), avisou: avisos.some(x => /mais nova da página/.test(x)) };
      await prepara(false); window.downloadBlob = dl; window.__avisos = avisos; window.__base = a; window.__esc = esc; window.__prepara = prepara; window.__arq = arq; window.__soltos = []; addEventListener('unhandledrejection', ev => { setTimeout(() => { if (!ev.defaultPrevented) __soltos.push(String(ev.reason && ev.reason.message || ev.reason)); }); });
      return out;
    });
    const nada = undefined;
    assert.deepEqual(r.pendNova, { recusou: true, v: 99, novo: 'NAO-APAGAR', externo: nada, gravou: nada, pendente: true, tela: nada, guardada: 'P', baixou: 0, aplicada: false, avisou: true }, 'pendência + base mais nova no intervalo: ' + JSON.stringify(r.pendNova));
    assert.deepEqual(r.pendOutra, { recusou: false, v: 1, novo: nada, externo: 'E', gravou: 'L', pendente: false, tela: 'L', guardada: nada, baixou: 1, aplicada: false, avisou: false }, 'pendência + outra estação no intervalo: ' + JSON.stringify(r.pendOutra));
    assert.deepEqual(r.semNova, { recusou: true, v: 99, novo: 'NAO-APAGAR', externo: nada, gravou: nada, pendente: false, tela: nada, guardada: nada, baixou: 0, aplicada: false, avisou: true }, 'sem pendência + base mais nova no intervalo: ' + JSON.stringify(r.semNova));
    assert.equal(r.copiaCompleta, true, 'a cópia _NAO-GRAVADO traz a pendência e a alteração nova (que pode depender dela)');
    assert.deepEqual(r.pendRevMaior, { recusou: true, v: 99, pendente: true, guardada: 'P', tela: nada, baixou: 0, avisos: 1, noIdb: true }, 'pendência + base mais nova já na primeira leitura: ' + JSON.stringify(r.pendRevMaior));
    assert.deepEqual([r.duasTrocas.recusou, r.duasTrocas.v, r.duasTrocas.aplicada, r.duasTrocas.avisou], [true, 99, false, true], 'duas trocas seguidas: ' + JSON.stringify(r.duasTrocas));
    assert.deepEqual(r.aplicadaMesmo, { externo: 'E', gravou: 'L', aplicada: true }, 'aplicada sobre a de outra estação: ' + JSON.stringify(r.aplicadaMesmo));
    console.log('ok base que muda entre a leitura e a gravação não é sobrescrita, com ou sem pendência');
    assert.deepEqual(r.revMaior, { recusou: true, v: 99, aplicada: false, avisou: true }, 'recusada não diz que foi aplicada: ' + JSON.stringify(r.revMaior));
    console.log('ok gravação recusada avisa a recusa e não diz que foi aplicada');
    // botões de Configuração da Administração
    await f.evaluate(() => { window.confirm = () => true; Cad.podeEditar = () => true; });
    for (const [bt, chave] of [['#mSave', 'vac.sistemas'], ['#mLinksOk', 'vac.links']]) {
      const x = await f.evaluate(async ([bt, chave]) => {
        await __prepara(false); App.show('config'); const b = document.querySelector(bt); if (!b) return { falta: bt };
        await __esc({ ...__base, schemaVersion: 99, campoNovo: 'NAO-APAGAR' }); const antes = localStorage.getItem(chave); __avisos.length = 0; __soltos.length = 0;
        const campo = document.querySelector(bt === '#mSave' ? '#mDias' : '#mLinks'); if (campo) { campo.value = campo.type === 'number' ? '17' : 'Teste | https://exemplo.invalid/'; campo.dispatchEvent(new Event('input', { bubbles: true })); }
        b.click(); await new Promise(r => setTimeout(r, 1200)); const c = await __arq();
        return { v: c.schemaVersion, novo: c.campoNovo, avisou: __avisos.some(t => /mais nova da página/.test(t)), salvou: __avisos.some(t => /salvo/.test(t)), soltos: __soltos.slice(), navegadorIgual: localStorage.getItem(chave) === antes };
      }, [bt, chave]);
      assert.deepEqual(x, { v: 99, novo: 'NAO-APAGAR', avisou: true, salvou: false, soltos: [], navegadorIgual: true }, bt + ' recusado: ' + JSON.stringify(x));
    }
    // enviar logo recusado: um aviso só, sem a caixa de alerta
    const lg = await f.evaluate(async () => { await __prepara(false); App.show('config'); await __esc({ ...__base, schemaVersion: 99 }); __avisos.length = 0; __soltos.length = 0; let caixas = 0; window.alert = () => { caixas++; }; const cv = document.createElement('canvas'); cv.width = cv.height = 8; const bl = await new Promise(r => cv.toBlob(r)), dt = new DataTransfer(); dt.items.add(new File([bl], 'logo.png', { type: 'image/png' })); const i = document.querySelector('#cLogo'); if (!i) return 'sem #cLogo'; i.files = dt.files; i.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 1200)); return { caixas, avisos: __avisos.length, soltos: __soltos.length }; });
    assert.deepEqual(lg, { caixas: 0, avisos: 1, soltos: 0 }, 'logo recusada: ' + JSON.stringify(lg));
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok Salvar módulos e Salvar links recusados: avisam, sem erro solto e sem mudar a lista deste navegador');
  });
})().catch(e => { console.error(e); process.exit(1); });
