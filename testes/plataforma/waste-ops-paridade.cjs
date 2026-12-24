// WASTE-FILA · paridade (condição 8 da coordenação, 23/12/2026): antes de trocar as funções de gravação do Waste por operações com nome (OPS),
// cada comando é feito pela tela e a base gravada na pasta é comparada, depois de cada um, com a referência tirada do código anterior
// (waste-ops-paridade.json, gerada com GRAVAR=1 no commit anterior à troca). Só a hora e os ids sorteados são trocados por marcas; todo o resto
// tem de ser igual, byte a byte. Dados fictícios. Uso: node waste-ops-paridade.cjs   ·   GRAVAR=1 node waste-ops-paridade.cjs (refaz a referência)
const assert = require('assert/strict'), fs = require('fs'), path = require('path'), duas = require('./duas-estacoes.cjs');
const REF = path.resolve(__dirname, 'waste-ops-paridade.json');
const amostra = fs.readFileSync(path.resolve(__dirname, '../amostras/kkbc_lista_grupos.txt'), 'utf8'), lista = o => amostra.replace(/114562781/g, o).replace(/USD/g, 'BRL');
// hora → 'T'; id sorteado (uid: base 36, 12 a 14 caracteres, com letra) → I1, I2… na ordem em que aparece; o resto fica como está
function normaliza(d) {
  const ids = new Map(), id = s => { if (!ids.has(s)) ids.set(s, 'I' + (ids.size + 1)); return ids.get(s); };
  const ehId = s => /^[0-9a-z]{12,14}$/.test(s) && /[a-z]/.test(s) && /[0-9]/.test(s), ehHora = s => /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(s);
  const anda = v => { if (typeof v === 'string') return ehHora(v) ? 'T' : ehId(v) ? id(v) : v.replace(/\d{4}-\d\d-\d\dT\d\d:\d\d[:\d.]*Z?/g, 'T');
    if (Array.isArray(v)) return v.map(anda); if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) { if (k === 'op' && typeof v[k] === 'string' && /^w/.test(v[k]) && 'a' in v && 'u' in v) continue; o[ehId(k) ? id(k) : k] = k === 'appVersion' ? 'V' : anda(v[k]); } return o; } return v; };   // a versão do Waste muda a cada entrega; não é comportamento. WASTE-FILA r3: a linha da auditoria leva o id da operação (op: 'w…', sorteado), a prova de que ela já está gravada; não existe no código anterior
  return JSON.stringify(anda(d));
}
(async () => {
  const fotos = [];
  await duas('perdas', 'Módulo Waste', async ({ p, f, erros }) => {
    await f.waitForFunction(() => ST.mode === 'pasta');
    await f.evaluate(async () => { await vacFicha.carregar(true); await WAc.ler(); });   // as ações de Iniciativas entram nos exports (acoesAbertas): lidas antes de começar, para a base não depender do tempo
    const ler = () => p.evaluate(() => __ler('perdas-base.json'));
    await f.evaluate(() => { window.prompt = () => 'conferência'; window.confirm = () => true; downloadJSON = () => {}; window.__esp = async () => { for (let i = 0; i < 200 && (ST.gravando || 0) > 0; i++) await new Promise(r => setTimeout(r, 20)); };
      window.__imp = async (t, per) => { showTab('importar'); document.querySelector('#impPer').value = per; document.querySelector('#impTxt').value = t; await interpretPaste(); for (let i = 0; i < 100 && !document.querySelector('#btnDoImp'); i++) await new Promise(r => setTimeout(r, 20)); for (const c of document.querySelectorAll('#impPrev input[type=checkbox]')) c.checked = true; await doImport(); }; });
    const passo = async (nome, fn, arg) => { await f.evaluate(fn, arg); await f.evaluate(() => __esp()); const d = await ler(), n = normaliza(d); assert.notEqual(n, fotos.length ? fotos.at(-1)[1] : '', nome + ': o passo não gravou nada'); fotos.push([nome, n]); return d; };
    const campo = (sel, v) => `{const e=document.querySelector('${sel}');e.value=${JSON.stringify(v)};e._dig=true;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}`;
    await passo('Configuração', new Function(`showTab('config');renderConfig();${campo('#thPiso', '7')}${campo('#thFinAt', '1234')}return $('#btnSaveCfg').onclick()`));
    await passo('Nomes de cabeçalho', new Function(`showTab('config');renderConfig();const e=$('#cfgAlias');${campo('#cfgAlias', '')};e.value=aliasTxt(CFG()).replace(/^ordem: .*$/m,'ordem: Ordem teste');e._dig=true;e.dispatchEvent(new Event('input',{bubbles:true}));return $('#btnSaveAlias').onclick()`));
    await passo('Nomes de cabeçalho restaurados', () => $('#btnResetAlias').onclick());
    await passo('Tipos de item', new Function(`showTab('config');renderConfig();${campo('#cfgTipos', 'Tipo A\nTipo B')}return $('#btnSaveTipos').onclick()`));
    await passo('Causas', new Function(`showTab('config');renderConfig();${campo('#cfgCausas', 'Causa A: sub 1; sub 2\nCausa B')}return $('#btnSaveCausas').onclick()`));
    let d = await passo('Importação KKBC_ORD', ([t, per]) => __imp(t, per), [lista('555000001'), '2026-11']); assert.ok(d.imports.some(i => (i.arquivo || '') && i.importadas > 0 && d.rows.some(r => r.ordem === '555000001')), 'a importação gravou');
    d = await passo('Importação KKBC_ORD (2ª)', ([t, per]) => __imp(t, per), [lista('555000002'), '2026-11']); assert.ok(d.rows.some(r => r.ordem === '555000002'), 'a 2ª importação gravou');
    d = await passo('Comentário', () => { commentForm('555000001'); $('#cmTxt').value = 'comentário de teste'; return $('#cmSave').onclick(); });
    const cm = d.comments.filter(c => c.ativo !== false).at(-1).id;
    await passo('Comentário editado', id => { commentForm('555000001', '', id); $('#cmTxt').value = 'comentário editado'; return $('#cmSave').onclick(); }, cm);
    await passo('Comentário excluído', id => delComment(id), cm);
    d = await passo('Ação criada', () => { WAc.desvia = () => false; actionForm(null, '555000001'); $('#acDesc').value = 'ação de teste'; $('#acResp').value = 'Pessoa Teste'; $('#acPrazo').value = '2026-12-31'; return $('#acSave').onclick(); });
    const ac = d.actions.at(-1).id;
    await passo('Ação editada', id => { actionForm(id); $('#acSt').value = 'concluída'; $('#acObs').value = 'feito'; return $('#acSave').onclick(); }, ac);
    await passo('Comentário de relatório', async () => { await Report.open({ titulo: 'Teste', subtitulo: '', periodo: '', secoes: [] }, { notaKey: 'teste-nota' }); const t = $('#repCm'); t.value = 'análise de teste'; t.oninput(); await t.onchange(); closeModals(); });
    await passo('Ordem excluída', async () => { excluirOrdem('555000002'); $('#jfTxt').value = 'motivo de teste'; await $('#jfOk').onclick(); });
    await passo('Ordem restaurada', async () => { restaurarOrdem('555000002'); $('#jfTxt').value = 'volta de teste'; await $('#jfOk').onclick(); });
    await passo('Mês fechado', () => closeMonth('2026-11'));
    await passo('Mês reaberto', () => reopenMonth('2026-11'));
    d = await ler(); const imp = d.imports.filter(i => i.status !== 'cancelado').at(-1).id;
    await passo('Importação desfeita', id => undoImport(id), imp);
    const bk = await ler();
    await passo('Comentário (antes de restaurar)', () => { commentForm('555000001'); $('#cmTxt').value = 'antes de restaurar'; return $('#cmSave').onclick(); });
    await passo('Base restaurada de cópia', bk => restoreBase(bk, 'copia.json'), bk);
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  }, ['A']);
  if (process.env.GRAVAR) { fs.writeFileSync(REF, JSON.stringify(fotos.map(([n, t]) => [n, JSON.parse(t)]), null, 1) + '\n'); console.log('referência gravada: ' + fotos.length + ' passos'); return; }
  const ref = JSON.parse(fs.readFileSync(REF, 'utf8')), falhas = [];
  assert.deepEqual(fotos.map(x => x[0]), ref.map(x => x[0]), 'os mesmos passos');
  fotos.forEach(([n, t], i) => { const r = JSON.stringify(ref[i][1]); if (t !== r) { let k = 0; while (k < t.length && t[k] === r[k]) k++; falhas.push(n + ': difere em …' + r.slice(Math.max(0, k - 120), k + 120) + '… × …' + t.slice(Math.max(0, k - 120), k + 120) + '…'); } else console.log('ok ' + n); });
  if (falhas.length) throw new Error(falhas.length + ' passo(s) com base diferente:\n- ' + falhas.join('\n- '));
  console.log('ok waste-ops-paridade');
})().catch(e => { console.error(String(e.stack || e).slice(0, 4000)); process.exit(1); });
