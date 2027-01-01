// Módulos do Linha por perfil, entrega 1 (23/12/2026): Administração. O perfil diz quais módulos aparecem no app Linha
// (`perfis[].celular = {op,man,ges,chk,enviar}`, aditivo) e o cadastro do celular leva `gente` e `perfis`. O que este teste prova:
//  1. `gente` e `perfis` no pacote `linha-cadastro` e no Linha.html: só ativos, só ID, nome, turno e perfil, sem e-mail nem senha;
//     perfil sem o campo mostra os quatro módulos e só LIDER, SUP e ADMIN enviam checklist; o resto do pacote não muda;
//  2. 150 pessoas: o cadastro continua cabendo em poucos QR, e o que foi lido dos QR é igual ao enviado;
//  3. a página pública não leva pessoas;
//  4. quadro "No celular" na ficha do perfil: abrir não altera, salvar grava todos os valores no arquivo, perfil não tocado continua
//     sem o campo, quem não edita Pessoas só consulta.
// Exclusivamente dados fictícios.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const { inflateRawSync } = require('zlib'), abrir = require('./pasta-ficticia.cjs');
const TODOS = { par: false, conf: false, op: true, man: true, ges: true, chk: true, cad: true }, OPER2 = { op: false, man: false, ges: true, chk: true, enviar: false };
// junta as partes "MT1:id:k/n:Z..." como o celular faz
const juntar = P => JSON.parse(inflateRawSync(Buffer.from(P.map(p => p.replace(/^MT1:[^:]+:\d+\/\d+:/, '')).join('').slice(1), 'base64')).toString('utf8'));
(async () => {
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    p.on('dialog', d => d.accept().catch(() => {}));
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await p.waitForTimeout(1500);

    // 1) pacote e Linha.html
    const A = await f.evaluate(OPER2 => {
      const D = JSON.parse(JSON.stringify(Cad.D)), u = (codigo, nome, perfil, x = {}) => ({ codigo, nome, perfil, turno: 'T1', area: 'Área fictícia', email: codigo + '@ficticio.teste', senha: { salt: 'sal' + codigo, hash: 'hashficticio' + codigo }, ativo: true, ...x });
      D.perfis = [{ codigo: 'OPER2', nome: 'Operador II', celular: OPER2, ativo: true }, { codigo: 'LIDER', nome: 'Líder', ativo: true }, { codigo: 'TEC', nome: 'Técnico', ativo: true }, { codigo: 'VELHO', nome: 'Perfil inativo', ativo: false }];
      D.usuarios = [u('0701', 'Bia Fictícia', 'OPER2'), u('0702', 'Ana Fictícia', 'LIDER', { turno: null }), u('0703', 'Caio Fictício', 'TEC'), u('0704', 'Davi Inativo Fictício', 'TEC', { ativo: false })];
      const pac = MT_APP.pacoteCad(D), h = MT_APP.gerarLinha(D), M = '/*MODS*/', i = h.indexOf(M) + M.length, mods = JSON.parse(h.slice(i, h.indexOf(M, i)));
      return { pac, txt: JSON.stringify(pac), mods: { gente: mods.gente, perfis: mods.perfis, chaves: Object.keys(mods) }, html: h, D: JSON.stringify(D.perfis) };
    }, OPER2);
    assert.ok(Array.isArray(A.pac.gente), 'pacote com `gente` na raiz');
    assert.deepEqual(A.pac.gente, [{ id: '0702', n: 'Ana Fictícia', t: '', p: 'LIDER' }, { id: '0701', n: 'Bia Fictícia', t: 'T1', p: 'OPER2' }, { id: '0703', n: 'Caio Fictício', t: 'T1', p: 'TEC' }], 'só pessoas ativas, com ID em texto, nome, turno e perfil');
    for (const g of A.pac.gente) assert.deepEqual(Object.keys(g).sort(), ['id', 'n', 'p', 't'], 'chaves exatas de cada pessoa');
    assert.deepEqual(A.pac.perfis, [{ c: 'OPER2', n: 'Operador II', celular: { ...OPER2, par: true, conf: false, cad: true } }, { c: 'LIDER', n: 'Líder', celular: { ...TODOS, conf: true, enviar: true } }, { c: 'TEC', n: 'Técnico', celular: { ...TODOS, enviar: false } }], 'só perfis ativos; sem o campo, tudo aparece, e Paradas só no de operador');
    assert.deepEqual(await f.evaluate(() => ['LIDER', 'sup', 'Admin', 'OPER', 'SUPORTE', 'SUPER', 'LIDER2'].map(codigo => MT_APP.celPerfil({ codigo }).enviar)), [true, true, true, false, false, false, false], 'só os códigos LIDER, SUP e ADMIN enviam, em maiúscula ou minúscula');
    assert.ok(!/ficticio\.teste|hashficticio|sal070|Área fictícia/.test(A.txt), 'pacote sem e-mail, senha nem área');
    assert.ok(!/ficticio\.teste|hashficticio|sal070|Área fictícia/.test(A.html), 'Linha.html sem e-mail, senha nem área');
    assert.deepEqual(A.mods.gente, A.pac.gente, 'Linha.html gerado com a mesma gente'); assert.deepEqual(A.mods.perfis, A.pac.perfis, 'e os mesmos perfis');
    assert.deepEqual(Object.keys(A.pac), ['a', 'v', 'id', 'op', 'man', 'meta', 'gente', 'perfis', 'avisos', 'painel'], 'o que o app antigo lê continua no mesmo lugar'); assert.deepEqual(A.pac.avisos.ev.man, { on: true, antes: true, depois: true, antesMin: 30, depoisMin: 60 }, 'lembrete dos atendimentos no padrão'); assert.equal(A.pac.v, 1);
    assert.ok(!/celular/.test(JSON.stringify(JSON.parse(A.D)[1])), 'montar o pacote não altera o perfil');
    console.log('ok pacote e Linha.html: gente e perfis ativos, só ID, nome, turno e perfil; perfil sem o campo mostra tudo');

    // 2) 150 pessoas em QR (nomes variados, para o compactador não ajudar além do real)
    const Q = await f.evaluate(async () => {
      const D = JSON.parse(JSON.stringify(Cad.D)), N = 'Ana Bruno Carla Diego Elisa Fábio Gisele Hugo Íris Jonas Karen Luís Marta Nilo Olga Paulo Rita Saulo Tânia Ugo'.split(' '), S = 'Almada Brandão Cordeiro Dantas Esteves Fontana Guedes Holanda Ibrahim Jardim Klein Lacerda Moura Nóbrega Otoni'.split(' ');
      const P = ['OPER', 'OPER', 'OPER', 'LIDER', 'TEC', 'QUAL', 'PROC'];
      D.usuarios = Array.from({ length: 150 }, (_, i) => ({ codigo: String(10000000 + (i * 7919 % 150) * 65537), nome: N[i % 20] + ' ' + S[(i * 7) % 15] + ' ' + S[(i * 11 + Math.floor(i / 20)) % 15], perfil: P[i % 7], turno: 'T' + (i % 3 + 1), ativo: true }));
      const c = MT_APP.pacoteCad(D), s = JSON.parse(JSON.stringify(c)); delete s.gente; delete s.perfis;
      return { c, antes: (await MT_APP.partes(s)).length, partes: await MT_APP.partes(c), svg: (await MT_APP.partes(c)).every(x => /<svg/.test(MT_APP.qrSvg(x))) };
    });
    assert.equal(Q.c.gente.length, 150); assert.deepEqual(juntar(Q.partes), Q.c, 'os QR juntos dão o mesmo pacote'); assert.ok(Q.svg, 'toda parte vira QR');
    console.log(`medido com 150 pessoas: ${Q.antes} QR sem gente e perfis, ${Q.partes.length} QR com eles`);
    assert.ok(Q.partes.length - Q.antes <= 3, `gente e perfis somam no máximo 3 QR com 150 pessoas (${Q.antes} para ${Q.partes.length})`);

    // 3) página pública
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'celular-perfis-'));
    try {
      execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
      const idx = fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), M = '/*MODS*/', i = idx.indexOf(M) + M.length, mods = JSON.parse(idx.slice(i, idx.indexOf(M, i)));
      assert.ok(!idx.includes('"gente"') && !('gente' in mods) && !('perfis' in mods), 'a página pública não leva pessoas nem perfis');
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    console.log('ok página pública sem pessoas');

    // 4) quadro na ficha do perfil, com gravação no arquivo do cadastro
    await f.evaluate(async () => {
      window.__ler = async () => __lerArquivo(parent.fixtureDir, 'vacutainer-cadastros.json');
      /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
      window.__quem = id => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); App.render(); };
      const as = o => Object.fromEntries(ADM_ASSUNTOS.map(a => [a.id, o[a.id] || 'ver'])), g = [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto];
      Cad.podeEditar = Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar';
      const pf = (codigo, assuntos, x = {}) => ({ acao: 'criação', tipo: 'perfis', codigo, item: { codigo, nome: 'Perfil ' + codigo, paginaInicial: 'Portal', semSenha: true, permissoes: permDe(['ver', 'lancar', 'configurar']), assuntos, ativo: true, ...x }, motivo: 'teste' });
      const us = (codigo, perfil) => ({ acao: 'criação', tipo: 'usuarios', codigo, item: { codigo, nome: 'Pessoa ' + codigo + ' (fictícia)', perfil, paginaInicial: '(do perfil)', ativo: true }, motivo: 'teste' });
      await Cad.confirmar(Cad.ops([pf('ZEDITA', as({ pessoas: 'editar' })), pf('ZVE', as({ planta: 'editar' })), pf('ZOPER', as({})), pf('ZLIDER', as({})), us('8801', 'ZEDITA'), us('8802', 'ZVE')]), 'criados');
      [Cad.podeEditar, Cad.podeEditarAssunto, Cad.nivelAssunto] = g; __quem('8801');
    });
    const arquivo = async c => (await f.evaluate(() => __ler())).perfis.find(x => x.codigo === c), abre = c => f.evaluate(c => { Modal.close(true); Ficha.abrir('perfis', c); }, c);
    const espera = async (c, ok) => { for (let i = 0; i < 75; i++) { if (ok(await arquivo(c))) return; await p.waitForTimeout(200); } assert.fail('a gravação de ' + c + ' não chegou ao arquivo'); };
    const caixas = () => f.evaluate(() => [...document.querySelectorAll('#fBox [data-p^="celular."]')].map(x => [x.dataset.p.slice(8), x.checked, x.disabled, x.closest('label').innerText.trim()]));
    await abre('ZOPER');
    assert.deepEqual(await caixas(), [['par', true, false, 'Paradas (o app abre no painel)'], ['op', true, false, 'Operação'], ['man', true, false, 'Manutenção'], ['ges', true, false, 'Indicadores'], ['chk', true, false, 'Checklist e formulários'], ['cad', true, false, 'Cadastro (consulta)'], ['enviar', false, false, 'Envia checklist para o turno'], ['conf', false, false, 'Confirma as paradas dos operadores']], 'caixas do perfil sem o campo');
    const tela = await f.evaluate(() => { const b = document.querySelector('#fCel'); return { txt: b.innerText, h: Math.min(...[...b.querySelectorAll('label')].map(l => l.getBoundingClientRect().height)), depois: [...document.querySelectorAll('#fBox h3')].map(x => x.firstChild.textContent.trim()) }; });
    assert.match(tela.txt, /Módulos que este perfil vê no app Linha\. Organiza a tela, não substitui senha\./); assert.ok(tela.h >= 44, 'alvo de toque de 44 px: ' + tela.h);
    assert.equal(tela.depois.indexOf('No celular'), tela.depois.indexOf('Edição por assunto') + 1, 'logo depois de Edição por assunto ' + JSON.stringify(tela.depois));
    assert.equal(await f.evaluate(() => Ficha.dirty), false, 'abrir não marca alteração');
    // mexer em outro campo não grava o campo novo
    await f.fill('#fBox [data-p="descricao"]', 'Descrição fictícia'); await f.fill('#fMot', 'teste'); await f.click('#fSalvar');
    await espera('ZOPER', x => x.descricao === 'Descrição fictícia');
    assert.ok(!('celular' in await arquivo('ZOPER')), 'salvar outro campo não cria `celular`');
    // desmarcar Manutenção grava todos os valores
    await f.click('#fBox [data-p="celular.man"]'); assert.equal(await f.evaluate(() => Ficha.dirty), true);
    await f.fill('#fMot', 'Operador não usa Manutenção'); await f.click('#fSalvar');
    await espera('ZOPER', x => !!x.celular);
    assert.deepEqual((await arquivo('ZOPER')).celular, { par: true, conf: false, op: true, man: false, ges: true, chk: true, cad: true, enviar: false }, 'todos os valores no arquivo');
    assert.ok(!('celular' in await arquivo('ZLIDER')) && !('celular' in await arquivo('ZEDITA')), 'perfil não tocado continua sem o campo');
    assert.ok((await f.evaluate(() => __ler())).auditoria.some(a => a.tipo === 'perfis' && a.codigo === 'ZOPER' && a.campo === 'celular' && a.motivo === 'Operador não usa Manutenção'), 'auditoria com o motivo');
    await abre('ZOPER'); assert.deepEqual((await caixas()).map(x => x[1]), [true, true, false, true, true, true, false, false], 'reabre como foi gravado');
    await abre('LIDER'); assert.equal((await caixas())[6][1], true, 'líder sem o campo envia');
    // perfil novo: "Envia checklist" acompanha o código digitado enquanto ninguém mexeu nas caixas
    await f.evaluate(() => { Modal.close(true); Ficha.abrir('perfis', null, { novo: true }); });
    assert.equal((await caixas())[6][1], false); await f.fill('#fBox [data-p="codigo"]', 'SUP'); assert.equal((await caixas())[6][1], true, 'a caixa mostra o que vai valer');
    await f.evaluate(() => { Ficha.dirty = false; Modal.close(true); });
    console.log('ok quadro "No celular": abrir não altera, salvar grava todos os valores, perfil não tocado fica como estava');
    // trocar o código (Substituir) não muda em silêncio o que o perfil pode: LIDER sem o campo enviava, e o código novo não está na lista
    const totais = []; for (const [de, para, espero] of [['LIDER', 'ZCHEFE', { ...TODOS, conf: true, enviar: true }], ['ZOPER', 'ADMINOVO', { par: true, conf: false, op: true, man: false, ges: true, chk: true, cad: true, enviar: false }]]) {
      await abre(de); await f.evaluate(c => { window.prompt = () => c; window.confirm = t => { window.__conf = t; return true; }; }, para); const nPes = await f.evaluate(c => Cad.D.usuarios.filter(x => x.ativo !== false && x.perfil === c).length, de), pes = await f.evaluate(() => JSON.stringify(Cad.D.usuarios)); await f.fill('#fMot', 'código fictício novo'); await f.click('#fSubst'); await espera(para, x => !!x);
      assert.deepEqual((await arquivo(para)).celular, espero, 'o perfil novo leva o que valia no antigo'); assert.equal((await arquivo(de)).ativo, false);
      const conf = await f.evaluate(() => window.__conf); totais.push(nPes); if (nPes) assert.ok(conf.includes(`${nPes} pessoa${nPes > 1 ? 's ativas ainda estão' : ' ativa ainda está'} no código ${de}.`), 'diz quantas pessoas ficam no antigo: ' + conf); else assert.ok(!/pessoa/.test(conf), conf);
      assert.equal(await f.evaluate(() => JSON.stringify(Cad.D.usuarios)), pes, 'o cadastro da pessoa não muda');
    }
    assert.ok(totais.some(n => n), 'o teste passa por perfil com pessoas: ' + totais);
    assert.ok(!('celular' in await arquivo('LIDER')), 'o perfil antigo fica como estava');
    console.log('ok Substituir código: módulos e envio continuam os mesmos no perfil novo');
    await f.evaluate(() => __quem('8802')); await abre('ZLIDER');
    assert.deepEqual((await caixas()).map(x => x[2]), [true, true, true, true, true, true, true, true], 'quem não edita Pessoas só consulta');
    assert.equal(await f.evaluate(() => Ficha.edit), false);
    console.log('ok quem não edita Pessoas vê as caixas desabilitadas');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  });
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });
