// Avisos do Linha · correções do parecer da parte A (23/12/2026). Dados fictícios.
//  I1. a faixa segue a conta de agora: item fechado, outra pessoa, fim do turno; I2. ocupa espaço próprio, nunca cobre, some com campo em foco e no Início da Manutenção com card;
//  I3. pessoa com turno e sem jornada no celular: texto certo e Continua funciona; I4. na liderança o item marcado é do dia e turno da marca; I5. item cujo dia do turno não tem dado aparece onde está;
//  M. técnico trocado depois da marca, Manutenção escondida, homônimos, rotina sem ID, Voltar na folha, marca futura, aviso dos 7 dias, turno trocado no meio do dia.
const assert = require('assert/strict'), { montar, at, rot, CFGM, CFGO, JOR, PESSOAS, novoReceptor } = require('./avisos-base.cjs');
const ok = m => console.log('ok ' + m), limpo = t => t.replace(/\s+/g, ' ').trim(), H = (h, d = '14') => Date.parse(`2026-12-${d}T${h}:00-03:00`);
const pula = async (p, ate) => { await p.clock.runFor(ate - await p.evaluate(() => Date.now())); await p.waitForTimeout(150); };
const DOIS = [at('an1', { ini: '2026-12-14T10:00', fim: '' }), at('an2', { ini: '2026-12-14T11:00', fim: '' })], EM = '2026-12-15T20:00:00Z', FX = '#avFaixa', and = { _andamento: true };
const tm = (id, tecId, tec, o) => ({ id, eq: 'EQ1', eqn: 'Seladora 2', tec, tecId, tipo: 'corretiva', sit: 'concluida', ...and, ...o }), dia = (d, mm, rt = []) => ({ dia: d, equipeEm: EM, equipe: { mt: [], mm, rt } });
const so = process.argv[2] || '', falhas = [];
(async () => {
  const T = await montar(), caso = async (n, f) => { if (so && !n.startsWith(so)) return; try { await f(); ok(n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + ': ' + String(e.message).slice(0, 500)); } };
  const lider = async (dias, hora, o = {}) => { const p = await T.abrir({ hora, ls: { 'mm.atend': [], ...o } }); await p.evaluate(async L => { for (const d of L) await VAC_GESTAO._gravar(d); }, dias); await p.click('[data-m="ges"]'); await p.click('#gesTabEquipe'); await p.locator('#gesAberto').waitFor(); return p; };
  const noDia = async (p, d) => { while (await p.locator('#gesProx').isEnabled()) await p.click('#gesProx'); for (let i = 0; i < 9 && !(await p.locator('#gesDia').innerText()).includes(d); i++) await p.click('#gesAnt'); return limpo(await p.locator('#gesAberto').innerText()); };
  try {
    await caso('I1 a faixa acompanha a conta, a pessoa e o fim do turno', async () => {
      let p = await T.abrir({ hora: '2026-12-14T14:02', ls: { 'mm.atend': [...DOIS, at('b1', { tecId: '9003', tec: 'Bia', fim: '' })] } }); await p.locator(FX).waitFor(); assert.match(await p.locator(FX).innerText(), /2 para fechar/);
      await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('mm.atend')); L[0].fim = '2026-12-14T14:00'; localStorage.setItem('mm.atend', JSON.stringify(L)); }); await pula(p, H('14:04')); assert.match(await p.locator(FX).innerText(), /1 para fechar/, 'fechou um');
      await p.evaluate(() => localStorage.setItem('mm.tecId', '"9003"')); await pula(p, H('14:06')); assert.equal(await p.locator(FX).count(), 0, 'outra pessoa'); await p.context().close();
      p = await T.abrir({ hora: '2026-12-14T14:02', ls: { 'mm.atend': DOIS } }); await p.locator(FX).waitFor(); await pula(p, H('14:33')); assert.equal(await p.locator(FX).count(), 0, 'o "terminando" não passa do fim'); await p.context().close();
      // voltar ao app refaz a conta na hora, sem esperar a batida
      p = await T.abrir({ hora: '2026-12-14T14:02', ls: { 'mm.atend': DOIS } }); await p.locator(FX).waitFor(); await p.evaluate(() => { localStorage.setItem('mm.atend', '[]'); window.dispatchEvent(new Event('focus')); }); await p.clock.runFor(1500); assert.equal(await p.locator(FX).count(), 0, 'voltar ao app'); await p.context().close();
      // fechar o item dentro da Manutenção também
      p = await T.abrir({ hora: '2026-12-14T14:02', ls: { 'mm.atend': [DOIS[0]] } }); await p.locator(FX).waitFor(); await T.man(p); await p.evaluate(() => { location.hash = '#at/an1'; }); await p.locator('#tec').waitFor(); await p.clock.runFor(700); await p.locator(FX).waitFor();
      await p.evaluate(() => { AT[0].fim = '2026-12-14T14:01'; salvar(); }); await p.clock.runFor(1000); assert.equal(await p.locator(FX).count(), 0, 'fechou o último'); await p.context().close(); });

    await caso('I2 a faixa empurra o conteúdo, some com campo em foco e não aparece no Início da Manutenção', async () => {
      let p = await T.abrir({ hora: '2026-12-14T14:02', w: 360, h: 640, ls: { 'mm.atend': DOIS } }); await p.locator(FX).waitFor();
      const cobre = () => p.evaluate(() => { const f = document.querySelector('#avFaixa'), r = f.getBoundingClientRect(); return { pos: getComputedStyle(f).position, sobre: [...document.querySelectorAll('button,a,input,select,textarea,label,h1,h2')].filter(e => e.offsetParent && !f.contains(e) && !e.closest('#vacBar')).filter(e => { const b = e.getBoundingClientRect(); return b.bottom > r.top + 1 && b.top < r.bottom - 1 && b.right > r.left && b.left < r.right; }).map(e => e.id || e.textContent.trim().slice(0, 20)) }; });
      assert.deepEqual(await cobre(), { pos: 'static', sobre: [] }, 'menu'); for (const [w, h] of [[360, 640], [390, 844]]) { await p.setViewportSize({ width: w, height: h }); assert.ok(await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight), 'menu sem rolagem com a faixa ' + w); } await T.foto(p, 'faixa-menu'); await p.setViewportSize({ width: 360, height: 640 });
      await p.click('#avFecha'); await p.locator('#lem').waitFor(); await p.context().close();   // "Abrir direto" volta quando a faixa sai
      // o pior caso do menu: card do dia, aviso de fila e o texto mais comprido
      const q = await T.abrir({ hora: '2026-12-14T14:02', w: 360, h: 640, ls: { 'linha.dia': { dia: '2026-12-14' }, 'mm.atend': [...DOIS, at('fa', { ini: '2026-12-14T09:00', fim: '2026-12-14T09:30', oque: '' })], 'mm.rotinas': [rot('r1', {})] } }); await q.locator(FX).waitFor(); assert.match(await q.locator(FX).innerText(), /para fechar.*rotina/);
      await q.evaluate(() => { const f = document.getElementById('filaAlerta'); f.textContent = '51 PDFs esperando envio ao Drive, 51 há mais de 30 dias. Veja em Dados e envio.'; f.hidden = false; });
      for (const [w, h] of [[360, 640], [390, 844], [412, 915]]) { await q.setViewportSize({ width: w, height: h }); await q.waitForTimeout(80); assert.ok(await q.evaluate(() => document.documentElement.scrollHeight - innerHeight) <= 0, 'pior caso sem rolagem ' + w + ': ' + await q.evaluate(() => document.documentElement.scrollHeight - innerHeight)); } await T.foto(q, 'faixa-menu-cheio'); await q.context().close();
      p = await T.abrir({ hora: '2026-12-14T14:02', w: 360, h: 640, ls: { 'mm.atend': DOIS } }); await p.locator(FX).waitFor();
      await T.man(p); await p.locator('#avCard').waitFor(); await p.clock.runFor(1500); assert.equal(await p.locator(FX).count(), 0, 'no Início o card já diz');
      for (const h of ['#rot', '#hist', '#equipe', '#at/an1']) { await p.evaluate(h => { location.hash = h; }, h); await p.clock.runFor(700); await p.locator(FX).waitFor(); assert.deepEqual(await cobre(), { pos: 'static', sobre: [] }, h); } await T.foto(p, 'faixa-atendimento'); await p.setViewportSize({ width: 360, height: 340 });
      await p.focus('#tec'); await p.clock.runFor(700); assert.equal(await p.locator(FX).count(), 0, 'campo em foco'); assert.equal(await p.evaluate(() => document.activeElement.id), 'tec'); await p.evaluate(() => document.activeElement.blur()); await p.clock.runFor(900); await p.locator(FX).waitFor(); await p.context().close(); });

    await caso('I3 turno sem jornada no celular: texto certo, Continua funciona e linha.avisos.jornadas vale', async () => {
      const semJ = { ...CFGO, jornadas: [], turnos: [] }; let p = await T.abrir({ ls: { 'mt.cfg': semJ, 'mm.atend': [DOIS[0], at('nt', { ini: '2026-12-13T23:30', fim: '' })] } }); await T.man(p); await p.click('#avCard'); await p.locator('#avLista').waitFor();
      let t = await p.locator('#avLista').innerText(); assert.match(t, /Horário do turno não está neste celular\. Peça o cadastro atualizado\./); assert.doesNotMatch(t, /sem turno no cadastro/i); await T.foto(p, 'sem-jornada');
      for (const id of ['an1', 'nt']) { await p.click(`[data-avi="${id}"] [data-avc]`); await p.click('[data-avm="peca"]'); await p.click('#avSim'); await p.locator(`[data-avg="continua"] [data-avi="${id}"]`).waitFor(); }
      const m = await p.evaluate(() => JSON.parse(localStorage.getItem('mm.continua'))); assert.deepEqual([m.an1.dia, m.an1.turno, m.nt.dia], ['2026-12-14', 'T1', '2026-12-13'], 'o dia do início'); await p.evaluate(() => VAC_LINHA.voltar()); await p.locator('#avCont').waitFor(); assert.equal(await p.locator('#avCard').count(), 0); await p.context().close();
      p = await T.abrir({ ls: { 'mt.cfg': semJ, 'linha.avisos': { jornadas: JOR }, 'mm.atend': [DOIS[0]] } }); await T.man(p); assert.match(await p.locator('#avCard').innerText(), /Turno termina às 14:30/); await p.context().close();
      p = await T.abrir({ ls: { 'mm.atend': [at('s1', { tecId: '9005', tec: 'Rui', fim: '' })], 'mm.tecId': '"9005"', 'mm.tec': '"Rui"' } }); await T.man(p); await p.click('#avCard'); assert.match(await p.locator('#avLista').innerText(), /sem turno no cadastro/i); await p.context().close(); });

    await caso('I4 liderança: o item marcado conta no dia e turno da marca', async () => {
      const mk = { _continua: { dia: '2026-12-15', turno: 'T1', motivo: 'peca', txt: '', em: '2026-12-15T17:00:00.000Z' } }, p = await lider([dia('2026-12-15', []), dia('2026-12-14', [tm('v', '9002', 'João', { ini: '2026-12-14T09:00', ...mk }), tm('o', '9002', 'João', { ini: '2026-12-14T09:00' })])], '2026-12-15T17:00');
      assert.match(await noDia(p, '15/12'), /Turno T1 João · 1 continua/); const t = await noDia(p, '14/12'); assert.match(t, /Turno T1 João · 1 atendimento/); assert.doesNotMatch(t, /1 continua/); await p.context().close();
      const q = await lider([dia('2026-12-14', [tm('v', '9002', 'João', { ini: '2026-12-14T09:00', ...mk })])], '2026-12-15T17:00'); assert.match(await noDia(q, '14/12'), /João · 1 continua · marcado em 15\/12/, 'sem dado do dia da marca, aparece onde está'); await q.context().close(); });

    await caso('I5 liderança: item da madrugada sem dado do dia anterior aparece onde está', async () => {
      const n = tm('n', '9004', 'Caio', { ini: '2026-12-15T01:00' }), p = await lider([dia('2026-12-15', [n])], '2026-12-15T17:00'); let t = await noDia(p, '15/12'); assert.match(t, /Turno T3 Caio · 1 atendimento · turno iniciado em 14\/12/); assert.doesNotMatch(t, /Nada aberto/); assert.match(t, /até o último envio de cada celular/i); await T.foto(p, 'lideranca-madrugada'); await p.context().close();
      const q = await lider([dia('2026-12-15', [n]), dia('2026-12-14', [])], '2026-12-15T17:00'); t = await noDia(q, '15/12'); assert.match(t, /contado em 14\/12/i); assert.doesNotMatch(t, /Nada aberto/); assert.match(await noDia(q, '14/12'), /Turno T3 Caio · 1 atendimento/); await q.context().close();
      const c = await lider([dia('2026-12-15', [tm('b', '9003', 'Bia', { ini: '2026-12-15T15:00' })])], '2026-12-15T17:00'); t = await noDia(c, '15/12'); assert.doesNotMatch(t, /Nada aberto|Bia/); assert.match(t, /turno que ainda não terminou/); await c.context().close(); });

    await caso('M liderança: homônimos com ID, nome do turno, pendente sem início e turno sem jornada', async () => {
      const G = [...PESSOAS, { id: '9010', n: 'João', t: 'T1' }, { id: '9011', n: 'Leo', t: 'ADM' }], p = await lider([dia('2026-12-14', [tm('a', '9002', 'João', { ini: '2026-12-14T09:00' }), tm('b', '9010', 'João', { ini: '2026-12-14T09:00' }), tm('c', '9002', 'João', { ini: '', sit: 'pendente' }), tm('d', '9011', 'Leo', { ini: '2026-12-14T09:00' })])], '2026-12-14T17:00', { 'mm.cfg': { ...CFGM, pessoas: G }, 'mt.cfg': { ...CFGO, pessoas: G } });
      const t = await noDia(p, '14/12'); assert.match(t, /João · ID 9002 · 2 atendimentos/); assert.match(t, /João · ID 9010 · 1 atendimento/); assert.match(t, /ADM Leo · 1 atendimento/); assert.doesNotMatch(t, /Fora do turno|Sem turno/); await p.context().close(); });

    await caso('M técnico trocado depois da marca: não vai ao Drive nem vale na lista', async () => {
      const R = novoReceptor(), corpos = [], mk = { dia: '2026-12-14', turno: 'T1', motivo: 'peca', txt: 'segredo', porId: '9003', em: '2026-12-14T17:00:00.000Z' }, p = await T.abrir({ R, corpos, ls: { 'mm.atend': [DOIS[0]], 'mm.continua': { an1: mk } } });
      for (let i = 0; i < 40 && !corpos.some(c => c.item && c.item.id === 'an1'); i++) { await p.clock.runFor(1000); await p.waitForTimeout(50); } const c = corpos.find(c => c.item && c.item.id === 'an1'); assert.ok(c, 'item enviado'); assert.doesNotMatch(c.conteudo, /_continua|segredo/);
      await T.man(p); await p.click('#avCard'); await p.locator('[data-avg="fechar"] [data-avi="an1"]').waitFor(); assert.equal(await p.locator('[data-avg="continua"]').count(), 0); await p.context().close(); });

    await caso('M Manutenção escondida no perfil: sem faixa', async () => {
      for (const man of [false, true]) { const p = await T.abrir({ hora: '2026-12-14T14:02', ls: { 'mm.atend': DOIS, 'linha.eu': '9002', 'linha.gente': { geradoEm: '2026-12-14T00:00:00Z', gente: [{ id: '9002', n: 'João', t: 'T1', p: 'PX' }], perfis: [{ c: 'PX', n: 'Perfil', celular: { op: true, man, ges: true, chk: true, enviar: false } }] } } });
        await pula(p, H('14:05')); assert.equal(await p.locator(FX).count(), man ? 1 : 0); await p.context().close(); } });

    await caso('M rotina sem ID, Voltar na folha, marca futura, mais de 7 dias e turno trocado no meio do dia', async () => {
      let p = await T.abrir({ ls: { 'mm.atend': [DOIS[0], at('ve', { ini: '2026-12-05T10:00', fim: '' })], 'mm.rotinas': [rot('rs', { tecId: '', tec: 'Alguém' })], 'mm.continua': { an1: { dia: '2026-12-14', turno: 'T1', motivo: 'peca', txt: '', porId: '9002', em: '2027-03-01T12:00:00.000Z' } } } }); await T.man(p); assert.match(limpo(await p.locator('#avCard').innerText()), /1 para fechar/, 'marca com data futura expira'); await p.click('#avCard');
      await p.locator('[data-avg="semIdRt"] [data-avi="rs"]').waitFor(); assert.match(await p.locator('[data-avg="semIdRt"]').innerText(), /Rotina sem técnico identificado/i);
      await p.click('[data-avi="an1"] [data-avc]'); await p.locator('#avFolha').waitFor(); assert.doesNotMatch(await p.locator('#avFolha').innerText(), /só neste celular/); await p.goBack(); await p.waitForTimeout(150); assert.equal(await p.locator('#avFolha').count(), 0, 'Voltar fecha a folha'); assert.equal(await p.locator('#avLista').count(), 1, 'e fica na lista');
      await p.click('[data-avi="ve"] [data-avc]'); assert.match(await p.locator('#avFolha').innerText(), /mais de 7 dias.*só neste celular/i); await T.foto(p, 'folha-7-dias'); await p.click('#avNao'); await p.waitForTimeout(150); assert.equal(await p.locator('#avFolha').count(), 0); assert.equal(await p.locator('#avLista').count(), 1);
      await p.click('[data-avi="an1"] [data-avc]'); await p.locator('#avFolha').waitFor(); await p.evaluate(() => VAC_LINHA.voltar()); await p.waitForTimeout(150); assert.equal(await p.locator('#avLista').count(), 1); assert.equal(await p.locator('#avFolha').count(), 0); await p.evaluate(() => VAC_LINHA.voltar()); await p.locator('#avCard').waitFor(); await p.context().close();
      const T2 = PESSOAS.map(x => x.id === '9002' ? { ...x, t: 'T2' } : x); p = await T.abrir({ hora: '2026-12-14T22:35', ls: { 'mm.atend': [DOIS[0]], 'mm.cfg': { ...CFGM, pessoas: T2 }, 'mt.cfg': { ...CFGO, pessoas: T2 } } }); await p.locator(FX).waitFor(); assert.match(await p.locator(FX).innerText(), /1 para fechar/, 'o item da manhã entra no aviso do turno atual'); await p.context().close(); });
    await caso('sem erro de JavaScript e sem pedido à internet', async () => { assert.deepEqual(T.erros, []); assert.deepEqual(T.externos, []); });
  } finally { await T.fim(); }
  if (falhas.length) { console.log(falhas.length + ' falha(s)'); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
