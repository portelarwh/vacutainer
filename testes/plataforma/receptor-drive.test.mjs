// Receptor do Drive v4 (14–15/12/2026): listar e ler (v3) e o resumo da equipe por dia em Gestao/equipe (v4), com token de gravação
// e token de leitura (só Gestao e Gestao/equipe). Drive, propriedades e saída do Apps Script em memória (testes/receptor-sim.cjs). Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { receptor } = createRequire(import.meta.url)('../receptor-sim.cjs');
const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' };

test('GET anuncia a versão 5 com leitura e leitura de PDF', () => {
  const r = receptor(P).get();
  assert.equal(r.v, 5); assert.equal(r.pdfLer, true); assert.equal(r.ler, true); assert.equal(r.sub, true);
});

test('token de gravação lista e lê a raiz e a pasta Gestao', () => {
  const { post } = receptor(P);
  assert.equal(post({ token: 'grava', nome: 'backup-linha-a.json', conteudo: '{"a":1}' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'indice.json', conteudo: '{"d":2}', sub: 'Gestao' }).ok, true);
  const L = post({ token: 'grava', acao: 'listar' });
  assert.equal(L.ok, true); assert.deepEqual(L.arquivos.map(a => a.nome), ['backup-linha-a.json']);
  assert.match(L.arquivos[0].em, /^2026-12-14T/);
  assert.deepEqual(post({ token: 'grava', acao: 'ler', nome: 'backup-linha-a.json' }), { ok: true, nome: 'backup-linha-a.json', conteudo: '{"a":1}', v: 5 });
  assert.equal(post({ token: 'grava', acao: 'ler', nome: 'indice.json', sub: 'Gestao' }).conteudo, '{"d":2}');
});

test('token de leitura só lista e lê a pasta Gestao', () => {
  const { post } = receptor(P);
  post({ token: 'grava', nome: 'backup-linha-a.json', conteudo: '{}' });
  post({ token: 'grava', nome: '2026-12-13.json', conteudo: '{"dia":1}', sub: 'Gestao' });
  assert.deepEqual(post({ token: 'le', acao: 'listar', sub: 'Gestao' }).arquivos.map(a => a.nome), ['2026-12-13.json']);
  assert.equal(post({ token: 'le', acao: 'ler', nome: '2026-12-13.json', sub: 'Gestao' }).conteudo, '{"dia":1}');
  assert.equal(post({ token: 'le', acao: 'listar' }).erro, 'token');
  assert.equal(post({ token: 'le', acao: 'ler', nome: 'backup-linha-a.json' }).erro, 'token');
  assert.equal(post({ token: 'le', nome: 'x.json', conteudo: '{}', sub: 'Gestao' }).erro, 'token');
});

test('ler recusa arquivo ausente e nome que sobe de pasta; listar não cria pasta', () => {
  const { post, raiz } = receptor(P);
  assert.equal(post({ token: 'grava', acao: 'ler', nome: 'nada.json' }).erro, 'ausente');
  assert.equal(post({ token: 'grava', acao: 'ler', nome: '../x.json' }).erro, 'nome');
  assert.equal(post({ token: 'grava', acao: 'ler', nome: 'a/b.json' }).erro, 'nome');
  assert.deepEqual(post({ token: 'le', acao: 'listar', sub: 'Gestao' }).arquivos, []);
  assert.equal(raiz.pastas.length, 0, 'listar uma pasta que não existe não a cria');
});

test('sem TOKEN_LEITURA configurado, nenhum outro token lê', () => {
  const { post } = receptor({ TOKEN: 'grava', PASTA_ID: 'x' });
  assert.equal(post({ token: '', acao: 'listar', sub: 'Gestao' }).erro, 'token');
  assert.equal(post({ token: 'null', acao: 'listar', sub: 'Gestao' }).erro, 'token');
});

// ---- v4 · resumo da equipe ----
const D = '2026-12-15', SUB = 'Técnicos/9002 João';
const pac = (id, ed, completo, extra) => JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'item-mm-' + id, mt: [], rt: [], mm: [{ a: 'manutencao', id, editadoEm: ed, tec: 'João', tecId: '9002', ...(extra || {}) }], alteracoes: [], item: { k: 'mm', id, dia: D, editadoEm: ed, completo } });
const envia = (post, id, ed, completo, dia, extra) => post({ token: 'grava', nome: 'item-mm-' + id + '.json', sub: SUB, conteudo: pac(id, ed, completo, extra), tipo: 'application/json', item: { k: 'mm', id, dia: dia || D, editadoEm: ed } });

test('GET anuncia a versão 5 com resumo da equipe', () => {
  const r = receptor(P).get();
  assert.equal(r.v, 5); assert.equal(r.equipe, true);
});

test('item grava o arquivo e entra no resumo do dia', () => {
  const R = receptor(P);
  assert.equal(envia(R.post, 'a1', '2026-12-15T10:00:00Z', false).ok, true);
  assert.ok(R.arquivo(SUB + '/item-mm-a1.json'), 'arquivo na pasta do técnico');
  const dia = R.json('Gestao/equipe/' + D + '.json');
  assert.equal(dia.a, 'linha-equipe-dia'); assert.equal(dia.dia, D); assert.equal(dia.rev, 1);
  assert.equal(dia.mm.length, 1); assert.equal(dia.mm[0].id, 'a1'); assert.equal(dia.mm[0]._andamento, true); assert.equal(dia.mm[0]._em, '2026-12-15T10:00:00Z');
  assert.deepEqual(dia.mt, []); assert.deepEqual(dia.rt, []);
  const ind = R.json('Gestao/equipe/indice.json');
  assert.equal(ind.a, 'linha-equipe-indice'); assert.equal(ind.itens['mm:a1'], D); assert.equal(ind.dias[D].rev, 1); assert.ok(ind.dias[D].em);
});

test('edição substitui pelo id, sem duplicar; completo tira o em andamento', () => {
  const R = receptor(P);
  envia(R.post, 'a1', '2026-12-15T10:00:00Z', false);
  envia(R.post, 'a1', '2026-12-15T10:05:00Z', true, D, { acao: 'trocou a correia' });
  const dia = R.json('Gestao/equipe/' + D + '.json');
  assert.equal(dia.mm.length, 1); assert.equal(dia.rev, 2); assert.equal(dia.mm[0].acao, 'trocou a correia'); assert.equal(dia.mm[0]._andamento, undefined);
  assert.equal(R.pasta(SUB).arquivos.filter(a => !a.lixo).length, 1, 'um arquivo só por item');
});

test('editadoEm mais antigo não sobrescreve (nem o resumo nem o arquivo)', () => {
  const R = receptor(P);
  envia(R.post, 'a1', '2026-12-15T10:05:00Z', true, D, { acao: 'nova' });
  const r = envia(R.post, 'a1', '2026-12-15T10:00:00Z', false, D, { acao: 'velha' });
  assert.equal(r.ok, true); assert.equal(r.antigo, true);
  const dia = R.json('Gestao/equipe/' + D + '.json');
  assert.equal(dia.mm[0].acao, 'nova'); assert.equal(dia.rev, 1);
  assert.equal(JSON.parse(R.arquivo(SUB + '/item-mm-a1.json').c).mm[0].acao, 'nova');
});

test('troca de dia tira o item do dia antigo', () => {
  const R = receptor(P);
  envia(R.post, 'a1', '2026-12-15T10:00:00Z', true);
  envia(R.post, 'a1', '2026-12-15T10:10:00Z', true, '2026-12-14');
  assert.deepEqual(R.json('Gestao/equipe/' + D + '.json').mm, []);
  assert.equal(R.json('Gestao/equipe/2026-12-14.json').mm[0].id, 'a1');
  const ind = R.json('Gestao/equipe/indice.json');
  assert.equal(ind.itens['mm:a1'], '2026-12-14'); assert.equal(ind.dias[D].rev, 2); assert.equal(ind.dias['2026-12-14'].rev, 1);
});

test('apagado tira do resumo e põe o arquivo no lixo', () => {
  const R = receptor(P);
  envia(R.post, 'a1', '2026-12-15T10:00:00Z', true);
  envia(R.post, 'a2', '2026-12-15T10:00:00Z', true);
  const r = R.post({ token: 'grava', nome: 'item-mm-a1.json', sub: SUB, item: { k: 'mm', id: 'a1', apagado: true } });
  assert.equal(r.ok, true);
  assert.deepEqual(R.json('Gestao/equipe/' + D + '.json').mm.map(x => x.id), ['a2']);
  assert.equal(R.json('Gestao/equipe/indice.json').itens['mm:a1'], undefined);
  assert.equal(R.arquivo(SUB + '/item-mm-a1.json'), null);
  assert.equal(R.pasta(SUB).arquivos.find(a => a.nome === 'item-mm-a1.json').lixo, true);
});

test('item inválido é recusado sem gravar nada', () => {
  const R = receptor(P);
  for (const item of [{ k: 'xx', id: 'a', dia: D }, { k: 'mm', id: '', dia: D }, { k: 'mm', id: 'a', dia: '15/12/2026' }])
    assert.equal(R.post({ token: 'grava', nome: 'item-x.json', sub: SUB, conteudo: '{}', item }).erro, 'item');
  assert.equal(R.raiz.pastas.length, 0);
});

test('token de leitura lê Gestao/equipe e mais nada', () => {
  const R = receptor(P);
  envia(R.post, 'a1', '2026-12-15T10:00:00Z', true);
  assert.deepEqual(R.post({ token: 'le', acao: 'listar', sub: 'Gestao/equipe' }).arquivos.map(a => a.nome).sort(), [D + '.json', 'indice.json']);
  assert.equal(JSON.parse(R.post({ token: 'le', acao: 'ler', sub: 'Gestao/equipe', nome: 'indice.json' }).conteudo).itens['mm:a1'], D);
  assert.equal(R.post({ token: 'le', acao: 'ler', sub: SUB, nome: 'item-mm-a1.json' }).erro, 'token', 'o JSON do item na pasta da pessoa não é lido (v5 só libera .pdf)');
  assert.equal(R.post({ token: 'le', acao: 'listar', sub: 'Operação/Ana' }).erro, 'token');
  assert.equal(R.post({ token: 'le', nome: 'item-mm-b.json', sub: SUB, conteudo: pac('b', 'x', true), item: { k: 'mm', id: 'b', dia: D, editadoEm: 'x' } }).erro, 'token');
});

test('POST sem item segue como na v3 (não cria Gestao)', () => {
  const R = receptor(P);
  assert.equal(R.post({ token: 'grava', nome: 'ordem-x.json', conteudo: '{}', sub: SUB }).ok, true);
  assert.ok(R.arquivo(SUB + '/ordem-x.json'));
  assert.equal(R.pasta('Gestao'), null);
});

test('o índice esquece dias e itens de mais de 60 dias (o arquivo do dia fica)', () => {
  const R = receptor(P);
  envia(R.post, 'velho', '2020-01-01T10:00:00Z', true, '2020-01-01');
  const ind = R.json('Gestao/equipe/indice.json');
  assert.equal(ind.itens['mm:velho'], undefined); assert.equal(ind.dias['2020-01-01'], undefined);
  assert.ok(R.json('Gestao/equipe/2020-01-01.json'));
});

// v5 (Linha 2.31.0): o token de leitura lista e lê os PDFs de Técnicos/<pessoa> (a ficha da Equipe abre o PDF do atendimento)
const PDF_B64 = Buffer.from('%PDF-1.4 fictício\n%%EOF').toString('base64');
test('v5: ler com b64 devolve o PDF em base64; o token de leitura lê só PDF em Técnicos/<pessoa>', () => {
  const { post } = receptor(P);
  assert.equal(post({ token: 'grava', nome: '2026-12-11_TULLIP-A_OS-1_AT-6131.pdf', conteudo: PDF_B64, b64: true, tipo: 'application/pdf', sub: 'Técnicos/9002 João' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'item-mm-a1.json', conteudo: '{"x":1}', sub: 'Técnicos/9002 João' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'outro.pdf', conteudo: PDF_B64, b64: true, sub: 'Operação/7 Ana' }).ok, true);
  const L = post({ token: 'le', acao: 'listar', sub: 'Técnicos/9002 João' });
  assert.equal(L.ok, true); assert.deepEqual(L.arquivos.map(a => a.nome).sort(), ['2026-12-11_TULLIP-A_OS-1_AT-6131.pdf', 'item-mm-a1.json']);
  const r = post({ token: 'le', acao: 'ler', nome: '2026-12-11_TULLIP-A_OS-1_AT-6131.pdf', sub: 'Técnicos/9002 João', b64: true });
  assert.equal(r.ok, true); assert.equal(r.b64, PDF_B64); assert.equal(r.conteudo, undefined);
  assert.equal(post({ token: 'grava', acao: 'ler', nome: '2026-12-11_TULLIP-A_OS-1_AT-6131.pdf', sub: 'Técnicos/9002 João', b64: true }).b64, PDF_B64, 'gravação lê igual');
  // o que o token de leitura NÃO alcança
  assert.equal(post({ token: 'le', acao: 'ler', nome: 'item-mm-a1.json', sub: 'Técnicos/9002 João' }).erro, 'token', 'só .pdf');
  assert.equal(post({ token: 'le', acao: 'ler', nome: 'outro.pdf', sub: 'Operação/7 Ana', b64: true }).erro, 'token', 'só Técnicos');
  assert.equal(post({ token: 'le', acao: 'listar', sub: 'Operação/7 Ana' }).erro, 'token');
  assert.equal(post({ token: 'le', acao: 'listar', sub: 'Técnicos' }).erro, 'token', 'não lista as pessoas');
  assert.equal(post({ token: 'le', acao: 'listar' }).erro, 'token');
  assert.equal(post({ token: 'le', acao: 'ler', nome: 'x.pdf', sub: 'Técnicos/9002 João', b64: true }).erro, 'ausente');
  assert.equal(post({ token: 'le', nome: 'z.pdf', conteudo: PDF_B64, b64: true, sub: 'Técnicos/9002 João' }).erro, 'token', 'leitura não grava');
});
