// ORIGEM-VOLTA (28/12/2026): a pessoa troca de pasta enquanto uma releitura ou gravação da pasta antiga ainda espera. A chamada antiga terminava depois e devolvia
// a origem à pasta antiga: a alteração seguinte nascia com a origem errada, não gravava ("Há alterações pendentes de outra pasta") e ia para a pasta antiga na volta.
// Paradas, Equipamentos, Iniciativas e Linha 360°. Cada espera é segurada e solta pelo teste, sem depender de tempo. Dados fictícios. Uso: node origem-volta.cjs [módulo]
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [], ANTIGA = /pendentes de outra pasta|pasta mudou|não foi confirmada|não confirmou/i;
/* ferramentas dentro do quadro */
const prepara = async () => {
  const raiz = await navigator.storage.getDirectory(), P = n => raiz.getDirectoryHandle(n), t = window.__t = {}, ids = () => (Store.queue || []).map(o => o.qid);
  t.dormir = ms => new Promise(r => setTimeout(r, ms));
  t.quieto = async () => { for (let i = 0; i < 1500 && (Store.saving || Store.again || Store._lendoN || Store.queue.length); i++) await t.dormir(20); clearTimeout(Store.t); };
  t.um = await P('Somente-Ficticio'); t.dois = await P('Pasta Dois'); t.avisos = []; const T0 = window.toast; window.toast = (m, ...a) => { t.avisos.push(String(m)); return T0(m, ...a); };
  t.perguntas = []; window.confirm = m => { t.perguntas.push(m); return true; };
  /* segura a primeira chamada que passa em quando(); depois=true: já fez o trabalho e só o retorno espera */
  t.segura = (alvo, nome, quando = () => true, depois = true) => { const O = alvo[nome]; let solta, chegou, uma = true; const g = new Promise(r => solta = r), c = new Promise(r => chegou = r);
    alvo[nome] = async function (...a) { const meu = uma && quando.apply(this, a); if (meu) uma = false; if (meu && !depois) { chegou(); await g; } const v = await O.apply(this, a); if (meu && depois) { chegou(); await g; } return v; };
    return { chegou: Promise.race([c, t.dormir(8000).then(() => { throw new Error('a espera em ' + nome + ' não aconteceu'); })]), solta, fim: () => { alvo[nome] = O; } }; };
  t.origens = [await vacOrigemPasta(t.um), await vacOrigemPasta(t.dois)];
  t.ler = async d => { try { return JSON.parse(await (await (await (await d.getDirectoryHandle('00. Bases')).getFileHandle(PAGE.baseFile)).getFile()).text()); } catch (e) { if (e.name === 'NotFoundError') return null; throw e; } };
  t.tem = async (d, id) => ((await t.ler(d)) || { auditoria: [] }).auditoria.filter(a => a.id === id).length;
  /* grava e espera acabar. Store.save() com outra gravação em curso (a adiada de 200 ms) volta na hora, sem ter gravado: ler logo depois dava falha falsa no CI */
  t.grava = async () => { await Store.save(); await t.quieto(); };
  /* começa sempre ligado à pasta 1, sem nada na fila */
  t.comeca = async () => { for (let i = 0; i < 150 && (Store.saving || Store.again || Store._lendoN || Store.queue.length); i++) await t.dormir(20); clearTimeout(Store.t);
    if (Store.queue.length || (Store.outrasFilas || []).length) { Object.assign(Store, { queue: [], outrasFilas: [], origem: '', lastErr: '' }); await Store.cache(); }   /* só depois de um caso que falhou: um não atrapalha o outro */
    if (Store.origem !== t.origens[0] || Store.dir.name !== t.um.name) await Store.usar(t.um); await t.quieto(); t.avisos.length = 0; t.perguntas.length = 0; };
  t.foto = () => ({ dir: Store.dir && Store.dir.name, origem: t.origens.indexOf(Store.origem), filaOrigem: t.origens.indexOf(Store.fila.origem), fora: (Store.outrasFilas || []).length, erro: Store.lastErr || Store.readErr || '', avisos: t.avisos.slice(), perguntas: t.perguntas.length });
  /* a alteração feita depois da troca: onde nasce, onde grava */
  t.altera = async faz => { const [id] = await eval('(' + faz + ')')('ov' + Math.random().toString(36).slice(2, 7)); clearTimeout(Store.t); const nasceu = t.origens.indexOf(Store.queue.at(-1)._pasta); await t.grava();
    if (ids().includes(id)) { await Store.usar(t.um).catch(() => {}); clearTimeout(Store.t); await t.grava(); return { nasceu, naUm: 0, naDois: await t.tem(t.dois, id), naFila: true, naVoltaFoiParaUm: await t.tem(t.um, id), foto: t.foto() }; }   /* o defeito: ao voltar à pasta antiga, a alteração da nova era gravada nela */
    return { nasceu, naUm: await t.tem(t.um, id), naDois: await t.tem(t.dois, id), naFila: ids().includes(id), foto: t.foto() }; };
};
const certo = (r, n) => { assert.deepEqual([r.nasceu, r.naUm, r.naDois, r.naFila], [1, 0, 1, false], n + ': a alteração nasce e grava só na pasta 2: ' + JSON.stringify(r)); limpo(r.foto, n); };
const limpo = (f, n) => { assert.deepEqual([f.dir, f.origem, f.filaOrigem], ['Pasta Dois', 1, 1], n + ': pasta e origem são a 2: ' + JSON.stringify(f)); assert.ok(![f.erro, ...f.avisos].some(x => ANTIGA.test(x)), n + ': sem aviso falso: ' + JSON.stringify(f)); };
(async () => {
  for (const mod of abas.MOD.filter(m => ['paradas', 'equip', 'inic', 'linha'].includes(m[0]))) { if (process.argv[2] && process.argv[2] !== mod[0]) continue;
    const faz = mod[3].toString();
    await abas(mod, 1, async (T, [A]) => {
      await A.f.evaluate(prepara);
      const caso = async (nome, fn, conf) => { try { await A.f.evaluate(() => __t.comeca()); conf(await A.f.evaluate(fn, faz), nome); console.log('ok ' + mod[0] + ': ' + nome); } catch (e) { falhas.push(mod[0] + ' · ' + nome); console.error('FALHA ' + mod[0] + ': ' + nome + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 700)); } };

      await caso('releitura antiga presa ao identificar a pasta', async faz => { const s = __t.segura(window, 'vacOrigemPasta'), rel = Store.reload(); await s.chegou; await Store.usar(__t.dois); s.solta(); await rel; s.fim(); return __t.altera(faz); }, certo);

      await caso('alteração feita na pasta nova antes de a releitura antiga acabar', async faz => { const s = __t.segura(window, 'vacOrigemPasta'), rel = Store.reload(); await s.chegou; await Store.usar(__t.dois);
        const [id] = eval('(' + faz + ')')('ovm'); clearTimeout(Store.t); s.solta(); await rel; s.fim(); const foto = __t.foto(); await __t.grava(); return { nasceu: 1, naUm: await __t.tem(__t.um, id), naDois: await __t.tem(__t.dois, id), naFila: Store.queue.some(o => o.qid === id), foto }; }, certo);

      await caso('releitura antiga presa ao comparar as pastas', async faz => { const era = Store._pastaAbertura; Store._pastaAbertura = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
        const s = __t.segura(FileSystemHandle.prototype, 'isSameEntry'), rel = Store.reload(); try { await s.chegou; await Store.usar(__t.dois); s.solta(); await rel; } finally { s.solta(); s.fim(); Store._pastaAbertura = era; } return __t.altera(faz); }, certo);

      await caso('releitura começa enquanto a troca espelha a fila', async faz => { const s = __t.segura(Store.fila, 'espelhar', () => Store.origem === __t.origens[1]), us = Store.usar(__t.dois); await s.chegou; const rel = Store.reload(); await __t.dormir(300); s.solta(); await Promise.all([us, rel]); s.fim(); return __t.altera(faz); }, certo);

      await caso('gravação antiga presa ao identificar a pasta', async faz => { const s = __t.segura(window, 'vacOrigemPasta'), sv = Store.save(); await s.chegou; await Store.usar(__t.dois); const [id] = eval('(' + faz + ')')('ovg'); clearTimeout(Store.t); s.solta(); await sv;
        for (let i = 0; i < 200 && (Store.saving || Store.again || Store.queue.length); i++) await __t.dormir(20); return { nasceu: 1, naUm: await __t.tem(__t.um, id), naDois: await __t.tem(__t.dois, id), naFila: Store.queue.some(o => o.qid === id), foto: __t.foto() }; }, certo);

      await caso('gravação antiga, sem fila, presa depois de ler: não escreve na pasta nova nem marca a nova como a antiga', async () => {
        const nome = Store.findBase ? 'findBase' : 'ler', antes = [JSON.stringify(await __t.ler(__t.um)), JSON.stringify(await __t.ler(__t.dois))], cil = window.cilGrava;
        const L = Store[nome]; Store[nome] = async function (...a) { const r = await L.apply(this, a); const o = r && (r.obj || r); if (o && Store.origem === __t.origens[0] && !__t._velho) { __t._velho = 1; o.appVersion = 'anterior'; } return r; };
        const s = __t.segura(Store, nome), sv = Store.save(); await s.chegou; const us = Store.usar(__t.dois); await us; const deu = JSON.stringify(await __t.ler(__t.dois)) === antes[1]; s.solta(); await sv; for (let i = 0; i < 200 && (Store.saving || Store.again); i++) await __t.dormir(20); s.fim(); Store[nome] = L; delete __t._velho;
        const d = await __t.ler(__t.dois); return { rev: d.rev - JSON.parse(antes[1]).rev, deu, tela: Store.data.revId === d.revId, foto: __t.foto(), base: d.baseId === JSON.parse(antes[1]).baseId }; },
      (r, n) => { limpo(r.foto, n); assert.ok(r.tela, n + ': a tela mostra a base da pasta 2'); assert.ok(r.base, n + ': a base da pasta 2 é a dela'); });

      await caso('gravação antiga numa pasta sem base não cria a base na pasta nova, também sem base', async () => {
        const raiz = await navigator.storage.getDirectory(), v = await raiz.getDirectoryHandle('Vazia', { create: true }), nome = Store.findBase ? 'findBase' : 'ler', era = Store.dir;
        /* a gravação da pasta 1 leu "sem base" (null) e espera; a pessoa conecta a pasta vazia e a pergunta "Criar?" recebe Cancelar */
        const L = Store[nome]; let um = true; Store[nome] = async function (...a) { const r = await L.apply(this, a); if (um && Store.origem === __t.origens[0]) { um = false; return null; } return r; };
        const s = __t.segura(Store, nome), k = Store.conhecida, V = window.vacBaseVoltou; Store.conhecida = () => null; const sv = Store.save(); await s.chegou;
        const conf = window.confirm; window.confirm = () => true; const s2 = __t.segura(window, 'vacBaseParecida'), us = Store.usar(v); await s2.chegou; s.solta(); await sv; const nasceu = !!(await __t.ler(v).catch(() => null)); window.confirm = () => false; s2.solta(); await us; s.fim(); s2.fim(); Store[nome] = L; Store.conhecida = k; window.confirm = conf;
        const criou = !!(await __t.ler(v).catch(() => null)); await raiz.removeEntry('Vazia', { recursive: true }); return { nasceu, criou, dir: Store.dir.name, origem: __t.origens.indexOf(Store.origem) }; },
      (r, n) => assert.deepEqual(r, { nasceu: false, criou: false, dir: 'Somente-Ficticio', origem: 0 }, n));

      await caso('alteração feita na pasta de antes durante a troca: a troca é recusada e ela grava na pasta dela', async faz => { const era = Store._pastaAbertura; Store._pastaAbertura = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
        const s = __t.segura(FileSystemHandle.prototype, 'isSameEntry'); let erro = '', id; try { const us = Store.usar(__t.dois).catch(e => { erro = e.message; }); await s.chegou; [id] = eval('(' + faz + ')')('ova'); clearTimeout(Store.t); s.solta(); await us; } finally { s.solta(); s.fim(); Store._pastaAbertura = era; }
        await __t.grava(); return { erro: /pendentes de outra pasta/.test(erro), naUm: await __t.tem(__t.um, id), naDois: await __t.tem(__t.dois, id), dir: Store.dir.name, origem: __t.origens.indexOf(Store.origem), fora: Store.outrasFilas.length }; },
      (r, n) => assert.deepEqual(r, { erro: true, naUm: 1, naDois: 0, dir: 'Somente-Ficticio', origem: 0, fora: 0 }, n));

      await caso('duas escolhas: a mais antiga termina por último e não vence', async faz => { const tres = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta Tres', { create: true }), s = __t.segura(window, 'vacOrigemPasta'), velha = Store.usar(tres); await s.chegou; await Store.usar(__t.dois); s.solta(); await velha; s.fim(); return __t.altera(faz); }, certo);

      await caso('página escondida abre enquanto outra pasta é escolhida: vale a escolhida, sem perguntar pela vazia', async faz => { const raiz = await navigator.storage.getDirectory(), v = await raiz.getDirectoryHandle('Vazia', { create: true }), N = window.vacNaTela; let tela = false, s; window.vacNaTela = () => tela;
        try { await Store.usar(v); s = __t.segura(window, 'vacOrigemPasta', h => (h.__vacRaiz ? h.raiz : h).name === 'Pasta Dois'); const us = Store.usar(__t.dois); await s.chegou; tela = true; await __t.dormir(1000); s.solta(); await us; } finally { window.vacNaTela = N; s && s.solta(); s && s.fim(); }
        const perguntas = __t.perguntas.length; await raiz.removeEntry('Vazia', { recursive: true }); return { ...(await __t.altera(faz)), perguntas }; }, (r, n) => { certo(r, n); assert.equal(r.perguntas, 0, n); });

      await caso('confirmada que ia voltar à fila (R-01) fica retida para a pasta dela', async faz => { const r = await (async () => { const [id] = eval('(' + faz + ')')('ovr'); clearTimeout(Store.t); await __t.grava(); return id; })();
        /* outra estação gravou por cima: a base da pasta 1 volta sem ela */
        const b = await __t.ler(__t.um); b.auditoria = b.auditoria.filter(a => a.id !== r); const w = await (await (await __t.um.getDirectoryHandle('00. Bases')).getFileHandle(PAGE.baseFile)).createWritable(); await w.write(JSON.stringify(b)); await w.close();
        const s = __t.segura(Store.fila, 'esquecer'), rel = Store.reload(); await s.chegou; await Store.usar(__t.dois); s.solta(); await rel; s.fim(); const foto = __t.foto(), retida = Store.outrasFilas.some(o => o.qid === r), naTela = Store.queue.some(o => o.qid === r);
        await Store.usar(__t.um); await __t.quieto(); return { retida, naTela, foto, naUm: await __t.tem(__t.um, r), naDois: await __t.tem(__t.dois, r) }; },
      (r, n) => { limpo(r.foto, n); assert.deepEqual([r.retida, r.naTela, r.naUm, r.naDois], [true, false, 1, 0], n + ': ' + JSON.stringify(r)); });

      await caso('releitura antiga presa nas confirmadas não põe a base da pasta 1 na tela da 2', async faz => { const s = __t.segura(Store.fila, 'confirmadas'), rel = Store.reload(); await s.chegou; await Store.usar(__t.dois); s.solta(); await rel; s.fim(); const d = await __t.ler(__t.dois), tela = Store.data.revId === d.revId, k = Store.conhecida(); return { ...(await __t.altera(faz)), tela, conhece: !!k && k.revId === d.revId }; },
      (r, n) => { certo(r, n); assert.deepEqual([r.tela, r.conhece], [true, true], n + ': tela e última base conhecida são da pasta 2'); });

      await caso('pasta escolhida enquanto a página abre: a guardada não volta por cima', async faz => { await IDB.set('pasta', __t.um); Object.assign(Store, { dir: null, dirName: '', perm: false, origem: '', _usarVez: 0 });
        const s = __t.segura(IDB, 'get', k => k === 'pasta'), ab = Store.init(); await s.chegou; await Store.usar(__t.dois); s.solta(); await ab; s.fim(); return __t.altera(faz); }, certo);

      if (A.erros.length) { falhas.push(mod[0] + ' · erro na página'); console.error('FALHA ' + mod[0] + ': ' + A.erros.join(' | ').slice(0, 500)); }
    }); }
  if (falhas.length) { console.error('Falharam ' + falhas.length + ':\n - ' + falhas.join('\n - ')); process.exit(1); } console.log('ok origem-volta');
})();
