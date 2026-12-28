// LINHA-AUTOR-TARDIO (28/12/2026) · a pessoa muda no meio de uma operação do Linha: vale quem tocou, e o toque seguinte já é da pessoa nova.
// A ordem é forçada: cada espera fica presa até o teste soltar, sem depender de tempo. Página publicada, receptor v8 de verdade em Node, push simulado. Dados fictícios.
const assert = require('assert/strict'), { montar, at, rot, PESSOAS, CFGM, GRAVA } = require('./avisos-base.cjs'), { receptor, chavesAviso } = require('../receptor-sim.cjs');
const HORA = '2026-12-14T10:00', novo = () => receptor({ TOKEN: GRAVA, TOKEN_LEITURA: 'le-ficticio', PASTA_ID: 'x', ...chavesAviso() }, { agora: Date.parse(HORA + ':00-03:00') });
const GENTE = { geradoEm: '2026-12-14T00:00:00Z', perfis: [{ c: 'P1', n: 'Técnico', celular: { op: true, man: true, ges: true, chk: true, enviar: false } }], gente: PESSOAS.map(x => ({ ...x, p: 'P1' })) };
const init = [() => {
  sessionStorage.setItem('linha.aberto', '1'); let sub = null, n = 0, perm = 'default'; const T = window.__t = { solta: {} };
  T.prende = nome => new Promise(ok => { T.solta[nome] = ok; });
  class N {} Object.defineProperty(N, 'permission', { get: () => perm }); N.requestPermission = async () => { if (T.prendePerm) { T.prendePerm = false; await T.prende('perm'); } return perm = 'granted'; };
  Object.defineProperty(window, 'Notification', { configurable: true, value: N });
  const reg = { pushManager: { getSubscription: async () => sub, subscribe: async () => sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/ficticio-' + ++n, unsubscribe: async () => { sub = null; return true; } } }, getNotifications: async () => [], update: async () => {}, addEventListener() {} };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), register: async () => reg, getRegistration: async () => reg, addEventListener() {}, startMessages() {}, controller: null } });
  /* o primeiro pedido ao Drive com este nome (ou ação) espera o teste */
  const f = window.fetch; window.fetch = async (u, o) => { if (T.prendeEnvio && String(o && o.body).includes('"' + T.prendeEnvio + '"')) { T.prendeEnvio = ''; await T.prende('envio'); } return f(u, o); };
}, {}];
(async () => {
  const T = await montar(), falhas = []; let p;
  const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + ': ' + String(e.message).slice(0, 700)); } finally { if (p && !p.isClosed()) await p.context().close(); } };
  const abre = async (R, ls = {}, corpos = []) => p = await T.abrir({ hora: HORA, R, corpos, init, ls: { 'linha.eu': '9002', 'linha.gente': GENTE, ...ls } });
  const ate = async (f, q) => { for (let i = 0; i < 80; i++) { if (await f()) return; await p.clock.runFor(250); await p.waitForTimeout(25); } assert.fail('não aconteceu: ' + q); };
  const presa = n => ate(() => p.evaluate(n => !!__t.solta[n], n), 'prendeu ' + n), solta = n => p.evaluate(n => __t.solta[n](), n), troca = id => p.evaluate(id => { if (!VAC_PERF.assinar(id)) throw new Error('não trocou'); }, id);
  const insc = R => { try { return Object.values(R.json('Checklist/avisos/inscricoes.json').itens).map(x => x.porId); } catch (e) { return []; } }, tx = async () => (await p.locator('#avPush').innerText()).replace(/\s+/g, ' ').trim();
  const pdfs = c => c.filter(x => x.b64).map(x => x.sub);
  try {
    for (const onde of ['na pergunta da permissão', 'na fila das inscrições']) await caso('ativar os avisos, troca ' + onde + ': a pessoa nova não é inscrita, e o toque dela vale', async () => {
      const R = novo(); await abre(R); await p.click('#dados'); await ate(() => p.locator('#avLiga').count(), 'botão');
      if (/permissão/.test(onde)) { await p.evaluate(() => { __t.prendePerm = true; }); await p.click('#avLiga'); await presa('perm'); await troca('9003'); await solta('perm'); }
      else { await p.evaluate(() => { const P = VAC_AVISO_PUSH, v = P.vez; P.vez = f => { P.vez = v; return v.call(P, async () => { await __t.prende('fila'); return f(); }); }; }); await p.click('#avLiga'); await presa('fila'); await troca('9003'); await solta('fila'); }
      await ate(async () => !/Aguarde/.test(await tx()) && /mudou|ativos para/.test(await tx()), 'resposta'); assert.match(await tx(), /desativados.*A pessoa deste celular mudou\. Ative de novo\./); assert.deepEqual(insc(R), []);
      await p.click('#avLiga'); await ate(async () => /ativos para/.test(await tx()), 'o toque da pessoa nova'); assert.match(await tx(), /ativos para Bia/); assert.deepEqual(insc(R), ['9003']); });

    for (const onde of ['na fila', 'no pedido ao Drive']) await caso('ativar os avisos, a pessoa nova toca com o pedido da outra ainda ' + onde + ': fica só a inscrição dela', async () => {
      const R = novo(); await abre(R); await p.click('#dados'); await ate(() => p.locator('#avLiga').count(), 'botão'); await p.evaluate(fila => { const P = VAC_AVISO_PUSH, v0 = P.vez, t0 = P.tira; let dentro = 0; window.__fora = 0;
        /* a limpeza do pedido que não valeu só pode acontecer na vez dele: fora dela, apagaria o endereço que a pessoa nova está criando */
        P.vez = f => v0.call(P, async () => { dentro++; try { return await f(); } finally { dentro--; } }); P.tira = () => { if (!dentro) window.__fora++; return t0.call(P); }; const v = P.vez; if (fila) P.vez = f => { P.vez = v; return v.call(P, async () => { await __t.prende('envio'); return f(); }); }; else __t.prendeEnvio = 'avisoInscrever'; }, onde === 'na fila');
      await p.click('#avLiga'); await presa('envio'); await troca('9003'); await p.evaluate(() => { window.__fim = VAC_AVISO_PUSH.ativar(); }); await p.waitForTimeout(50); await solta('envio');
      assert.deepEqual(await p.evaluate(() => __fim), { ok: true, txt: 'Avisos ativos para Bia neste celular.' }); await ate(async () => /mudou/.test(await tx()), 'aviso da troca'); assert.equal(await p.evaluate(() => __fora), 0, 'limpeza fora da vez'); assert.deepEqual(insc(R), ['9003']); assert.ok(await p.evaluate(async () => VAC_AVISO_PUSH.ligado() && !!await (await navigator.serviceWorker.ready).pushManager.getSubscription()), 'o endereço ficou no aparelho'); });

    const prendePdf = f => p.evaluate(f => { const g = window[f]; window[f] = async L => { window[f] = g; const b = await g(L); await __t.prende('pdf'); return b; }; }, f);
    await caso('PDF de vários técnicos: vai à pasta de quem tocou, e o seguinte à da pessoa nova', async () => {
      const R = novo(), corpos = []; await abre(R, { 'mm.atend': [at('a1', { tec: 'Caio', tecId: '9004', sit: 'pendente' }), at('a2', { tec: 'Rui', tecId: '9005', sit: 'pendente' })] }, corpos); await T.man(p); await prendePdf('gerarPdfLista');
      const vai = () => p.evaluate(() => { window.__fim = arquivoPdfLista(AT.slice()); }); await vai(); await presa('pdf'); await troca('9003'); await solta('pdf'); await p.evaluate(() => __fim.then(() => {}));
      const L = () => pdfs(corpos).filter(s => !/9004|9005/.test(s)); await ate(() => L().length === 1, 'primeiro PDF no Drive'); assert.deepEqual(L(), ['Técnicos/9002 João']);
      await vai(); await ate(() => L().length === 2, 'segundo PDF'); assert.equal(L()[1], 'Técnicos/9003 Bia'); });
    await caso('PDF da rotina sem técnico, tocado sem ninguém escolhido: não vai à pasta de quem chegou depois', async () => {
      const R = novo(), corpos = []; await abre(R, { 'mm.tec': null, 'mm.tecId': null, 'linha.eu': null, 'mm.rotinas': [rot('r1', { tec: '', tecId: '' })] }, corpos); await T.man(p); await p.click('#rotCard'); await p.locator('#rPdf').waitFor(); await prendePdf('gerarPdfRotina');
      await p.click('#rPdf'); await presa('pdf'); await troca('9003'); await solta('pdf'); await ate(() => pdfs(corpos).length === 1, 'PDF no Drive'); assert.deepEqual(pdfs(corpos), ['Técnicos/Sem técnico']); });

    await caso('PDF sem técnico no registro: a pasta leva o ID e o nome de quem tocou, também na troca; homônimos não se misturam', async () => {
      const R = novo(), corpos = [], G = { ...GENTE, gente: [...GENTE.gente, { id: '9102', n: 'João', t: 'T1', p: 'P1' }] }; await abre(R, { 'linha.gente': G, 'mm.cfg': { ...CFGM, pessoas: G.gente }, 'mm.atend': [at('a1', { tec: '', tecId: '', sit: 'pendente' })] }, corpos); await T.man(p); await prendePdf('gerarPdfRotina');
      const vai = (f, x) => p.evaluate(([f, x]) => { window.__fim = f === 'rot' ? arquivoPdfRotina(x) : arquivoPdfLista(x ? [x] : AT.slice()); }, [f, x]), r = rot('r1', { tec: '', tecId: '' }), L = () => pdfs(corpos), n = k => ate(() => L().length === k, k + ' PDF');
      await vai('rot', r); await presa('pdf'); await troca('9102'); await solta('pdf'); await n(1); await vai('rot', r); await n(2); await vai('at'); await n(3); await vai('at', at('a2', { tec: '', tecId: '9004' })); await n(4);
      assert.deepEqual(L(), ['Técnicos/9002 João', 'Técnicos/9102 João', 'Técnicos/9102 João', 'Técnicos/9004 Caio']); });
    await caso('PDF da rotina sem técnico, na tela de quem só conclui: a pasta leva o ID e o nome', async () => {
      const R = novo(), corpos = []; await abre(R, { 'linha.gente': { ...GENTE, perfis: [{ c: 'P1', n: 'Operador', celular: { op: true, man: false, ges: true, chk: true, enviar: false } }] }, 'mm.rotinas': [rot('r1', { tec: '', tecId: '' })] }, corpos); await p.locator('[data-con="man"]').first().click(); await p.locator('#rotCard').click(); await p.click('#rPdf'); await ate(() => pdfs(corpos).length === 1, 'PDF'); assert.deepEqual(pdfs(corpos), ['Técnicos/9002 João']); });
    await caso('envio automático dos itens, o dono do atendimento entra no meio: a marca "Continua no próximo turno" que ele fez em outro celular fica', async () => {
      const R = novo(), corpos = [], a = at('a1', { fim: '', sit: 'andamento' }), item = p => R.post({ token: GRAVA, nome: 'item-mm-a1.json', sub: 'Técnicos/9002 João', tipo: 'application/json', conteudo: JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'item-mm-a1', origem: { n: 'João', id: '9002' }, mt: [], mm: [p], rt: [], item: { k: 'mm', id: 'a1', completo: false } }), item: { k: 'mm', id: 'a1', dia: '2026-12-14', editadoEm: '2026-12-14T11:40:00.000Z' } });
      assert.equal(item({ a: 'manutencao', v: 1, id: 'a1', tec: 'João', tecId: '9002', _continua: { dia: '2026-12-14', turno: 'T1', motivo: 'peca', txt: '', em: '2026-12-14T12:30:00.000Z' } }).ok, true); const marca = () => !!R.json('Gestao/equipe/2026-12-14.json').mm[0]._continua; assert.ok(marca());
      await abre(R, { 'linha.eu': '9003', 'mm.tec': '"Bia"', 'mm.tecId': '"9003"', 'mt.operador': '"Bia"', 'mt.operadorId': '"9003"', 'mm.atend': [a] }, corpos); await p.evaluate(() => { const f = window.fetch; window.fetch = async (u, o) => { if (!(o && o.body)) { window.fetch = f; await __t.prende('cap'); } return f(u, o); }; });
      await p.evaluate(() => VAC_LINHA_BK.itens()); await presa('cap'); await troca('9002'); await solta('cap'); await ate(() => corpos.some(c => c.item), 'item no Drive'); assert.ok(marca(), 'a marca ficou'); assert.equal(JSON.parse(corpos.find(c => c.item).conteudo).origem.id, '9003'); });

    const ADM = { 'linha.gestao.adm': '1', 'linha.gestao.admId': '7001', 'linha.meta': { linha: 'Linha 3', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001', '7002'] } }, adm = id => p.evaluate(id => { if (id) VAC_GESTAO.entrarAdm(id); else VAC_GESTAO.sairAdm(); }, id);
    for (const [n, para] of [['outro ADM entra', '7002'], ['o ADM sai', '']]) await caso('Indicadores publicados, ' + n + ' no meio: o índice diz quem publicou', async () => {
      const R = novo(); await abre(R, ADM); await p.evaluate(() => VAC_GESTAO.atualizar()); await p.evaluate(() => VAC_GESTAO._gravar({ dia: '2026-12-14', plataforma: { oee: .7 }, plataformaEm: '2026-12-14T12:00:00Z' }));
      await p.evaluate(() => { __t.prendeEnvio = '2026-12-14.json'; window.__fim = VAC_GESTAO.atualizar(); }); await presa('envio'); await adm(para); await solta('envio'); const r = await p.evaluate(() => __fim); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(R.json('Gestao/indice.json').por.id, '7001');
      if (!para) return; await p.evaluate(() => VAC_GESTAO._gravar({ dia: '2026-12-14', plataforma: { oee: .8 }, plataformaEm: '2026-12-14T12:30:00Z' })); await p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(R.json('Gestao/indice.json').por.id, '7002', 'a rodada seguinte é do novo'); });
    assert.deepEqual(T.erros, []); assert.deepEqual(T.externos, []);
  } catch (e) { falhas.push(e.message); } finally { await T.fim(); }
  if (falhas.length) { console.error('Falharam ' + falhas.length + ':\n - ' + falhas.join('\n - ')); process.exit(1); }
  console.log('\nTudo ok');
})();
