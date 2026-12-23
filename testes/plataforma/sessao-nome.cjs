// SESSAO-NOME: a pessoa A entrou; digitar outra pessoa no Responsável do Gel não troca o nome da sessão. A auditoria do Waste e da Administração e o registro de
// backup dos três módulos saem com nome e ID de A. "Seu nome" na Configuração do Waste e de Paradas e o nome digitado em "Esqueci a senha" (Administração) também não trocam o nome de quem entrou. O Gel continua lembrando a última pessoa digitada. Sem sessão, "Quem está usando" continua valendo para todas as páginas. Telas reais, dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), quadro = require('./quadro-pronto.cjs');
const A = 'Pessoa Fictícia de Verificação', IDA = '9099', B = 'Bruno Fictício de Fora';
(async () => {
  await abrir('gel', 'Módulo Gestão de Gel', async (gel, p, erros) => {
    const falhas = [], confere = (o, r, e) => { try { assert.deepEqual(r, e); } catch { falhas.push(o + ': ' + JSON.stringify(r)); } };
    const ate = (f, fn, a) => f.waitForFunction(fn, a, { timeout: 30000 }), ls = () => gel.evaluate(() => [localStorage.getItem('vac.user'), localStorage.getItem('vac.userId')]);
    // a página troca o arquivo ao gravar: a leitura que cai nesse instante recebe NotReadableError/NotFoundError e é refeita; outro erro reprova
    const ler = (n, pronto = () => true) => { const ate = Date.now() + 30000; const vez = async () => { const d = await p.evaluate(async n => { try { return JSON.parse(await (await (await fixtureDir.getFileHandle(n)).getFile()).text()); } catch (e) { if (['NotReadableError', 'NotFoundError'].includes(e.name)) return null; throw e; } }, n); if (d && pronto(d)) return d; if (Date.now() > ate) throw new Error('não chegou ao arquivo: ' + n); await new Promise(r => setTimeout(r, 100)); return vez(); }; return vez(); };
    const logs = () => p.evaluate(async () => { const o = [], anda = async d => { for await (const [n, h] of d.entries()) { if (h.kind === 'directory') await anda(h); else if (/^registro-backup-.*\.log$/.test(n)) for (const l of (await (await h.getFile()).text()).split('\n').filter(Boolean)) { const x = JSON.parse(l); o.push(x); } } }; await anda(await navigator.storage.getDirectory()); return o.flat(); });
    const ir = async (rota, titulo) => { await p.evaluate(r => { location.hash = '#/' + r; }, rota); const f = await quadro(p, titulo); await ate(f, () => window.vacPagina?.pronto()); return f; };
    // A janela do Gel põe o foco no 1º campo 20 ms depois de abrir. Com a máquina lenta, o foco voltava a #oT no meio do preenchimento de #oR e o nome entrava na observação: a observação "digitado" nunca aparecia.
    // Por isso o teste espera o foco, e depois espera o próprio Gel fechar a janela, que é o último passo da gravação.
    const obs = async (t, q) => { const viu = await gel.evaluate(() => { openObs(D.act.find(l => !l.inUse).lp); return document.querySelector('#oR').value; }); await ate(gel, () => document.activeElement?.id === 'oT'); await gel.locator('#oT').fill(t); if (q) await gel.locator('#oR').fill(q); await gel.evaluate(() => document.querySelector('#oSave').click()); await ate(gel, t => S.events.some(e => e.text === t) && !FS.busy && !FS.pending.length && !document.querySelector('#ov'), t); return viu; };

    if (process.env.VAC_CPU) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.VAC_CPU });   // VAC_CPU=6: o mesmo roteiro com a máquina lenta
    // 1. A digita B no Gel
    await ate(gel, () => S.mode === 'file' && FS.on && !FS.busy); assert.equal(await obs('digitado', B), A);
    confere('sessão depois de digitar no Gel', await ls(), [A, IDA]); confere('quem entrou, no Gel', await gel.evaluate(() => vacNomeUsuario()), A);
    const e = (await ler('fifo-base.json')).events.find(e => e.text === 'digitado'); assert.deepEqual([e.resp, e.respId], [B, '']);
    assert.equal(await obs('segundo'), B, 'o campo do Gel lembra a última pessoa'); await gel.evaluate(() => document.querySelector('#btnBackup').click());

    // 2. A grava no Waste: comentário e backup
    const w = await ir('perdas', 'Módulo Waste'); await ate(w, () => ST.mode === 'pasta' && !ST.gravando); const ordem = await w.evaluate(() => buildExports().porOrdem[0].ordem);
    await w.evaluate(o => { openOrder(o); commentForm(o, ''); }, ordem); await w.locator('#cmTxt').fill('comentário de A'); await w.evaluate(() => document.querySelector('#cmSave').click()); await ate(w, () => B.comments.some(c => c.texto === 'comentário de A') && !ST.gravando && !ST.pending && !document.querySelector('#mForm.on'));
    let x = (await ler('perdas-base.json')).audit.at(-1); confere('auditoria do Waste', [x.u, x.uid], [A, IDA]); await w.evaluate(() => { closeModals(); document.querySelector('#btnBackup').click(); });

    // 3. A grava na Administração: item de pauta da Reunião diária
    const a = await ir('inicio?tab=reuniao', 'Módulo Administração'); await ate(a, () => Store.mode === 'pasta' && Vers.dados && !Vers._p); await a.waitForSelector('#rNovo');
    await a.locator('#rNovo').fill('pauta de A'); await a.evaluate(() => document.querySelector('#rAdd').click()); await ate(a, () => Store.B.audit.some(x => x.a.startsWith('Reunião: item de pauta')) && !Store.pending);
    const pauta = d => d.audit.filter(x => x.a.startsWith('Reunião: item de pauta')).at(-1); x = pauta(await ler('portal-base.json', pauta)); confere('auditoria da Administração', [x.u, x.uid], [A, IDA]);

    // 4. registro de backup dos três módulos
    let L = []; for (let i = 0; i < 60; i++) { L = await logs().catch(e => { if (/NotReadableError|NotFoundError/.test(e.message)) return []; throw e; }); if (['gel', 'perdas', 'portal'].every(m => L.some(l => l.pagina === m))) break; await p.waitForTimeout(200); }
    for (const m of ['gel', 'perdas', 'portal']) confere('registro de backup: ' + m, [...new Set(L.filter(l => l.pagina === m).map(l => l.por + '|' + l.porId))], [A + '|' + IDA]);

    // 5. com sessão, "Seu nome" na Configuração do Waste e de Paradas mostra o nome do cadastro e não muda
    const volta = () => gel.evaluate(([n, i]) => { localStorage.setItem('vac.user', n); localStorage.setItem('vac.userId', i); }, [A, IDA]);
    const seuNome = async (f, n) => { const c = f.locator('#cfgUser'); if (await c.isEditable()) { await c.fill(n); await c.press('Tab'); } else await c.evaluate((e, n) => { e.value = n; e.dispatchEvent(new Event('change', { bubbles: true })); }, n); };
    const w2 = await ir('perdas?tab=config', 'Módulo Waste'); await w2.waitForSelector('#cfgUser');
    confere('Waste: campo só de leitura', await w2.locator('#cfgUser').isEditable(), false); confere('Waste: diz de onde vem', /cadastro.*9099/i.test(await w2.evaluate(() => document.querySelector('#cfgUser').closest('label').innerText)), true);
    await seuNome(w2, B); confere('sessão depois do "Seu nome" do Waste', await ls(), [A, IDA]); confere('Waste: campo volta ao nome do cadastro', await w2.locator('#cfgUser').inputValue(), A);
    await w2.evaluate(o => { openOrder(o); commentForm(o, ''); }, ordem); await w2.locator('#cmTxt').fill('segundo de A'); await w2.evaluate(() => document.querySelector('#cmSave').click()); await ate(w2, () => B.comments.some(c => c.texto === 'segundo de A') && !ST.gravando && !ST.pending && !document.querySelector('#mForm.on'));
    x = (await ler('perdas-base.json')).audit.at(-1); confere('auditoria do Waste depois do "Seu nome"', [x.u, x.uid], [A, IDA]); await w2.evaluate(() => closeModals()); await volta();
    const d = await ir('paradas?tab=config', 'Módulo Paradas'); await d.waitForSelector('#cfUser');
    confere('Paradas: botão do nome desligado', await d.locator('#cfUser').isEnabled(), false); confere('Paradas: diz de onde vem', /cadastro.*9099/i.test(await d.evaluate(() => document.querySelector('#cfUser').closest('.card').innerText)), true);
    const nomePar = async n => { await d.evaluate(() => setUser()); await d.locator('#uNome').fill(n); await d.locator('.mf .b.pri').last().click(); };
    await nomePar(B); confere('sessão depois do "Seu nome" de Paradas', await ls(), [A, IDA]); await volta();

    // 6. "Esqueci a senha" do cadastro: o nome digitado não troca quem entrou (a operação é só observada; nada é gravado)
    const s = await ir('portal', 'Módulo Administração'); await s.evaluate(() => { const op = Cad.op; Cad.op = o => { window.__op = o; Cad.op = op; return false; }; cadEsqueci(); });
    for (const [id, v] of [['pwNome2', B], ['pwN', 'Ficticia91'], ['pwN2', 'Ficticia91'], ['pwConf', 'REDEFINIR']]) await s.locator('#' + id).fill(v);
    await s.locator('#pwOk').click(); await ate(s, () => window.__op); confere('sessão depois do "Esqueci a senha"', await ls(), [A, IDA]); confere('senha redefinida por', await s.evaluate(() => __op.mudancas.alteradaPor.depois), A); await s.evaluate(() => Modal.close(true)); await volta();

    // 7. sem sessão: o nome digitado vale e o ID antigo, que não é de ninguém do cadastro, sai
    const antigo = () => gel.evaluate(() => { localStorage.removeItem('vac.sessao'); localStorage.setItem('vac.user', 'Antiga'); localStorage.setItem('vac.userId', '0000'); localStorage.setItem('vac.perfil', 'ADMIN'); }), tres = () => gel.evaluate(() => ['vac.user', 'vac.userId', 'vac.perfil'].map(k => localStorage.getItem(k)));
    const w3 = await ir('perdas?tab=config', 'Módulo Waste'); await w3.waitForSelector('#cfgUser'); await antigo(); await w3.evaluate(() => renderAll()); confere('Waste sem sessão: campo aberto', await w3.locator('#cfgUser').isEditable(), true); await seuNome(w3, 'Livre Waste'); confere('Waste sem sessão', await tres(), ['Livre Waste', null, null]);
    const d3 = await ir('paradas?tab=config', 'Módulo Paradas'); await d3.waitForSelector('#cfUser'); await antigo(); await d3.evaluate(() => App.render()); confere('Paradas sem sessão: botão ligado', await d3.locator('#cfUser').isEnabled(), true); await d3.evaluate(() => setUser()); await d3.locator('#uNome').fill('Livre Paradas'); await d3.locator('.mf .b.pri').last().click(); confere('Paradas sem sessão', await tres(), ['Livre Paradas', null, null]);

    // 8. sem sessão, com o nome livre: "Quem está usando" do Gel continua valendo para todas as páginas; o campo Responsável não
    const r = await gel.evaluate(() => { const k = ['vac.user', 'vac.userId', 'vac.sessao']; k.forEach(x => localStorage.removeItem(x)); setUser('Nome Livre'); const um = [localStorage.getItem('vac.user'), lastResp(), user()]; LS.set('fifo.resp', 'Outra Pessoa'); return [um, [localStorage.getItem('vac.user'), lastResp(), user()]]; });
    confere('sem sessão', r, [['Nome Livre', 'Nome Livre', 'Nome Livre'], ['Nome Livre', 'Outra Pessoa', 'Nome Livre']]);
    assert.deepEqual(falhas, []); assert.deepEqual(erros, []); console.log('ok sessao-nome: o Gel não troca o nome da sessão; auditoria e registro de backup com nome e ID da mesma pessoa');
  });
})().catch(e => { console.error(e); process.exit(1); });
