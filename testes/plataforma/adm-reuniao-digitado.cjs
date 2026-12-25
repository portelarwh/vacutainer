// Administração › Reunião diária: a ação nova da pauta (o que fazer, responsável e prazo), digitada pelo teclado e ainda não gravada, continua na tela quando ela é
// redesenhada no meio: leitura automática, outra estação gravando a mesma pauta, gravação própria de outro item, pasta reconectada, Sincronizar e virada do período.
// Com o foco num campo e sem foco nenhum. Gravar leva o que está na tela. Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); } };
duas('portal', 'Módulo Administração', async (A, B) => {
  const { f, p } = A;
  for (const x of [A, B]) { await x.f.waitForFunction(() => Store.mode === 'pasta' && !Store.pending); await x.f.evaluate(() => { location.hash = '#reuniao=2026-11-14'; }); await x.f.waitForSelector('#rNovo'); }
  await f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; }); await p.waitForTimeout(2500);
  for (const t of ['Item um', 'Item dois']) { await f.locator('#rNovo').click(); await p.keyboard.type(t); await f.click('#rAdd'); await f.waitForFunction(t => [...document.querySelectorAll('.reu-it .t')].some(e => e.textContent === t), t); }
  const I = '.reu-it:nth-child(1) ', C = [I + '.reu-aq', I + '.reu-ar', I + '.vdf .vdf-t'], tela = () => f.evaluate(I => ['.reu-aq', '.reu-ar', '.reu-ap'].map(c => document.querySelector(I + c + (c === '.reu-ap' ? '[type=date]' : '')).value), I);
  const digita = async (foco) => { for (const [i, t] of ['Trocar a vedação', 'Pessoa Fictícia A', '20112026'].entries()) { await f.locator(C[i]).click(); await p.keyboard.press('Control+A'); await p.keyboard.type(t); } if (!foco) { await f.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(100); } };
  const velho = () => f.evaluate(() => { document.querySelector('.reu-lay').__velho = 1; }), refez = () => f.waitForFunction(() => !document.querySelector('.reu-lay').__velho, null, { timeout: 4000 }).then(() => true, () => false);
  const fica = async foco => { if (foco) { await f.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(300); } assert.deepEqual(await tela(), ['Trocar a vedação', 'Pessoa Fictícia A', '2026-11-20']); };
  const limpa = () => f.evaluate(() => { document.activeElement.blur(); App.show('geral'); App.show('reuniao'); });
  let n = 0;
  const M = { 'leitura automática com dado novo': () => f.evaluate(() => { const r = readModules; readModules = async () => { MOD.versao = 'x' + Math.random(); readModules = r; }; document.dispatchEvent(new Event('visibilitychange')); }),
    'outra estação grava na mesma pauta': async () => { const t = 'De B ' + (++n); await B.f.fill('#rNovo', t); await B.f.click('#rAdd'); await B.f.waitForFunction(t => [...document.querySelectorAll('.reu-it .t')].some(e => e.textContent === t), t); await f.evaluate(async () => { document.dispatchEvent(new Event('visibilitychange')); await Store.commit('Teste', b => { b.zz = Math.random(); }); App.refaz(); }); await f.waitForFunction(t => [...document.querySelectorAll('.reu-it .t')].some(e => e.textContent === t), t); },
    'gravação própria termina': () => f.evaluate(async () => { await Store.commit('Teste', b => { b.zz = Math.random(); }); App.refaz(); }),
    'a pasta reconecta': () => f.evaluate(async () => { await vacPagina.conectar(await parent.showDirectoryPicker()); }),
    'Sincronizar': () => f.evaluate(() => App.onSync(true)),
    'a casca repõe a aba': () => f.evaluate(() => vacPagina.ir('reuniao', '', { from: '2026-11-01', to: '2026-11-15', turno: '' }, { religou: true })),
    'o período muda': () => f.evaluate(() => vacPagina.periodo({ from: '2026-11-01', to: '2026-11-1' + (Math.random() * 4 | 0), turno: '' }, '')) };
  for (const foco of [false, true]) for (const [nome, faz] of Object.entries(M)) await caso(nome + (foco ? ', com o foco no prazo' : ', sem foco'), async () => { await limpa(); await digita(foco); await velho(); await faz(); const r = await refez(); await fica(foco); if (process.env.VER) console.log('   redesenhou: ' + r); });
  await caso('+ Ação grava o que está na tela, com o prazo', async () => { await limpa(); await digita(true); await f.evaluate(() => App.onSync(true)); await f.click(I + '[data-nac]'); await f.waitForSelector(I + '.reu-ac', { timeout: 6000 }); assert.match(await f.locator(I + '.reu-ac').innerText(), /Trocar a vedação[\s\S]*20\/11\/2026/); assert.deepEqual(await tela(), ['', '', '']); });
  await caso('data que não existe: recusada, e o digitado fica; corrigida, grava', async () => { await limpa(); await digita(false); await f.locator(C[2]).click(); await p.keyboard.press('Control+A'); await p.keyboard.type('31022026'); const n0 = await f.locator('.reu-ac').count(); await f.click(I + '[data-nac]'); await f.waitForFunction(() => __av.some(t => /Prazo inválido/.test(t)), null, { timeout: 6000, polling: 100 }).catch(async e => { throw new Error('sem aviso: ' + JSON.stringify(await f.evaluate(() => [__av.slice(-4), [...document.querySelectorAll('.reu-nac')].map(r => [...r.querySelectorAll('input')].map(i => i.value))]))); }); assert.equal(await f.locator('.reu-ac').count(), n0); assert.equal(await f.locator(C[2]).inputValue(), '31/02/2026'); assert.equal((await tela())[0], 'Trocar a vedação');
    await f.locator(C[2]).click(); await p.keyboard.press('Control+A'); await p.keyboard.type('28022026'); await f.click(I + '[data-nac]'); await f.waitForFunction(n => document.querySelectorAll('.reu-ac').length === n + 1, n0, { timeout: 6000 }); });
  assert.deepEqual([...A.erros, ...B.erros], []);
  if (falhas.length) process.exitCode = 1; else console.log('ok adm-reuniao-digitado');
}).catch(e => { console.error(e); process.exitCode = 1; });
