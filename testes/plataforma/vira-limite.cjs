// VIRA-LIMITE (25/12/2026): o dia vira com texto digitado e não salvo em campo que não depende do dia, num cartão que mostra a data de hoje: o texto continua no campo,
// sem o aviso de "não foi levado". Gel, Plano › Quando termino?, e Administração, Apps › mensagem do WhatsApp e avisos no Meu Turno. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 400)); } };
let dia = 15; const data = d => new Date(Date.UTC(2026, 10, d)).toISOString().slice(0, 10);
const amanha = async A => { dia++; await A.p.clock.setFixedTime(new Date(data(dia) + 'T12:00:00Z')); await A.p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
  await A.f.evaluate(d => { document.querySelectorAll('body *').forEach(e => { e.__velho = 1; }); vacPagina.periodo({ from: '2026-11-01', to: d, turno: '' }, ''); }, data(dia)); await A.p.waitForTimeout(300); };
const digita = async (A, s, t) => { await A.f.locator(s).click(); await A.p.keyboard.press('Control+A'); await A.p.keyboard.type(t); }, sai = async A => { await A.f.evaluate(() => document.activeElement.blur()); await A.p.waitForTimeout(500); };
const conf = async (A, s, t) => { assert.equal(await A.f.evaluate(s => !!document.querySelector(s).__velho, s), false, 'a tela não foi redesenhada'); assert.equal(await A.f.locator(s).inputValue(), t); assert.ok(!/não foi levado/.test(await A.f.evaluate(() => document.body.innerText)), 'aviso indevido'); };
(async () => {
  await duas('gel', 'Módulo Gestão de Gel', async A => {
    await A.f.waitForFunction(() => S.mode === 'file'); const abre = () => A.f.evaluate(() => { ui.tab = 'sim'; S.config.pcp = { ...pcpCfg(), lots: [{ id: 'L1', lot: '9000001', size: 5000000, cat: '', start: '2026-11-14' }] }; S.ver = (S.ver || 0) + 1; render({ aba: true }); });
    await A.p.waitForTimeout(3000); await abre(); await A.f.waitForSelector('#pcpX');
    await caso('Gel, Quando termino?: a quantidade digitada fica na virada', async () => { await digita(A, '#pcpX', '4500000'); await sai(A); await amanha(A); await conf(A, '#pcpX', '4500000'); });
    assert.deepEqual(A.erros, []);
  }, ['A']);
  dia = 15;
  await duas('portal', 'Módulo Administração', async A => {
    await A.f.waitForFunction(() => Store.mode === 'pasta');
    await A.p.evaluate(async () => { const c = await __ler('vacutainer-cadastros.json'); c.usuarios.filter(u => ['9099', '9089'].includes(u.codigo)).forEach(u => { u.perfil = 'ADMIN'; }); c.rev = (c.rev || 0) + 1; const w = await (await fixtureDir.getFileHandle('vacutainer-cadastros.json')).createWritable(); await w.write(JSON.stringify(c)); await w.close(); });
    for (let i = 0; i < 50 && !await A.f.evaluate(async () => { await Cad.ler(); return Cad.podeEditarAssunto('sistema', true); }); i++) await A.p.waitForTimeout(200);
    await A.f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); App.render(); }); await A.f.waitForSelector('#mtWa:enabled'); await A.p.waitForTimeout(3000);
    await caso('Administração, Apps: a mensagem digitada fica na virada', async () => { await digita(A, '#mtWa', 'Turno {turno} fictício'); await sai(A); await amanha(A); await conf(A, '#mtWa', 'Turno {turno} fictício'); assert.match(await A.f.locator('#mtWaPrev').innerText(), /fictício/, 'a prévia acompanha'); });
    await caso('Administração, Apps: os avisos do Meu Turno digitados ficam na virada', async () => { await digita(A, '#mtAlH', '133'); await digita(A, '#mtAlS', '4.5'); await sai(A); await amanha(A); await conf(A, '#mtAlH', '133'); await conf(A, '#mtAlS', '4.5'); await conf(A, '#mtWa', 'Turno {turno} fictício'); });
    assert.deepEqual(A.erros, []);
  }, ['A']);
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok vira-limite');
})().catch(e => { console.error(e.message); process.exit(1); });
