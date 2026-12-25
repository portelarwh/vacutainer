// Linha 360° · defeitos menores (25/12/2026), na tela, com pasta fictícia: VIRA-LIMITE (verificação nova na troca de turno), foco no botão "N fotos" e
// "Remover" sem permissão. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); } };
duas('linha', 'Módulo Linha 360°', async A => {
  const { f, p } = A; await f.waitForFunction(() => Store.perm && Store.baseFound); await p.waitForTimeout(3000);
  await caso('VIRA-LIMITE: a verificação nova digitada fica quando o turno e o dia viram', async () => {
    await f.evaluate(() => ir('checklists')); const s = '#fChk [name="titulo"]'; await f.locator(s).click(); await p.keyboard.type('Conferir pressão'); await f.locator('#fChk [name="posto"]').focus(); await f.selectOption('#fChk [name="posto"]', { index: 1 }); await f.evaluate(() => document.activeElement.blur());
    const t = await f.locator('#ckTurno').inputValue(), posto = await f.locator('#fChk [name="posto"]').inputValue();
    await p.clock.setFixedTime(new Date('2026-11-17T02:00:00Z')); await p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
    await f.evaluate(() => { document.querySelector('#fChk').__velho = 1; vacPagina.periodo({ from: '2026-11-01', to: '2026-11-17', turno: '' }, ''); }); await f.waitForFunction(() => !document.querySelector('#fChk').__velho);
    assert.notEqual(await f.locator('#ckTurno').inputValue(), t, 'o turno não virou'); assert.equal(await f.locator(s).inputValue(), 'Conferir pressão'); assert.equal(await f.locator('#fChk [name="posto"]').inputValue(), posto); });
  await caso('o foco continua no botão "N fotos" quando a página se redesenha ou a pasta de fotos é relida', async () => {
    const cod = await f.evaluate(() => { const c = eqsTodos().find(e => e.ativo && e.tipo === 'equipamento').codigo, it = (Fotos.r && Fotos.r.itens || []).slice(); Fotos.r = { ok: true, pastas: [], itens: it.concat([{ caminho: 'Linha/ficticia.jpg', nome: 'ficticia.jpg', pasta: '' }]) }; Store.data.fotosDono = [{ id: 'Linha/ficticia.jpg', arq: 'Linha/ficticia.jpg', eq: c }]; App.eqPainel = true; App.eqQ = ''; App.eqf = 'todos'; ir('mapa'); return c; });
    const b = `[data-eqfotos="${cod}"]`, foco = () => f.evaluate(() => document.activeElement.dataset.eqfotos || ''); await f.waitForSelector(b);
    await f.locator(b).focus(); await f.evaluate(b => { document.querySelector(b).__velho = 1; telaPinta(); }, b); assert.equal(await f.evaluate(b => !!document.querySelector(b).__velho, b), false, 'não redesenhou'); assert.equal(await foco(), cod, 'redesenho');
    await f.locator(b).focus(); await f.evaluate(() => eqListaRefazer()); assert.equal(await foco(), cod, 'pasta relida'); });
  await caso('Remover a correção de uma foto: quem perdeu a permissão recebe a recusa, sem a pergunta', async () => {
    const r = await f.evaluate(async () => { Fotos.r = { ok: true, pastas: [], itens: [] }; Store.data.fotosDono = [{ id: 'Linha/sumiu.jpg', arq: 'Linha/sumiu.jpg', eq: 'X' }]; App.cfFotos = true; ir('config'); await new Promise(r => setTimeout(r, 200)); const b = document.querySelector('[data-forf]'); if (!b) return { sem: 1 };
      const pode = window.vacPodeAqui, conf = window.confirm; let perg = 0; window.confirm = () => { perg++; return true; }; window.vacPodeAqui = () => false; const n = Store.queue.length; try { b.onclick(); } finally { window.vacPodeAqui = pode; window.confirm = conf; } return { perg, fila: Store.queue.length - n, aviso: [...document.querySelectorAll('.toast')].map(t => t.textContent).join('|') }; });
    assert.ok(!r.sem, 'botão ausente'); assert.equal(r.perg, 0, 'perguntou antes de recusar'); assert.equal(r.fila, 0); assert.match(r.aviso, /Seu perfil não permite/); });
  assert.deepEqual(A.erros, []);
  if (falhas.length) process.exitCode = 1; else console.log('ok linha-menores');
}, ['A']).catch(e => { console.error(e); process.exitCode = 1; });
