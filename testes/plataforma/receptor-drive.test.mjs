// Receptor do Drive v4–v6 (14–21/12/2026): listar e ler (v3), o resumo da equipe por dia em Gestao/equipe (v4), PDF (v5) e modelos assinados (v6), com token de gravação
// e token de leitura (só Gestao e Gestao/equipe). Drive, propriedades e saída do Apps Script em memória (testes/receptor-sim.cjs). Dados fictícios.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import helpers from '../../scripts/html.cjs';
import { comRegras } from '../../scripts/receptor-regras.mjs';
const { receptor, assinar, semV9 } = createRequire(import.meta.url)('../receptor-sim.cjs');
const P = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x' };

test('GET anuncia a versão 9 com leitura e leitura de PDF', () => {
  const r = receptor(P).get();
  assert.equal(r.v, 9); assert.equal(r.pdfLer, true); assert.equal(r.ler, true); assert.equal(r.sub, true);
});

test('token de gravação lista e lê a raiz e a pasta Gestao', () => {
  const { post } = receptor(P);
  assert.equal(post({ token: 'grava', nome: 'backup-linha-a.json', conteudo: '{"a":1}' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'indice.json', conteudo: '{"d":2}', sub: 'Gestao' }).ok, true);
  const L = post({ token: 'grava', acao: 'listar' });
  assert.equal(L.ok, true); assert.deepEqual(L.arquivos.map(a => a.nome), ['backup-linha-a.json']);
  assert.match(L.arquivos[0].em, /^2026-12-14T/);
  assert.deepEqual(post({ token: 'grava', acao: 'ler', nome: 'backup-linha-a.json' }), { ok: true, nome: 'backup-linha-a.json', conteudo: '{"a":1}', v: 9 });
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

test('GET anuncia a versão 9 com resumo da equipe', () => {
  const r = receptor(P).get();
  assert.equal(r.v, 9); assert.equal(r.equipe, true);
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

// ---- v6 · Gestao/modelos.json assinado pela plataforma (REP-09) ----
const CHAVE = 'chave-ficticia-dos-modelos-123';
const PK = { TOKEN: 'grava', TOKEN_LEITURA: 'le', PASTA_ID: 'x', MODELOS_CHAVE: CHAVE };
const mod = (rev, em, extra) => ({ a: 'linha-modelos', v: 1, id: 'm' + rev, rev, geradoEm: em || '2026-12-20T10:00:00.000Z', semente: '1.4', aprovadas: [],
  cil: { categorias: [{ id: 'SEG', nome: '1 · Segurança', ordem: 1, ativo: true }], itens: [{ id: 'SEG-01', cat: 'SEG', o: 'Paramentação e EPI — ação', min: 5, ativo: true, gmp: false }], centerline: [] }, form: { modelos: [] }, ...extra });
const gravaMd = (post, o, extra) => post({ token: 'grava', nome: 'modelos.json', sub: 'Gestao', tipo: 'application/json', conteudo: typeof o === 'string' ? o : JSON.stringify(o), ...extra });

test('v6: GET anuncia mdAssinado e se a chave está configurada, sem o valor', () => {
  const a = receptor(PK).get(), b = receptor(P).get();
  assert.equal(a.v, 9); assert.equal(a.mdAssinado, true); assert.equal(a.mdChave, true); assert.equal(b.mdChave, false);
  assert.ok(!JSON.stringify(a).includes(CHAVE), 'a chave nunca sai');
});

test('v6: com MODELOS_CHAVE, modelos.json sem assinatura é recusado e nada é gravado', () => {
  const { post, json } = receptor(PK);
  const r = gravaMd(post, mod(1));
  assert.equal(r.ok, false); assert.equal(r.erro, 'modelos.json sem assinatura da plataforma');
  assert.equal(json('Gestao/modelos.json'), null);
});

test('v6: assinatura errada, de outra chave ou de conteúdo adulterado é recusada', () => {
  const { post, json } = receptor(PK);
  assert.equal(gravaMd(post, { ...mod(1), assinatura: 'ab'.repeat(32) }).erro, 'assinatura dos modelos não confere');
  assert.equal(gravaMd(post, assinar(mod(1), 'outra-chave')).erro, 'assinatura dos modelos não confere');
  const adulterado = assinar(mod(1), CHAVE); adulterado.cil.itens[0].o = 'Pular a paramentação';
  assert.equal(gravaMd(post, adulterado).erro, 'assinatura dos modelos não confere');
  assert.equal(json('Gestao/modelos.json'), null);
});

test('v6: assinatura certa grava; a ordem das chaves no texto não importa; mesma assinatura em maiúsculas vale', () => {
  const { post, json } = receptor(PK);
  const s = assinar(mod(1), CHAVE);
  const r = gravaMd(post, s); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(json('Gestao/modelos.json').assinatura, s.assinatura);
  const invertido = JSON.stringify(Object.fromEntries(Object.entries(assinar(mod(2), CHAVE)).reverse()));
  assert.equal(gravaMd(post, invertido).ok, true); assert.equal(json('Gestao/modelos.json').rev, 2);
  const s3 = assinar(mod(3), CHAVE); assert.equal(gravaMd(post, { ...s3, assinatura: s3.assinatura.toUpperCase() }).ok, true);
});

test('v6: com a chave, rev mais antiga que a publicada, PDF e apagar modelos.json são recusados', () => {
  const { post, json } = receptor(PK);
  assert.equal(gravaMd(post, assinar(mod(5, '2026-12-20T10:00:00.000Z'), CHAVE)).ok, true);
  assert.equal(gravaMd(post, assinar(mod(4), CHAVE)).erro, 'modelos.json mais antigo que o publicado');
  assert.equal(gravaMd(post, assinar(mod(5, '2026-12-19T10:00:00.000Z'), CHAVE)).erro, 'modelos.json mais antigo que o publicado');
  assert.equal(gravaMd(post, assinar(mod(5, '2026-12-20T10:00:00.000Z'), CHAVE)).ok, true, 'a mesma de novo passa');
  assert.match(gravaMd(post, 'JVBERg==', { b64: true }).erro, /texto assinado/);
  assert.match(post({ token: 'grava', nome: 'modelos.json', sub: 'Gestao', item: { k: 'mm', id: 'x', apagado: true } }).erro, /texto assinado/);
  assert.equal(json('Gestao/modelos.json').rev, 5);
});

test('v6: variações do caminho (sub com espaço ou caixa diferente, nome em maiúsculas) também exigem assinatura', () => {
  const { post } = receptor(PK);
  for (const [sub, nome] of [[' Gestao ', 'modelos.json'], ['gestao', 'modelos.json'], ['Gestao', 'Modelos.JSON'], [['Gestao'], 'modelos.json'], ['Gestao//', 'modelos.json']])
    assert.equal(post({ token: 'grava', nome, sub, conteudo: JSON.stringify(mod(1)) }).erro, 'modelos.json sem assinatura da plataforma', JSON.stringify([sub, nome]));
});

test('v6: sem MODELOS_CHAVE grava como a v5 (com ou sem assinatura)', () => {
  const { post, json } = receptor(P);
  assert.equal(gravaMd(post, mod(1)).ok, true); assert.equal(json('Gestao/modelos.json').rev, 1);
  assert.equal(gravaMd(post, assinar(mod(0), 'qualquer')).ok, true, 'sem chave não confere nem a rev'); assert.equal(json('Gestao/modelos.json').rev, 0);
});

test('v6: com a chave, os outros arquivos não mudam (backup, índice, propostas, item, PDF, modelos.json fora de Gestao)', () => {
  const { post, json } = receptor(PK);
  assert.equal(post({ token: 'grava', nome: 'backup-linha-a.json', conteudo: '{"a":1}' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'indice.json', conteudo: '{"md":{"h":"x"}}', sub: 'Gestao' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'proposta-r0-7001-1.json', conteudo: '{"a":"linha-modelos-proposta"}', sub: 'Checklist' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'modelos.json', conteudo: '{"x":1}', sub: 'Checklist' }).ok, true);
  assert.equal(post({ token: 'grava', nome: 'a.pdf', conteudo: PDF_B64, b64: true, sub: 'Técnicos/9002 João' }).ok, true);
  assert.equal(envia(post, 'v6', '2026-12-15T10:00:00Z', true).ok, true);
  assert.equal(json('Checklist/modelos.json').x, 1); assert.equal(json('Gestao/equipe/' + D + '.json').mm.length, 1);
  assert.equal(post({ token: 'le', nome: 'modelos.json', sub: 'Gestao', conteudo: JSON.stringify(assinar(mod(1), CHAVE)) }).erro, 'token', 'leitura continua sem gravar');
});

test('v6 (revisão): chave "__proto__" fora da assinatura é recusada; conteúdo que não é texto é recusado', () => {
  const { post, json } = receptor(PK);
  const s = assinar(mod(1), CHAVE);
  const txt = JSON.stringify(s).replace(/^\{/, '{"__proto__":{"cil":{"itens":[]}},');
  assert.equal(gravaMd(post, txt).erro, 'assinatura dos modelos não confere');
  assert.match(post({ token: 'grava', nome: 'modelos.json', sub: 'Gestao', conteudo: [JSON.stringify(s)] }).erro, /texto assinado/);
  assert.equal(json('Gestao/modelos.json'), null);
});

test('v6 (revisão): modelos.json publicado sem assinatura válida (rev 999999) não trava o pacote assinado; o assinado continua valendo', () => {
  const props = { ...P }, { post, json } = receptor(props);
  assert.equal(gravaMd(post, mod(999999)).ok, true, 'gravado antes de ligar a chave');
  props.MODELOS_CHAVE = CHAVE;
  assert.equal(gravaMd(post, { ...mod(1000000), assinatura: 'ab'.repeat(32) }).erro, 'assinatura dos modelos não confere');
  const r = gravaMd(post, assinar(mod(3), CHAVE)); assert.equal(r.ok, true, JSON.stringify(r)); assert.equal(json('Gestao/modelos.json').rev, 3);
  assert.equal(gravaMd(post, assinar(mod(2), CHAVE)).erro, 'modelos.json mais antigo que o publicado', 'o publicado assinado continua valendo');
});

test('v6 (revisão): MODELOS_CHAVE com menos de 16 caracteres recusa modelos.json', () => {
  const { post, json } = receptor({ ...PK, MODELOS_CHAVE: 'curta' });
  assert.equal(gravaMd(post, assinar(mod(1), 'curta')).erro, 'MODELOS_CHAVE curta: use pelo menos 16 caracteres');
  assert.equal(json('Gestao/modelos.json'), null);
});

test('sem PASTA_ID o receptor recusa com "config", não com "token" (CEL-15)', () => {
  const { post } = receptor({ TOKEN: 'grava', TOKEN_LEITURA: 'le' });
  assert.equal(post({ token: 'grava', nome: 'a.json', conteudo: '{}' }).erro, 'config');
  assert.equal(post({ token: 'le', acao: 'listar', sub: 'Gestao' }).erro, 'config');
  assert.equal(post({ token: 'errado', nome: 'a.json', conteudo: '{}' }).erro, 'config');
  assert.equal(receptor({ TOKEN: 'grava', PASTA_ID: 'x' }).post({ token: 'errado', nome: 'a.json', conteudo: '{}' }).erro, 'token');
});

// ---- v8 · marca "Continua no próximo turno" no resumo da equipe (24/12/2026) ----
const T8 = Date.parse('2026-12-15T12:00:00Z'), MARCA = { dia: D, turno: 'T1', motivo: 'peca', txt: '', em: '2026-12-15T11:00:00.000Z' };
const manda = (R, quem, x = {}, ed = '2026-12-15T10:00:00Z', id = 'a1') => R.post({ token: 'grava', nome: 'item-mm-' + id + '.json', sub: SUB, conteudo: JSON.stringify({ ...JSON.parse(pac(id, ed, false, x)), ...(quem === undefined ? {} : { origem: { n: 'Pessoa', id: quem } }) }), tipo: 'application/json', item: { k: 'mm', id, dia: x.dia || D, editadoEm: ed } });
const marcaDe = (R, dia = D) => R.json('Gestao/equipe/' + dia + '.json').mm.find(x => x.id === 'a1')._continua;

test('Continua: o reenvio de um colega sem a marca não a apaga; o dono tira e troca', () => {
  const novo8 = () => { const R = receptor({ TOKEN: 'grava', PASTA_ID: 'x' }, { agora: T8 }); assert.equal(manda(R, '9002', { _continua: MARCA }).ok, true); return R; };
  for (const quem of ['7777', '', undefined, null, 9]) { const R = novo8(); assert.deepEqual(manda(R, quem), { ok: true, nome: 'item-mm-a1.json', v: 9 }); assert.deepEqual(marcaDe(R), MARCA, String(quem)); assert.equal('_continua' in JSON.parse(R.arquivo(SUB + '/item-mm-a1.json').c).mm[0], false, 'o arquivo do item fica como veio'); }
  const R = novo8(); manda(R, '7777', { sint: 'outro' }, '2026-12-15T11:30:00Z'); assert.deepEqual(marcaDe(R), MARCA, 'edição do colega'); manda(R, '7777', { dia: '2026-12-14' }, '2026-12-15T11:40:00Z'); assert.deepEqual(marcaDe(R, '2026-12-14'), MARCA, 'mudou de dia'); manda(R, '9002', { dia: '2026-12-14' }, '2026-12-15T11:40:00Z'); assert.equal(marcaDe(R, '2026-12-14'), undefined, 'o dono tirou');
  const outra = { ...MARCA, motivo: 'turno' }, Q = novo8(); manda(Q, '9002', { _continua: outra }); assert.deepEqual(marcaDe(Q), outra); manda(Q, '7777', { _continua: null }); assert.equal(marcaDe(Q), null, 'campo presente vale como veio');
  const T = novo8(); manda(T, '7777', { tecId: '7777' }); assert.equal(marcaDe(T), undefined, 'mudou de técnico: a marca era do outro');
  const O = novo8(); manda(O, '8888', { tecId: '7777' }); assert.equal(marcaDe(O), undefined, 'um terceiro reenvia já com o técnico novo'); const G = novo8(); manda(G, '9002', { tecId: '', _continua: MARCA }); manda(G, '8888', { tecId: '' }); assert.equal(marcaDe(G), undefined, 'sem ID de técnico não há dono');
  const rt = (R, x) => R.post({ token: 'grava', nome: 'item-rt-r1.json', sub: SUB, conteudo: JSON.stringify({ rt: [{ id: 'r1', tecId: '9002', ...x }], origem: { id: '7777' }, item: { completo: true } }), item: { k: 'rt', id: 'r1', dia: D, editadoEm: 'x' } }), W = novo8(); rt(W, { _continua: MARCA }); rt(W, {}); assert.equal('_continua' in W.json('Gestao/equipe/' + D + '.json').rt[0], false, 'só no atendimento');
  const V = novo8(); V.sim.agora = T8 + 8 * 864e5; manda(V, '7777'); assert.equal(marcaDe(V), undefined, 'passou de 7 dias, como no celular'); const N = novo8(); manda(N, '7777', {}, '2026-12-15T09:00:00Z'); assert.deepEqual(marcaDe(N), MARCA, 'versão antiga nem entra');
});

test('itens da v4 à v7: 600 envios sorteados dão a mesma resposta e o mesmo Drive da v7, fora v e a marca mantida', () => {
  const v7 = comRegras(fs.readFileSync(new URL('../amostras/receptor-v7.gs', import.meta.url), 'utf8'), helpers.load().text('celular/turno-regras')), A = receptor({ TOKEN: 'grava', PASTA_ID: 'x' }, { agora: T8, fonte: v7 }), B = receptor({ TOKEN: 'grava', PASTA_ID: 'x' }, { agora: T8 }); let s = 7, mantidas = 0; const n = k => { s = s * 48271 % 2147483647; return s % k; };
  const tira = (p, soB) => p.arquivos.map(a => [a.nome, a.lixo, a.c.replace(/,"_continua":\{[^}]*\}/g, () => { if (soB) mantidas++; return ''; })]).concat(p.pastas.map(x => [x.nome, tira(x, soB)]));
  for (let i = 0; i < 600; i++) { const k = ['mm', 'rt', 'mt'][n(3)], id = 'i' + n(8), dia = '2026-12-1' + (3 + n(3)), ed = '2026-12-15T1' + n(3) + ':00:00Z', nome = 'item-' + k + '-' + id + '.json', corpo = { [k]: [{ id, tecId: ['9002', '7777'][n(2)], v: n(5), ...(n(3) ? {} : { _continua: MARCA }) }], origem: { id: ['9002', '7777', ''][n(3)] }, item: { completo: !!n(2) } };
    const p = n(6) ? { token: 'grava', nome, sub: SUB, conteudo: JSON.stringify(corpo), item: { k, id, dia, editadoEm: ed } } : { token: 'grava', nome, sub: SUB, item: { k, id, apagado: true } }, a = A.post(p), b = B.post(p); if ('v' in a) { assert.equal(a.v, 7); assert.equal(b.v, 9); } assert.deepEqual({ ...b, v: 7 }, { ...a, v: 7 }); }
  assert.deepEqual(semV9(tira(B.raiz, true)), tira(A.raiz)); assert.ok(mantidas > 0);
});
