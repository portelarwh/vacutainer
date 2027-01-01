// SENHA-PASTA-TRAVADA, 2ª rodada (01/01/2027). A pasta para de responder em qualquer espera da gravação da própria senha (leitura, cópia de segurança, releitura, escrita), o prazo vence, a janela diz que
// não gravou e a pasta volta: a senha não pode mudar depois, calada. Uma troca de senha sem quem a fez, guardada na fila ou já na pasta, não trava ninguém nem vale sozinha.
// Clique real, pasta e pessoas fictícias, sem internet.
const assert = require('assert/strict'), comLogin = require('./login-util.cjs'), { senha } = comLogin, { caso, fim } = comLogin.casos('senha-leitura-presa');
const pessoa = (codigo, nome, s) => ({ codigo, nome, perfil: 'ADMIN', ativo: true, ...(s ? { senha: s } : {}) });
const muda = B => { B.cad.usuarios.push(pessoa('7101', 'Ana Fictícia Um', senha('4829')), pessoa('7103', 'Caio Fictício sem Senha'), pessoa('7104', 'Davi Fictício sem Senha'), pessoa('7105', 'Eva Fictícia Atrasada', senha('4829', 4, { por: 'Eva Fictícia Atrasada' })));
  (B.cad.auditoria = B.cad.auditoria || []).push({ em: '2026-11-02T08:00:00', por: '', acao: 'edição', tipo: 'usuarios', codigo: '7105', campo: 'senha', antes: '(oculto)', depois: '(oculto)', motivo: '1º acesso: senha criada pela pessoa', origem: 'login' }); };
/* prende a n-ésima espera na pasta, contada desde agora: leitura do cadastro (getFile) ou abertura de escrita (createWritable, a cópia e o cadastro). O que já foi pedido só anda quando o teste soltar */
const prende = (f, n = 1) => f.evaluate(n => { const P = FileSystemFileHandle.prototype, g = P.getFile, c = P.createWritable, e = new Promise(r => { window.__solta = r; }); window.__conta = 0; window.__presa = ''; window.__volta = () => { P.getFile = g; P.createWritable = c; __solta(); };
  const vez = async q => { if (++__conta >= n) { __presa = __presa || q; await e; } }; P.getFile = async function (...a) { if (/^vacutainer-cadastros/.test(this.name)) await vez('leitura'); return g.apply(this, a); }; P.createWritable = async function (...a) { await vez('escrita de ' + (this.name === 'vacutainer-cadastros.json' ? 'cadastro' : 'cópia')); return c.apply(this, a); }; }, n);
const solta = f => f.evaluate(() => __volta()), quieta = f => f.waitForFunction(() => !Cad.gravando && !vacLogin.gravando, null, { timeout: 30000 });
const prazo = (f, ms) => f.evaluate(ms => { window.__vacPrazoContaMs = ms; if (!window.__av) { window.__av = []; const t0 = window.toast; window.toast = (...a) => { __av.push(String(a[0])); return t0(...a); }; } __av.length = 0; }, ms);
(async () => {
  await comLogin(async X => {
    const { p, id, pin, msg, sessao, entrou, cad } = X; let f = await X.adm();
    const senhaDe = async v => (await cad()).usuarios.find(u => u.codigo === v).senha, fila = () => f.evaluate(() => [Cad.fila.length, Cad.retidas.length]), semAutor = async () => (await cad()).auditoria.filter(a => a.tipo === 'usuarios' && a.codigo !== '7105' && !a.por);
    const pronta = () => f.waitForFunction(() => Store.mode === 'pasta' && Cad.fonte === 'pasta' && !Cad.gravando, null, { timeout: 60000 });
    await pronta();

    await caso('primeiro acesso com a leitura presa: a pasta volta depois do prazo e a senha não é gravada', async () => {
      await prazo(f, 1200); await id(f, '7103'); await pin(f, '#vlP1', '5072'); await pin(f, '#vlP2', '5072'); await prende(f); await f.locator('#vlOk').click(); await f.locator('#vlMsg.e').waitFor({ timeout: 10000 }); assert.match(await msg(f), /a pasta não respondeu/);
      await solta(f); await p.waitForTimeout(3500); await quieta(f); assert.equal(await senhaDe('7103'), undefined, 'gravou depois de dizer que não'); assert.deepEqual(await fila(), [0, 0]); assert.deepEqual(await semAutor(), []); assert.equal(await sessao(), ''); });
    await caso('tentar de novo na mesma janela entra, e a alteração sai com o nome da pessoa', async () => {
      await prazo(f, 30000); await f.locator('#vlOk').click(); await entrou('7103'); assert.equal((await senhaDe('7103')).tam, 4); assert.equal((await cad()).auditoria.filter(a => a.codigo === '7103' && a.campo === 'senha').at(-1).por, 'Caio Fictício sem Senha'); });
    await caso('uma tentativa nova não reabre a que venceu: só a segunda senha vale', async () => {
      await p.click('.avatar'); f = await X.quadro(); await f.locator('#vlSair').click(); f = await X.adm(); await prazo(f, 1200); await id(f, '7104'); await pin(f, '#vlP1', '5072'); await pin(f, '#vlP2', '5072'); await prende(f); await f.locator('#vlOk').click(); await f.locator('#vlMsg.e').waitFor({ timeout: 10000 });
      await prazo(f, 30000); await f.evaluate(() => document.querySelectorAll('.vl-pin input').forEach(i => { i.value = ''; })); await pin(f, '#vlP1', '6183'); await pin(f, '#vlP2', '6183'); await f.locator('#vlOk').click(); await p.waitForTimeout(300); await solta(f); await entrou('7104'); await p.waitForTimeout(1500); f = await X.quadro();
      const u = (await cad()).usuarios.find(u => u.codigo === '7104'); assert.deepEqual(await f.evaluate(async u => [await vacLogin.confere(u, '5072'), await vacLogin.confere(u, '6183')], u), [false, true]); assert.equal((await cad()).auditoria.filter(a => a.codigo === '7104' && a.campo === 'senha').length, 1); });

    /* com a pessoa conectada a casca não barra a escrita dela: quem para é a própria gravação */
    await caso('Trocar minha senha: a pasta presa em cada espera, uma por uma; o que a janela disse é o que vale', async () => {
      const vistos = new Set(); let fimDaEscrita = false, atual = '6183';
      for (let n = 1; n < 40 && !fimDaEscrita; n++) {
        f = await X.quadro(); await quieta(f); await p.click('.avatar'); await f.locator('#vlSenha').click(); const antes = (await senhaDe('7104')).hash, nova = atual === '6183' ? '5072' : '6183';
        await prazo(f, 1500); await pin(f, '#vlP0', atual); await pin(f, '#vlP1', nova); await pin(f, '#vlP2', nova); await prende(f, n); await f.locator('#vlOk').click();
        await f.waitForFunction(() => /Senha trocada|Não consegui/.test(document.querySelector('#vlMsg')?.textContent || ''), null, { timeout: 15000 }); const disse = await msg(f), onde = await f.evaluate(() => __presa); await solta(f); await p.waitForTimeout(900); await quieta(f);
        const mudou = (await senhaDe('7104')).hash !== antes, avisou = await f.evaluate(() => __av.some(t => /foi gravada e já vale/.test(t)));
        if (/trocada/.test(disse)) { assert.ok(mudou, 'espera ' + n + ': disse que trocou'); fimDaEscrita = !onde; } else { vistos.add(onde); assert.equal(mudou, avisou, 'espera ' + n + ' (' + onde + '): a janela disse que não gravou, e a senha ' + (mudou ? 'mudou sem aviso' : 'não mudou, mas avisou que sim')); }
        if (mudou) atual = nova; assert.deepEqual(await fila(), [0, 0], 'espera ' + n); assert.equal(await sessao(), '7104'); await f.evaluate(() => vacLogin.fechar());
      }
      assert.ok(fimDaEscrita, 'passou por todas as esperas'); assert.deepEqual([...vistos].sort(), ['escrita de cadastro', 'escrita de cópia', 'leitura']); assert.deepEqual(await semAutor(), []); });

    await caso('troca de senha sem quem a fez, guardada na fila: some com aviso, não vale, e a alteração de outra pessoa entra', async () => {
      await f.evaluate(async s => { const em = isoLocal(), pasta = Cad._v.origem; Cad.gravar = async () => { }; for (const o of [{ acao: 'edição', tipo: 'usuarios', codigo: '7101', mudancas: { senha: { antes: Cad.D.usuarios.find(u => u.codigo === '7101').senha, depois: s } }, origem: 'login', por: '' }, { acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { zzFicticio: { antes: null, depois: 'x' } }, por: 'Davi Fictício sem Senha', porId: '7104' }]) Cad.fila.push({ ...o, id: uid('op'), qid: uid('q'), em, _pasta: pasta, _base: Cad.base.baseId }); await Cad.persistFila(); }, senha('5072'));
      const antes = (await senhaDe('7101')).hash; await p.click('.avatar'); await f.locator('#vlSair').click(); await p.waitForFunction(() => window.vacAppHost && !vacAppHost.usuario); await p.reload(); f = await X.adm(); await pronta();
      await f.waitForFunction(() => /ID 7101, sem quem a fez, foi descartada/.test(document.querySelector('#vlMsg')?.textContent || ''), null, { timeout: 20000 }); await id(f, '7101'); await pin(f, '#vlP1', '5072'); await f.locator('#vlMsg.e').waitFor(); assert.match(await msg(f), /Senha errada/); await pin(f, '#vlP1', '4829'); await entrou('7101');
      for (let i = 0; (await cad()).parametros?.zzFicticio !== 'x'; i++) { assert.ok(i < 60, 'a alteração de outra pessoa ficou presa'); await p.waitForTimeout(250); } const c = await cad(); assert.equal(c.auditoria.filter(a => a.campo === 'zzFicticio').at(-1).por, 'Davi Fictício sem Senha'); assert.equal(c.usuarios.find(u => u.codigo === '7101').senha.hash, antes); });
    await caso('senha que já está na pasta sem quem a gravou: prova quem é, e a pessoa cria outra; na entrada seguinte não pergunta mais', async () => {
      const sai = async () => { await p.click('.avatar'); f = await X.quadro(); await f.locator('#vlSair').click(); await p.waitForFunction(() => window.vacAppHost && !vacAppHost.usuario); f = await X.adm(); };
      await sai(); await id(f, '7105'); await pin(f, '#vlP1', '4829'); await f.locator('#vlP2').waitFor(); assert.match(await f.locator('.vl-b').innerText(), /gravada sem confirmação/); assert.equal(await sessao(), ''); await pin(f, '#vlP1', '5072'); await pin(f, '#vlP2', '5072'); await f.locator('#vlOk').click(); await entrou('7105');
      await sai(); await id(f, '7105'); await pin(f, '#vlP1', '5072'); await entrou('7105'); });
    assert.deepEqual(X.erros, []);
  }, { muda });
  fim();
})().catch(e => { console.error(e); process.exit(1); });
