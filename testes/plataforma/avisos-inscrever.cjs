// Avisos com o app fechado · a inscrição deste celular em Dados e envio, a oferta única, a troca de pessoa, o contato e a configuração publicada pelo ADM.
// Página publicada, receptor v8 de verdade em Node. O serviço de push do navegador é simulado (o service worker de verdade está em avisos-sw). Dados fictícios.
const assert = require('assert/strict'), { montar, at, rot, PESSOAS, CFGO, JOR, GRAVA } = require('./avisos-base.cjs'), { receptor, chavesAviso } = require('../receptor-sim.cjs');
const ok = m => console.log('ok ' + m), PAR = chavesAviso(), PAR2 = chavesAviso(), HORA = '2026-12-14T10:00', AGORA = Date.parse(HORA + ':00-03:00');
const novo = (par = PAR) => receptor({ TOKEN: GRAVA, TOKEN_LEITURA: 'le-ficticio', PASTA_ID: 'x', ...par }, { agora: AGORA });
const cel = o => ({ op: true, man: true, ges: true, chk: true, enviar: false, ...o }), GENTE = { geradoEm: '2026-12-14T00:00:00Z', perfis: [{ c: 'P1', n: 'Técnico', celular: cel() }, { c: 'P2', n: 'Só produção', celular: cel({ man: false, ges: false, chk: false }) }], gente: PESSOAS.map(x => ({ ...x, p: x.id === '9005' ? 'P2' : 'P1' })) };
// navegador simulado: S = { perm, resposta, suporta, ios, tela, presa }
const init = [S => {
  sessionStorage.setItem('linha.aberto', '1');   // quem só tem um módulo cairia direto nele
  if (S.ios) Object.defineProperty(navigator, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1' });
  if (S.tela) Object.defineProperty(navigator, 'standalone', { get: () => true });
  if (S.suporta === false) { delete window.PushManager; return; }
  const P = window.__push = { ped: 0, sub: JSON.parse(localStorage.getItem('teste.sub') || 'null'), toque: null }, guarda = () => localStorage.setItem('teste.sub', JSON.stringify(P.sub)), perm = () => localStorage.getItem('teste.perm') || S.perm || 'default';
  class N {} Object.defineProperty(N, 'permission', { get: perm }); N.requestPermission = async () => { P.ped++; P.toque = navigator.userActivation && navigator.userActivation.isActive; localStorage.setItem('teste.perm', S.resposta || 'granted'); return perm(); };
  Object.defineProperty(window, 'Notification', { configurable: true, value: N });
  const sub = () => P.sub && { endpoint: P.sub.ep, unsubscribe: async () => { P.sub = null; guarda(); return true; } }, reg = { pushManager: { getSubscription: async () => sub(), subscribe: async o => { if (S.falha) throw new Error('push'); const n = +(localStorage.getItem('teste.n') || 0) + 1; localStorage.setItem('teste.n', n); P.sub = { ep: 'https://fcm.googleapis.com/fcm/send/ficticio-' + n, chave: btoa(String.fromCharCode(...o.applicationServerKey)), ver: o.userVisibleOnly }; guarda(); return sub(); } }, getNotifications: async () => [], update: async () => {}, addEventListener() {} };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { ready: Promise.resolve(reg), register: async () => reg, getRegistration: async () => reg, addEventListener() {}, startMessages() {}, controller: null } });
}, {}];
(async () => {
  const T = await montar(), falhas = [], so = process.env.PARTE; let p;
  const caso = async (n, f) => { if (so && !n.startsWith(so)) return; try { await f(); ok(n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + ': ' + String(e.stack).slice(0, 900)); } finally { if (p && !p.isClosed()) await p.context().close(); } };
  const abre = async (o = {}) => { p = await T.abrir({ hora: HORA, R: o.R, corpos: o.corpos, init: [init[0], o.S || {}], ls: { 'linha.eu': '9002', 'linha.gente': GENTE, ...o.ls } }); return p; };
  const dados = async () => { if (!await p.locator('#avPush').count()) await p.click('#dados'); await p.locator('#avPush .avq').waitFor(); }, limpo = s => s.replace(/\s+/g, ' ').trim(), tx = async () => limpo(await p.locator('#avPush').innerText());
  const ate = async (f, q) => { for (let i = 0; i < 80; i++) { if (await f()) return; await p.clock.runFor(250); await p.waitForTimeout(25); } assert.fail('não aconteceu: ' + q); };
  const insc = R => { let d; try { d = R.json('Checklist/avisos/inscricoes.json'); } catch (e) { return []; } return Object.values((d && d.itens) || {}); };
  const ativa = async () => { await dados(); await p.locator('#avLiga').waitFor(); await p.click('#avLiga'); await ate(async () => /ativos para/.test(await tx()), 'ativos'); };
  try {
    await caso('A um toque pede a permissão e inscreve a pessoa, com aparelho próprio; a chave não fica no localStorage', async () => {
      const R = novo(), corpos = []; await abre({ R, corpos }); await dados(); await ate(async () => await p.locator('#avLiga').count(), 'botão'); assert.match(await tx(), /Avisos com o app fechado: desativados/); assert.equal(await p.evaluate(() => __push.ped), 0, 'sem toque não pede'); await T.foto(p, 'dados-desativado');
      await ativa(); assert.match(await tx(), /ativos para João/); await T.foto(p, 'dados-ativo'); assert.deepEqual(await p.evaluate(() => [__push.ped, __push.toque, __push.sub.ver]), [1, true, true]);
      const L = insc(R); assert.equal(L.length, 1); assert.equal(L[0].porId, '9002'); const pub = await p.evaluate(() => __push.sub.chave.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')); assert.equal(pub, PAR.AVISO_PUB);
      const x = await p.evaluate(async () => ({ ap: localStorage.getItem('linha.av.aparelho'), bk: JSON.parse(localStorage.getItem('linha.backup')).ap, todos: JSON.stringify({ ...localStorage }), i: (await VAC_AVISO.pega(['inscricao', 'eu'])) }));
      assert.match(x.ap, /^av-[0-9a-f]{32}$/); assert.notEqual(x.ap, x.bk); assert.equal(corpos.find(c => c.acao === 'avisoInscrever').aparelho, x.ap); assert.match(x.i.inscricao.chave, /^[0-9a-f]{64}$/); assert.ok(!x.todos.includes(x.i.inscricao.chave)); assert.ok(!JSON.stringify(x.i).includes(GRAVA), 'o token não vai para o service worker'); assert.equal(x.i.eu, '9002');
      const n = corpos.filter(c => c.acao === 'avisoInscrever').length; await p.reload(); await p.locator('.mods2').waitFor(); await p.clock.runFor(5000); await p.waitForTimeout(200); assert.equal(corpos.filter(c => c.acao === 'avisoInscrever').length, n, 'abrir de novo não inscreve outra vez'); });

    await caso('B desativar tira do aparelho e do Drive e não oferece de novo', async () => {
      const R = novo(); await abre({ R, ls: { 'mm.atend': [at('a', { fim: '', sit: 'andamento' })] } }); await ativa(); await p.click('#avSai'); await ate(async () => /desativados neste celular/.test(await tx()), 'desativou'); assert.equal(insc(R).length, 0); assert.equal(await p.evaluate(() => __push.sub), null);
      assert.equal(await p.evaluate(async () => (await VAC_AVISO.pega(['inscricao'])).inscricao || null), null); await p.evaluate(() => VAC_AVISO.oferece()); assert.equal(await p.locator('#avFaixa').count(), 0); });

    await caso('C quando não dá, diz o motivo e não mostra o botão', async () => {
      const v7 = () => { const R = novo(); R.get0 = R.get; R.get = () => { const g = R.get0(); g.v = 7; delete g.aviso; delete g.avisoPub; return g; }; return R; };
      for (const [n, o, re] of [['receptor antigo', { R: v7() }, /precisa ser atualizado para a versão 8/], ['sem chave', { R: novo({}) }, /sem a chave dos avisos/], ['negado Android', { R: novo(), S: { perm: 'denied' } }, /Segure o ícone do Linha/], ['negado iPhone', { R: novo(), S: { perm: 'denied', ios: true, tela: true } }, /Abra Ajustes, Notificações, Linha/],
        ['iPhone fora da Tela de Início', { R: novo(), S: { ios: true } }, /Adicionar à Tela de Início/], ['navegador', { R: novo(), S: { suporta: false } }, /não recebe avisos/], ['sem Drive', {}, /QR privado/], ['sem pessoa', { R: novo(), ls: { 'linha.eu': '', 'mm.tecId': '""' } }, /Informe acima quem usa/], ['perfil', { R: novo(), ls: { 'linha.eu': '9005' } }, /nenhum módulo com avisos/]]) {
        await abre(o); await dados(); await ate(async () => re.test(await tx()), n + ', veio: ' + await tx()); assert.equal(await p.locator('#avLiga').count(), 0, n); const m = await T.medir(p, '#avPush'); assert.deepEqual(m, { lat: 0, baixos: [], corta: [] }, n); if (/negado Android|Tela/.test(n)) await T.foto(p, 'dados-' + (/Android/.test(n) ? 'negado' : 'iphone')); await p.context().close(); }
      const R = novo(); await abre({ R, S: { resposta: 'denied' } }); await dados(); await p.locator('#avLiga').click(); await ate(async () => /bloqueadas neste celular/.test(await tx()), 'recusou agora'); assert.equal(insc(R).length, 0); await p.context().close();
      await abre({ R, S: { falha: true } }); await dados(); await p.locator('#avLiga').click(); await ate(async () => /não respondeu/.test(await tx()), 'push falhou'); assert.match(await tx(), /desativados/); });

    await caso('C2 pasta do Drive na lixeira: diz isso e quem chamar', async () => { const R = novo(); await abre({ R }); await dados(); await ate(async () => await p.locator('#avLiga').count(), 'botão'); R.raiz.lixo = true; await p.click('#avLiga'); await ate(async () => /na lixeira.*Administração/.test(await tx()), 'motivo, veio: ' + await tx()); assert.match(await tx(), /desativados/); assert.equal(await p.evaluate(() => __push.sub), null); });

    await caso('D a oferta aparece uma vez, na lista do turno; Agora não não volta', async () => {
      const R = novo(), ls = { 'mm.atend': [at('a', { fim: '', sit: 'andamento' })] }; await abre({ R, ls }); await ate(() => p.evaluate(() => !!(JSON.parse(localStorage.getItem('linha.bk.cap') || '{}').pub)), 'cap'); assert.equal(await p.locator('#avFaixa').count(), 0, 'no menu não oferece');
      await T.man(p); assert.equal(await p.getByText('Ativar avisos').count(), 0); await p.evaluate(() => VAC_MAN_AVISO.abrir()); await p.locator('#avLista').waitFor(); await ate(async () => await p.locator('#avFaixa').count(), 'oferta'); assert.match(limpo(await p.locator('#avFaixa').innerText()), /também com o app fechado\? Ativar avisos Agora não/); await T.foto(p, 'oferta'); assert.deepEqual(await T.medir(p, '#avFaixa'), { lat: 0, baixos: [], corta: [] });
      await p.click('#avFecha'); assert.equal(await p.locator('#avFaixa').count(), 0); await p.reload(); await p.waitForLoadState(); await p.evaluate(() => window.VAC_MAN_AVISO && VAC_MAN_AVISO.abrir()); await p.clock.runFor(2000); assert.equal(await p.getByText('Quer receber os avisos').count(), 0); await p.context().close();
      await abre({ R, ls }); await ate(() => p.evaluate(() => !!(JSON.parse(localStorage.getItem('linha.bk.cap') || '{}').pub)), 'cap'); await T.man(p); await p.evaluate(() => VAC_MAN_AVISO.abrir()); await ate(async () => await p.locator('#avFaixa').count(), 'oferta'); await p.click('#avVer'); await ate(async () => insc(R).length === 1, 'um toque na oferta ativa'); });

    await caso('E trocar a pessoa leva a inscrição; sem rede ela sai do aparelho; perfil sem módulo ou sem pessoa tira', async () => {
      const R = novo(); await abre({ R }); await ativa(); const troca = id => p.evaluate(async id => { localStorage.setItem('linha.eu', id); await VAC_AVISO_PUSH.conferir(); }, id), dono = () => insc(R).map(x => x.porId).join();
      await troca('9003'); assert.equal(dono(), '9003'); assert.deepEqual(await p.evaluate(async () => { const x = await VAC_AVISO.pega(['inscricao', 'eu']); return [x.inscricao.porId, x.eu]; }), ['9003', '9003']);
      await p.context().setOffline(true); await troca('9002'); assert.equal(await p.evaluate(() => __push.sub), null, 'nada mais chega para a Bia'); assert.equal(await p.evaluate(() => VAC_AVISO_PUSH.ligado()), false); await p.context().setOffline(false); await p.evaluate(() => VAC_AVISO_PUSH.conferir()); assert.equal(dono(), '9002'); assert.ok(await p.evaluate(() => VAC_AVISO_PUSH.ligado()));
      await troca('9005'); assert.equal(dono(), '', 'perfil só com a Produção'); assert.equal(await p.evaluate(() => __push.sub), null); await p.context().close();
      const R2 = novo(); await abre({ R: R2 }); await ativa(); await p.evaluate(async () => { localStorage.removeItem('linha.eu'); await VAC_AVISO_PUSH.conferir(); }); assert.equal(insc(R2).length, 0); assert.equal(await p.evaluate(() => __push.sub), null); });

    await caso('F chave pública trocada no receptor, ou permissão retirada depois: refaz ou tira', async () => {
      const R = novo(); await abre({ R }); await ativa(); await p.evaluate(async k => { const c = JSON.parse(localStorage.getItem('linha.bk.cap')); c.pub = k; localStorage.setItem('linha.bk.cap', JSON.stringify(c)); await VAC_AVISO_PUSH.conferir(); }, PAR2.AVISO_PUB); assert.equal(await p.evaluate(() => __push.sub.chave.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')), PAR2.AVISO_PUB); assert.equal(insc(R).length, 1);
      await p.evaluate(async () => { localStorage.setItem('teste.perm', 'denied'); await VAC_AVISO_PUSH.conferir(); }); assert.equal(insc(R).length, 0); });

    await caso('G contato: diz quantos da própria pessoa ainda não subiram; ilegível não diz nada', async () => {
      const R = novo(), corpos = []; await abre({ R, corpos, ls: { 'mm.atend': [at('a', {}), at('b', { tecId: '9003', tec: 'Bia' })], 'mm.rotinas': [rot('r')] } }); const C = () => corpos.filter(c => c.acao === 'avisoContato'); await ate(() => C().length, 'contato'); assert.deepEqual([C().at(-1).porId, C().at(-1).av, C().at(-1).resp.ok], ['9002', { fila: 0 }, true]);
      const n = C().length; await p.clock.runFor(60000); await p.waitForTimeout(100); assert.equal(C().length, n, 'nada mudou: não repete');
      assert.equal(await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('mm.atend')); L[0].causa = 'outra'; L[0].atualizadoEm = '2026-12-14T13:01:00.000Z'; localStorage.setItem('mm.atend', JSON.stringify(L)); return VAC_AVISO_PUSH.faltaSubir('9002'); }), 1); assert.equal(await p.evaluate(() => { localStorage.setItem('mm.atend', '{quebrado'); return VAC_AVISO_PUSH.faltaSubir('9002'); }), null); });

    await caso('H ADM: cadastro antigo não publica e diz o que fazer, sem repetir; com o novo publica uma vez; outro celular não publica', async () => {
      const AV = { v: 1, geradoEm: '2026-12-14T00:00:00.000Z', cadRev: 7, ev: { man: { on: true, antesMin: 30, antes: true, depois: true, para: [] } }, jornadas: JOR }, adm = { 'linha.gestao.adm': '1', 'linha.gestao.admId': '9002', 'linha.meta': { linha: 'Linha 3', geradoEm: AV.geradoEm, cadRev: 7, adms: ['9002'] } }, R = novo(), corpos = [], C = () => corpos.filter(c => c.acao === 'avisoConfig');
      await abre({ R, corpos, ls: { ...adm, 'linha.avisos': AV } }); await dados(); await ate(async () => /Receba o cadastro novo/.test(await tx()), 'diz que falta o cadastro'); await p.clock.runFor(1300000); await p.waitForTimeout(200); assert.equal(C().length, 0); assert.equal(await p.getByText('não foi publicada').count(), 0); await T.foto(p, 'dados-adm-antigo');
      await p.evaluate(async a => { localStorage.setItem('linha.avisos', JSON.stringify(a)); await VAC_LINHA_TURNO.sincronizar(); }, { ...AV, fuso: 'America/Sao_Paulo' }); await ate(() => C().length, 'publicou'); assert.equal(C()[0].resp.ok, true, JSON.stringify(C()[0].resp)); assert.equal(C()[0].av.config.rev, 7); assert.equal(await p.evaluate(() => VAC_AVISO_PUSH.cfgTxt()), ''); await p.evaluate(() => VAC_LINHA_TURNO.sincronizar()); await p.waitForTimeout(100); assert.equal(C().length, 1); await p.context().close();
      const c2 = []; await abre({ R, corpos: c2, ls: { 'linha.avisos': { ...AV, fuso: 'America/Sao_Paulo' } } }); await p.clock.runFor(20000); await p.waitForTimeout(200); assert.equal(c2.filter(c => c.acao === 'avisoConfig').length, 0); });
    assert.deepEqual(T.erros, []); assert.deepEqual(T.externos, []); ok('sem erro de JavaScript e sem pedido à internet');
  } catch (e) { falhas.push(String(e.message)); console.log('FALHA ' + e.stack); } finally { await T.fim(); }
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exit(1); }
})();
