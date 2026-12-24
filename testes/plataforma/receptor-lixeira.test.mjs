// Receptor do Drive e a lixeira (24/12/2026): o Google não garante que getFilesByName, getFoldersByName, getFiles e getFolders pulem o que foi apagado.
// O simulador (testes/receptor-sim.cjs) devolve também a lixeira, por padrão antes do vivo. Cada caso roda nas duas ordens. Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const app = createRequire(import.meta.url)('../../scripts/html.cjs').load(), { receptor, assinar, chavesAviso } = createRequire(import.meta.url)('../receptor-sim.cjs');
const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' }, T0 = Date.parse('2026-12-24T02:00:00Z'), iso = ms => new Date(ms).toISOString();
const DIA = '2026-12-23', SUB = 'Técnicos/9002 Ana', EQ = 'Gestao/equipe', TURNO = 'Checklist/turno', ID = 'chk-1', b64 = t => Buffer.from(t).toString('base64');
const BASE = ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'];
const it = (id, x = {}) => ({ id, cat: id.slice(0, 3), o: 'Atividade ' + id, crit: 'Limpo', min: 5, nivel: 1, gmp: false, equip: 'METRO', pessoas: 1, ...x });
const documento = (x = {}) => ({ a: 'linha-checklist', v: 1, id: ID, nome: 'Metro do turno', dia: DIA, turno: '3', prazo: '2026-12-24T08:00:00Z', modo: 'livre', criadoPorId: 'L1', criadoEm: iso(T0), pessoas: ['P1'], lista: [...BASE.map(i => it(i, { equip: 'GERAL' })), it('MET-01')], cl: [], avulsas: [], ...x });
const jpg = (() => { const b = Buffer.alloc(64, 7); b.set([0xff, 0xd8, 0xff, 0xe0]); return b.toString('base64'); })();
let n = 0;
function novo(vivoAntes, props = P) {
  const R = receptor(props, { agora: T0 }); R.sim.vivoAntes = vivoAntes;
  const g = x => { R.sim.agora += 1000; return R.post({ token: 'grava', ...x }); }, chk = (acao, p, porId = 'L1') => g({ acao, aparelho: 'ap-' + porId, porId, enviadoEm: iso(R.sim.agora), chk: p });
  return { ...R, g, chk, item: (id, em, x = {}) => g({ nome: `item-mm-${id}.json`, sub: SUB, conteudo: JSON.stringify({ mm: [{ id, editadoEm: em, ...x }], item: { completo: true } }), item: { k: 'mm', id, dia: DIA, editadoEm: em } }),
    apaga: id => g({ nome: `item-mm-${id}.json`, sub: SUB, item: { k: 'mm', id, apagado: true } }), ler: (nome, sub, x = {}) => g({ acao: 'ler', nome, sub, ...x }), lista: (sub, x = {}) => g({ acao: 'listar', sub, ...x }),
    abre() { certo(chk('chkCadastro', { cadastro: { rev: 3, geradoEm: iso(T0 - 1000), gente: [{ id: 'P1', t: '3', p: 'OPER', enviar: false }, { id: 'L1', t: '3', p: 'LID', enviar: true }] } })); certo(chk('chkEnviar', { documento: documento() })); return this; },
    responde: (item, x = {}) => chk('chkResponder', { id: ID, eventos: [{ id: 'ev-' + ++n, em: iso(T0), seq: n, item, v: 'ok', ...x }] }, 'P1') };
}
const certo = r => { assert.equal(r.ok, true, JSON.stringify(r)); return r; }, nomes = r => certo(r).arquivos.map(a => a.nome).sort(), foto = p => { const c = x => ({ a: x.arquivos.map(y => [y.nome, y.c, y.lixo]), p: x.pastas.map(y => [y.nome, c(y)]) }); return JSON.stringify(c(p)); };
const duas = (nome, fn) => { for (const v of [false, true]) test(`${nome} · ${v ? 'o vivo vem primeiro' : 'a lixeira vem primeiro'}`, () => fn(v)); };

test('toda busca do receptor passa pelo mesmo filtro da lixeira', () => {
  const gs = readFileSync(new URL('../../CELULAR/receptor-drive.gs', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''), B = '\\.get(?:Files|Folders)(?:ByName|ByType)?\\(';
  const todas = gs.match(new RegExp(B, 'g')).length; assert.ok(todas >= 14); assert.equal((gs.match(new RegExp('\\bvivos\\(\\w+' + B, 'g')) || []).length, todas, 'busca fora de vivos()'); assert.doesNotMatch(gs, /searchFiles|searchFolders/);
});

duas('item apagado e lançado de novo fica num arquivo vivo', v => {
  const R = novo(v); certo(R.item('a1', '2026-12-23T10:00:00Z', { n: 1 })); certo(R.apaga('a1')); assert.equal(R.ler('item-mm-a1.json', SUB).erro, 'ausente');
  certo(R.item('a1', '2026-12-23T11:00:00Z', { n: 2 })); const L = R.pasta(SUB).arquivos; assert.deepEqual(L.map(a => [a.lixo, JSON.parse(a.c).mm[0].n]), [[true, 1], [false, 2]], 'o da lixeira não é tocado');
  certo(R.item('a1', '2026-12-23T12:00:00Z', { n: 3 })); assert.equal(L.filter(a => !a.lixo).length, 1); assert.equal(JSON.parse(R.ler('item-mm-a1.json', SUB).conteudo).mm[0].n, 3);
});

duas('PDF trocado duas vezes: ler devolve o último', v => {
  const R = novo(v); for (const t of ['um', 'dois 2', 'tres 33']) certo(R.g({ nome: 'a.pdf', sub: SUB, b64: true, conteudo: b64(t) }));
  assert.equal(Buffer.from(certo(R.ler('a.pdf', SUB, { b64: true })).b64, 'base64').toString(), 'tres 33'); assert.equal(Buffer.from(certo(R.ler('a.pdf', SUB, { b64: true, token: 'le' })).b64, 'base64').toString(), 'tres 33');
  assert.deepEqual(R.pasta(SUB).arquivos.map(a => a.lixo), [true, true, false]); assert.deepEqual(nomes(R.lista(SUB)), ['a.pdf']);
});

duas('listar não mostra o apagado, na raiz e nas listas da Gestão', v => {
  const R = novo(v); for (const sub of ['', 'Gestao', EQ]) for (const x of ['fica.json', 'sai.json']) certo(R.g({ nome: x, sub, conteudo: '{}' }));
  for (const c of ['', 'Gestao/', EQ + '/']) R.arquivo(c + 'sai.json').setTrashed(true);
  for (const x of [{}, { token: 'le' }]) for (const sub of x.token ? ['Gestao', EQ] : ['', 'Gestao', EQ]) assert.deepEqual(nomes(R.lista(sub, x)), ['fica.json'], sub);
  for (const x of [{}, { token: 'le' }]) assert.equal(R.ler('sai.json', 'Gestao', x).erro, 'ausente');
});

duas('resumo da equipe: dia, índice e pasta na lixeira não voltam', v => {
  const R = novo(v); certo(R.item('a1', '2026-12-23T10:00:00Z')); R.arquivo(`${EQ}/${DIA}.json`).setTrashed(true); R.arquivo(EQ + '/indice.json').setTrashed(true);
  certo(R.item('a2', '2026-12-23T10:00:00Z')); assert.deepEqual(R.json(`${EQ}/${DIA}.json`).mm.map(x => x.id), ['a2']); assert.deepEqual(Object.keys(R.json(EQ + '/indice.json').itens), ['mm:a2']);
  const velha = R.pasta(EQ), antes = foto(velha); velha.setTrashed(true); assert.deepEqual(nomes(R.lista(EQ)), []); certo(R.item('a3', '2026-12-23T10:00:00Z'));
  assert.equal(foto(velha), antes, 'nada foi gravado na pasta apagada'); assert.deepEqual(R.json(`${EQ}/${DIA}.json`).mm.map(x => x.id), ['a3']); assert.deepEqual(nomes(R.lista(EQ, { token: 'le' })), [`${DIA}.json`, 'indice.json']);
});

duas('modelos na lixeira com rev maior não barra a publicação assinada', v => {
  const K = 'chave-ficticia-de-teste', R = novo(v, { ...P, MODELOS_CHAVE: K }), pub = rev => R.g({ nome: 'modelos.json', sub: 'Gestao', conteudo: JSON.stringify(assinar({ a: 'linha-modelos', v: 1, rev, geradoEm: iso(T0) }, K)) });
  certo(pub(9)); assert.match(pub(2).erro, /mais antigo/); R.arquivo('Gestao/modelos.json').setTrashed(true); certo(pub(2)); assert.equal(JSON.parse(R.ler('modelos.json', 'Gestao', { token: 'le' }).conteudo).rev, 2);
});

duas('vivo e apagado com o mesmo nome: vale o vivo, para ler e para gravar', v => {
  const R = novo(v).abre(); certo(R.g({ nome: 'x.json', sub: 'Gestao', conteudo: '"velho"' })); R.arquivo('Gestao/x.json').setTrashed(true); certo(R.g({ nome: 'x.json', sub: 'Gestao', conteudo: '"novo"' }));
  // e a ordem inversa: o apagado foi criado depois do vivo
  const p = R.pasta('Gestao'); p.createFile('x.json', '"depois"').setTrashed(true); assert.equal(R.ler('x.json', 'Gestao').conteudo, '"novo"'); certo(R.g({ nome: 'x.json', sub: 'Gestao', conteudo: '"mudou"' }));
  assert.deepEqual(p.arquivos.map(a => [a.c, a.lixo]), [['"velho"', true], ['"mudou"', false], ['"depois"', true]]);
  const t = R.pasta(TURNO), lixo = t.createFile(ID + '.json', '{"a":"apagado"}'); lixo.setTrashed(true); certo(R.responde('MET-01')); assert.equal(certo(R.chk('chkLer', { id: ID, rev: 0 })).doc.respostas.length, 1); assert.equal(lixo.c, '{"a":"apagado"}');
  const outra = R.pasta('Checklist').createFolder('turno'); outra.setTrashed(true); assert.equal(certo(R.chk('chkLer', { id: ID, rev: 0 })).doc.id, ID, 'pasta apagada de mesmo nome não esconde a viva');
});

for (const [nome, caminho] of [['turno', TURNO], ['Checklist (a pasta turno dentro dela não fica marcada)', 'Checklist']]) duas(`pasta na lixeira: ${nome}`, v => {
  const R = novo(v).abre(), velha = R.pasta(caminho); velha.setTrashed(true); const antes = foto(velha); if (caminho === 'Checklist') assert.equal(velha.pastas[0].isTrashed(), false, 'só a de cima está marcada');
  R.sim.cache.clear(); const l = R.chk('chkLista', {}); assert.deepEqual(certo(l).itens, []); assert.equal(R.chk('chkLer', { id: ID, rev: 0 }).erro, 'ausente'); assert.equal(R.responde('MET-01').erro, 'ausente'); assert.equal(R.chk('chkFoto', { id: ID, fotoId: 'f1', b64: jpg }).erro, 'ausente');
  R.abre(); certo(R.responde('MET-01')); certo(R.chk('chkFoto', { id: ID, fotoId: 'f1', b64: jpg })); assert.equal(foto(velha), antes, 'nada foi gravado na pasta apagada');
  assert.equal(R.json(`${TURNO}/${ID}.json`).respostas.length, 1); assert.deepEqual(certo(R.chk('chkLista', {})).itens.map(i => i.id), [ID]); assert.ok(R.arquivo(`${TURNO}/${ID}/f1.jpg`));
});

duas('checklist, índice, cadastro e foto na lixeira', v => {
  const R = novo(v).abre(); certo(R.chk('chkFoto', { id: ID, fotoId: 'f1', b64: jpg })); R.arquivo(`${TURNO}/${ID}/f1.jpg`).setTrashed(true); assert.equal(R.chk('chkFoto', { id: ID, fotoId: 'f1', ler: true }).erro, 'ausente');
  assert.equal(certo(R.chk('chkFoto', { id: ID, fotoId: 'f1', b64: jpg })).repetido, undefined, 'a foto é gravada de novo'); assert.ok(R.arquivo(`${TURNO}/${ID}/f1.jpg`));
  const dir = R.pasta(`${TURNO}/${ID}`); dir.setTrashed(true); assert.equal(R.chk('chkFoto', { id: ID, fotoId: 'f1', ler: true }).erro, 'ausente'); certo(R.chk('chkFoto', { id: ID, fotoId: 'f2', b64: jpg })); assert.deepEqual(dir.arquivos.map(a => a.nome), ['f1.jpg', 'f1.jpg']);
  R.arquivo(TURNO + '/indice.json').setTrashed(true); R.sim.cache.clear(); assert.deepEqual(certo(R.chk('chkLista', {})).itens.map(i => i.id), [ID], 'índice refeito do documento vivo');
  R.arquivo(`${TURNO}/${ID}.json`).setTrashed(true); R.arquivo(TURNO + '/indice.json').setTrashed(true); R.sim.cache.clear(); assert.deepEqual(certo(R.chk('chkLista', {})).itens, [], 'documento apagado não volta ao índice'); assert.equal(R.chk('chkLer', { id: ID, rev: 0 }).erro, 'ausente');
  R.arquivo('Checklist/cadastro.json').setTrashed(true); const r = R.chk('chkEnviar', { documento: documento({ id: 'chk-2' }) }); assert.equal(r.ok, false, 'cadastro apagado não vale'); R.abre(); assert.equal(certo(R.chk('chkLer', { id: ID, rev: 0 })).doc.rev, 1);
});

test('isTrashed falhou: o pedido falha, sem dizer que não existe, sem tratar como vivo e sem gravar', () => {
  const R = novo(false).abre(); certo(R.item('a1', '2026-12-23T10:00:00Z')); certo(R.g({ nome: 'a.pdf', sub: SUB, b64: true, conteudo: b64('um') })); certo(R.chk('chkFoto', { id: ID, fotoId: 'f1', b64: jpg }));
  const antes = foto(R.raiz), g = R.sim.gravacoes.length; R.sim.cache.clear(); R.sim.falhaLixeira = () => { throw new Error('Serviço do Drive fora'); };
  const v4 = { ler: () => R.ler('item-mm-a1.json', SUB), listar: () => R.lista(SUB), item: () => R.item('a1', '2026-12-23T11:00:00Z', { n: 9 }), apagar: () => R.apaga('a1'), pdf: () => R.g({ nome: 'a.pdf', sub: SUB, b64: true, conteudo: b64('dois') }), lerPdf: () => R.ler('a.pdf', SUB, { b64: true }) };
  for (const [k, f] of Object.entries(v4)) { const r = f(); assert.equal(r.ok, false, k); assert.match(r.erro, /Drive fora/, k); }
  const v7 = { chkLer: () => R.chk('chkLer', { id: ID, rev: 0 }), chkLista: () => R.chk('chkLista', {}), chkEnviar: () => R.chk('chkEnviar', { documento: documento({ id: 'chk-2' }) }), chkResponder: () => R.responde('MET-01'), chkFoto: () => R.chk('chkFoto', { id: ID, fotoId: 'f1', b64: jpg }), lerFoto: () => R.chk('chkFoto', { id: ID, fotoId: 'f1', ler: true }) };
  for (const [k, f] of Object.entries(v7)) { const r = f(); assert.equal(r.ok, false, k); assert.equal(r.tentar, true, k + ' ' + JSON.stringify(r)); assert.notEqual(r.erro, 'ausente', k); }
  assert.equal(foto(R.raiz), antes); assert.equal(R.sim.gravacoes.length, g); R.sim.falhaLixeira = null; certo(R.responde('MET-01')); certo(R.item('a1', '2026-12-23T11:00:00Z'));
});

test('pasta do PASTA_ID na lixeira: erro de configuração em toda ação, sem gravar; o GET continua respondendo', () => {
  for (const [le, K] of [[{}, {}], [{ token: 'le' }, { MODELOS_CHAVE: 'chave-ficticia-de-teste' }]]) {
    const R = novo(false, { ...P, ...K }).abre(); certo(R.item('a1', '2026-12-23T10:00:00Z')); certo(R.chk('chkFoto', { id: ID, fotoId: 'f1', b64: jpg })); certo(R.chk('chkLer', { id: ID, rev: 1 }));
    const antes = foto(R.raiz); R.raiz.setTrashed(true); const g = R.sim.gravacoes.length;
    const pedidos = { backup: () => R.g({ nome: 'a.json', conteudo: '{}' }), item: () => R.item('a1', '2026-12-23T11:00:00Z'), itemNovo: () => R.item('a2', '2026-12-23T11:00:00Z'), apagar: () => R.apaga('a1'), pdf: () => R.g({ nome: 'a.pdf', sub: SUB, b64: true, conteudo: b64('um') }), ler: () => R.ler('indice.json', EQ, le), listar: () => R.lista(EQ, le),
      modelos: () => R.g({ nome: 'modelos.json', sub: 'Gestao', conteudo: JSON.stringify(assinar({ a: 'linha-modelos', v: 1, rev: 1, geradoEm: iso(T0) }, 'chave-ficticia-de-teste')) }) };
    const e = x => ({ id: ID, evento: { id: 'ev-c' + ++n, em: iso(T0), seq: n, ...x } });
    const chks = { chkEnviar: { documento: documento({ id: 'chk-2' }) }, chkLista: {}, chkLer: { id: ID, rev: 0 }, chkResponder: { id: ID, eventos: [e({ item: 'MET-01', v: 'ok' }).evento] }, chkGrupo: e({ grupo: 'g1' }), chkResolver: e({ item: 'MET-01', v: 'ok', obs: 'visto', vistos: [] }), chkConferir: e({ deId: 'P1', itens: ['MET-01'], vistos: [] }), chkConcluir: e({ linhaToda: false }), chkEditar: e({ base: 1, nome: 'Outro nome' }),
      chkFoto: { id: ID, fotoId: 'f2', b64: jpg }, chkModelos: { ler: true }, chkCadastro: { cadastro: { rev: 4, geradoEm: iso(T0 + 1000), gente: [{ id: 'L1', t: '3', p: 'LID', enviar: true }] } } };
    assert.equal(Object.keys(chks).length, 12); for (const [a, p] of Object.entries(chks)) pedidos[a] = () => R.chk(a, p); pedidos.lerFoto = () => R.chk('chkFoto', { id: ID, fotoId: 'f1', ler: true });
    for (const [k, f] of Object.entries(pedidos)) { const r = f(); assert.equal(r.ok, false, k); assert.equal(r.erro, 'config', k + ' ' + JSON.stringify(r)); }
    assert.equal(R.g({ nome: 'a.json', conteudo: '{}', token: 'errado' }).erro, 'token', 'token errado não fica sabendo da pasta'); assert.equal(R.get().ok, true);
    assert.equal(foto(R.raiz), antes); assert.equal(R.sim.gravacoes.length, g); R.raiz.setTrashed(false); certo(R.item('a1', '2026-12-23T11:00:00Z')); certo(R.responde('MET-01'));
  }
  // isTrashed da pasta principal falhou: erro comum, para tentar de novo, e não "config"
  const R = novo(false).abre(); R.sim.falhaLixeira = nome => { if (nome === 'raiz') throw new Error('Serviço do Drive fora'); };
  for (const r of [R.item('a1', '2026-12-23T10:00:00Z'), R.lista(EQ), R.apaga('a1')]) assert.match(r.erro, /Drive fora/); const c = R.chk('chkLer', { id: ID, rev: 0 }); assert.equal(c.erro, 'falha'); assert.equal(c.tentar, true);
});

test('enviar checklist: a pergunta da lixeira não cresce com os checklists que já estão no índice', () => {
  const conta = quantos => { const R = novo(false).abre(), t = R.pasta(TURNO); for (let i = 0; i < quantos; i++) t.createFile(`outro-${i}.txt`, 'x'); for (let i = 1; i <= quantos; i++) certo(R.chk('chkEnviar', { documento: documento({ id: 'chk-a' + i, dia: iso(T0 + i * 864e5).slice(0, 10) }) }));
    R.sim.drive = {}; certo(R.chk('chkEnviar', { documento: documento({ id: 'chk-fim', turno: '1' }) })); return R.sim.drive.isTrashed; };
  assert.equal(conta(12), conta(2));
  // o arquivo que falta no índice continua sendo achado, e o apagado continua fora
  const R = novo(false).abre(), t = R.pasta(TURNO), d = R.json(`${TURNO}/${ID}.json`); t.createFile('chk-solto.json', JSON.stringify({ ...d, id: 'chk-solto', turno: '2' })); t.createFile('chk-lixo.json', JSON.stringify({ ...d, id: 'chk-lixo', turno: '1' })).setTrashed(true);
  certo(R.chk('chkEnviar', { documento: documento({ id: 'chk-3', turno: '1' }) })); assert.deepEqual(Object.keys(R.json(TURNO + '/indice.json').itens).sort(), [ID, 'chk-3', 'chk-solto'].sort());
});

test('chkLer sem mudança sai do cache com 0 chamadas ao Drive; com mudança, vai ao Drive e confere a pasta', () => {
  const R = novo(false).abre(); certo(R.chk('chkLer', { id: ID, rev: 0 })); R.sim.drive = {}; const r = certo(R.chk('chkLer', { id: ID, rev: 1 }));
  assert.equal(r.semMudanca, true); assert.deepEqual(R.sim.drive, {}, 'nem abrir a pasta'); certo(R.responde('MET-01')); R.sim.drive = {}; assert.equal(certo(R.chk('chkLer', { id: ID, rev: 1 })).rev, 2);
  assert.equal(R.sim.drive.getFolderById, 1); assert.equal(R.sim.drive.isTrashed, 4, 'pasta principal, Checklist, turno e o arquivo'); R.raiz.setTrashed(true); assert.equal(R.chk('chkLer', { id: ID, rev: 1 }).erro, 'config');
});

test('todo lugar do Linha que traduz "config" manda restaurar a pasta antes de criar outra', () => {
  const FRASE = 'ou a pasta está na lixeira do Drive: restaure antes de criar outra', T = ['linha', 'meu-turno', 'manutencao'].map(b => app.text('celular/' + b)).join('\n');
  const L = [...T.matchAll(/erro==='config'\?'([^']+)'/g), ...T.matchAll(/config:'(O receptor[^']+)'/g)].map(m => m[1]); assert.equal(L.length, 6, L.join('|')); for (const t of L) { assert.match(t, /sem a pasta (do Drive )?configurada/); assert.ok(t.includes(FRASE), t); }
});

// ---- v8 · Cadastro de campo e avisos ----
const CAD = '20261224-7001-1-ab12', DIR = 'Cadastro/' + CAD, F1 = 'EQ01_Tampadora_20261224_01.jpg', sha = b => createHash('sha256').update(Buffer.from(b, 'base64')).digest('hex');
const cad = (R, x) => R.g({ acao: 'cadEnviar', id: CAD, ...x }), fotoCad = R => cad(R, { nome: F1, conteudo: jpg, b64: true, tipo: 'image/jpeg', sha256: sha(jpg) }), prop = JSON.stringify({ a: 'linha-cadastro-proposta', v: 1, id: CAD, mudancas: { fotos: [{ nome: F1, bytes: 64 }] } }), fecha = R => cad(R, { nome: 'proposta.json', conteudo: prop });
const av = (R, acao, p, porId = 'A1') => R.g({ acao, aparelho: 'ap-' + porId, porId, enviadoEm: iso(R.sim.agora), av: p }), conf = rev => ({ config: { rev, geradoEm: iso(T0), fuso: 'America/Sao_Paulo', jornadas: [{ c: 'T1', i: '06:00', f: '14:30', de: '2026-01-01', ate: '', dias: [] }], ev: {} } });
const URL1 = 'https://fcm.googleapis.com/fcm/send/ficticio-1', semHora = r => { const { agora: _a, ...x } = r; return x; };

duas('Cadastro: foto, proposta e pasta na lixeira não contam como recebidas', v => {
  const R = novo(v); certo(fotoCad(R)); R.arquivo(DIR + '/' + F1).setTrashed(true); assert.equal(fecha(R).erro, 'cadastro: faltam fotos'); assert.equal(certo(fotoCad(R)).ja, undefined); certo(fecha(R)); assert.equal(certo(fecha(R)).ja, true);
  R.arquivo(DIR + '/proposta.json').setTrashed(true); assert.equal(certo(fecha(R)).ja, undefined, 'proposta apagada não fecha a pasta');
  for (const c of [DIR, 'Cadastro']) { const velha = R.pasta(c); velha.setTrashed(true); const antes = foto(velha); assert.equal(fecha(R).erro, 'cadastro: faltam fotos'); assert.equal(certo(fotoCad(R)).ja, undefined); certo(fecha(R)); assert.equal(foto(velha), antes); assert.deepEqual(R.pasta(DIR).arquivos.map(a => a.nome), [F1, 'proposta.json']); }
});

duas('avisos: configuração, inscrição, envios e pasta na lixeira não valem, e nada é gravado nelas', v => {
  const R = novo(v); certo(av(R, 'avisoConfig', conf(9))); assert.equal(av(R, 'avisoConfig', conf(2)).ok === true && av(R, 'avisoConfig', conf(2)).repetido === undefined, false, 'a rev menor não troca'); R.arquivo('Checklist/avisos.json').setTrashed(true); certo(av(R, 'avisoConfig', conf(2))); assert.equal(R.json('Checklist/avisos.json').rev, 2);
  const q = certo(av(R, 'avisoInscrever', { endpoint: URL1 })), novas = () => R.post({ acao: 'avisoNovos', av: { id: q.id, chave: q.chave } }); certo(novas()); const velha = R.pasta('Checklist/avisos'); velha.setTrashed(true); const antes = foto(velha); assert.equal(novas().erro, 'token'); certo(av(R, 'avisoInscrever', { endpoint: URL1 })); certo(av(R, 'avisoContato', { fila: 0 })); assert.equal(foto(velha), antes); assert.ok(R.pasta('Checklist/avisos') !== velha);
});

duas('rodada dos avisos: item, cadastro, envio e pasta da equipe na lixeira não contam', v => {
  const monta = () => { const R = novo(v, { ...P, ...chavesAviso() }); R.sim.agora = Date.parse('2026-12-24T17:00:00Z'); certo(av(R, 'avisoConfig', conf(1))); certo(R.chk('chkCadastro', { cadastro: { rev: 1, geradoEm: iso(T0), gente: [{ id: 'A1', t: 'T1', p: 'TEC', enviar: false }] } })); certo(av(R, 'avisoInscrever', { endpoint: URL1 })); certo(R.g({ nome: 'item-mm-a1.json', sub: SUB, conteudo: JSON.stringify({ mm: [{ id: 'a1', tecId: 'A1', ini: '2026-12-24T09:00', fim: '', sit: 'concluida' }], item: { completo: false } }), item: { k: 'mm', id: 'a1', dia: '2026-12-24', editadoEm: iso(R.sim.agora) } })); R.sim.envia = m => Object.fromEntries(m.map(x => [x.k, { status: 201 }])); return R; };
  const C = monta(); C.ctx.avisosRodada(); assert.equal(C.sim.envios.length, 1, 'controle: sem nada na lixeira, envia');
  for (const [c, motivo] of [['Checklist/avisos.json', 'sem-config'], ['Checklist/cadastro.json', 'sem-cadastro'], ['Checklist/avisos/inscricoes.json', 'sem-inscricao'], ['Gestao/equipe/2026-12-24.json', 'nada']]) { const R = monta(); R.arquivo(c).setTrashed(true); assert.equal(R.ctx.avisosRodada().motivo, motivo, c); assert.equal(R.sim.envios.length, 0); }
  for (const c of ['Gestao/equipe', 'Gestao', 'Checklist', 'Checklist/avisos']) { const R = monta(); R.pasta(c).setTrashed(true); R.ctx.avisosRodada(); assert.equal(R.sim.envios.length, 0, c); }
  const L = monta(), p = L.pasta('Checklist/avisos'), velho = p.createFile('envios-2020-01-01.json', '{}'); velho.setTrashed(true); const g = L.sim.gravacoes.length; L.ctx.avisosRodada(); assert.equal(L.sim.gravacoes.slice(g).filter(x => x.op === 'setTrashed').length, 0, 'a limpeza não mexe no que já está na lixeira');
});

test('a própria pasta do receptor na lixeira: as ações novas recusam com erro claro, as antigas com "config", e nada é gravado', () => {
  const R = novo(false, { ...P, ...chavesAviso() }); certo(av(R, 'avisoConfig', conf(1))); const q = certo(av(R, 'avisoInscrever', { endpoint: URL1 })), antes = foto(R.raiz); R.raiz.setTrashed(true); const g = R.sim.gravacoes.length;
  for (const f of [fotoCad, fecha]) assert.deepEqual(f(R), { ok: false, erro: 'cadastro: a pasta do receptor está na lixeira do Drive', v: 8 });
  for (const [a, p] of [['avisoConfig', conf(2)], ['avisoInscrever', { endpoint: URL1 }], ['avisoSair', { id: q.id }], ['avisoContato', { fila: 0 }]]) assert.equal(semHora(av(R, a, p)).erro, 'pasta-lixeira', a);
  const n = R.post({ acao: 'avisoNovos', av: { id: q.id, chave: q.chave } }); assert.equal(n.erro, 'falha', 'sem token, não diz o motivo'); assert.equal(R.ctx.avisosRodada().motivo, 'pasta-lixeira'); assert.equal(R.sim.registros.length, 1); assert.throws(() => R.ctx.prepararAvisos(), /lixeira/); assert.equal(R.sim.acionadores.length, 0);
  assert.equal(foto(R.raiz), antes); assert.equal(R.sim.gravacoes.length, g); assert.equal(R.g({ nome: 'x.json', sub: 'Gestao', conteudo: '{}' }).erro, 'config'); assert.equal(R.sim.gravacoes.length, g);
});

test('isTrashed falhou nas ações novas: erro, nunca ausência, e nada é gravado', () => {
  const R = novo(false, { ...P, ...chavesAviso() }); certo(fotoCad(R)); certo(av(R, 'avisoConfig', conf(1))); const q = certo(av(R, 'avisoInscrever', { endpoint: URL1 })), antes = foto(R.raiz), g = R.sim.gravacoes.length;
  for (const alvo of ['raiz', 'Cadastro', CAD, F1]) { R.sim.falhaLixeira = n => { if (n === alvo) throw new Error('Drive fora'); }; for (const f of [fotoCad, fecha]) assert.match(f(R).erro, /Drive fora/, alvo); }
  for (const alvo of ['raiz', 'Checklist', 'avisos', 'inscricoes.json']) { R.sim.falhaLixeira = n => { if (n === alvo) throw new Error('Drive fora'); }; assert.equal(av(R, 'avisoInscrever', { endpoint: URL1 }).erro, 'falha', alvo); assert.equal(R.post({ acao: 'avisoNovos', av: { id: q.id, chave: q.chave } }).erro, 'falha', alvo); }
  for (const alvo of ['raiz', 'Checklist', 'avisos.json']) { R.sim.falhaLixeira = n => { if (n === alvo) throw new Error('Drive fora'); }; assert.equal(R.ctx.avisosRodada().motivo, 'falha', alvo); }
  assert.equal(foto(R.raiz), antes); assert.equal(R.sim.gravacoes.length, g); R.sim.falhaLixeira = null; assert.equal(certo(fotoCad(R)).ja, true);
});
