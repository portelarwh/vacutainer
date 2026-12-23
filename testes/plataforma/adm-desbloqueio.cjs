// (1) Todo desbloqueio da edição com senha fica na auditoria do cadastro, também de quem edita só um assunto; senha errada não registra.
// (2) Frequências de importação (configuração do Sistema): quem não edita o assunto Sistema só consulta. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 500)); } };
const ate = async (f, q) => { let v; for (let i = 0; i < 60; i++) { v = await f(); if (v === q) return v; await new Promise(r => setTimeout(r, 150)); } return v; }, SENHA = 'senha-ficticia-1';
(async () => {
  await duas('portal', 'Módulo Administração', async A => {
    const f = A.f, le = async n => { for (let i = 0; ; i++) try { return await A.p.evaluate(n => __ler(n), n); } catch (e) { if (i > 20 || !/NotReadable|JSON/.test(e.message)) throw e; await new Promise(r => setTimeout(r, 100)); } }, desb = async () => (await le('vacutainer-cadastros.json')).auditoria.filter(a => a.acao === 'desbloqueio');
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D); const hash = await f.evaluate(s => sha256hex('sal' + s), SENHA);
    await A.p.evaluate(async hash => { const c = await __ler('vacutainer-cadastros.json'), so = (id, a) => ({ ...c.perfis[0], codigo: id, nome: id, semSenha: false, assuntos: { [a]: 'editar' } }); c.perfis.push(so('T-GEL', 'gel'), so('T-SIS', 'sistema')); c.seguranca = { ...c.seguranca, salt: 'sal', senhaHash: hash, trocar: false, editores: ['Pessoa Fictícia A'] };
      c.usuarios.find(u => u.codigo === '9099').perfil = 'T-GEL'; c.rev++; const w = await (await fixtureDir.getFileHandle('vacutainer-cadastros.json')).createWritable(); await w.write(JSON.stringify(c)); await w.close(); }, hash);
    const perfil = async p => { for (let i = 0; i < 50; i++) { if (await f.evaluate(async p => { await Cad.ler(); return (perfilAtual(Cad.D) || {}).codigo === p; }, p)) return; await A.p.waitForTimeout(200); } throw new Error('perfil ' + p); };
    const desbloqueia = async s => { await f.evaluate(() => { document.activeElement.blur(); Lock.off(); App.show('cad'); App.render(); cadDesbloquear(); }); await f.fill('#pwS', s); await f.click('#pwOk'); };
    await perfil('T-GEL');
    await caso('quem está na lista de editores e edita só o Gel: o desbloqueio fica na auditoria, com o nome e sem a senha', async () => {
      const n = (await desb()).length; await desbloqueia('errada'); await A.p.waitForTimeout(500); assert.match(await f.locator('#pwErr').innerText(), /incorreta/); assert.equal((await desb()).length, n, 'senha errada registrou'); await f.fill('#pwS', SENHA); await f.click('#pwOk');
      assert.equal(await ate(async () => (await desb()).length, n + 1), n + 1); const a = (await desb()).at(-1); assert.equal(a.por, 'Pessoa Fictícia A'); assert.ok(!JSON.stringify(await le('vacutainer-cadastros.json')).includes(SENHA)); assert.ok(!/nada foi gravado/.test(await f.evaluate(() => document.body.innerText)), 'aviso errado'); assert.equal(await f.evaluate(() => Cad.podeEditarAssunto('gel', true)), true); });
    await caso('Frequências: quem não edita Sistema só consulta, e a regra vale também no clique', async () => {
      await f.evaluate(() => { const d = document.createElement('div'); d.id = 'tFreq'; d.innerHTML = impConfigHtml(); document.querySelector('#main').append(d); }); assert.equal(await f.locator('#tFreq #iCfgSalvar').count(), 0, 'o botão aparece'); assert.match(await f.locator('#tFreq').innerHTML(), /Somente leitura: [^<]*assunto/); await f.evaluate(() => document.querySelector('#tFreq').remove()); });
    await A.p.evaluate(async () => { const c = await __ler('vacutainer-cadastros.json'); c.usuarios.find(u => u.codigo === '9099').perfil = 'T-SIS'; c.seguranca.editores = ['Outra Pessoa']; c.rev++; const w = await (await fixtureDir.getFileHandle('vacutainer-cadastros.json')).createWritable(); await w.write(JSON.stringify(c)); await w.close(); });
    await perfil('T-SIS');
    await caso('quem está fora da lista: um só registro, com esse motivo; e o Sistema edita as frequências', async () => {
      const n = (await desb()).length; await desbloqueia(SENHA); assert.equal(await ate(async () => (await desb()).length, n + 1), n + 1); await A.p.waitForTimeout(1200); assert.equal((await desb()).length, n + 1); assert.match((await desb()).at(-1).motivo, /fora da lista/); assert.match(await f.evaluate(() => impConfigHtml()), /iCfgSalvar/); });
    assert.deepEqual(A.erros, []);
  }, ['A']);
  if (falhas.length) process.exitCode = 1; else console.log('ok adm-desbloqueio');
})().catch(e => { console.error(e); process.exit(1); });
