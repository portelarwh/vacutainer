// Entrega 5b, juiz 5 (i), junção com a 3.2.223: as gravações da entrega passam pela conferência de vacEscreverSeIgual (comum/bases), como os
// motores na 3.2.219. Outra estação grava no instante em que esta abre o arquivo para escrever (o gancho grava antes, no primeiro createWritable
// do arquivo armado). Dados fictícios. Prova:
//  G1 Administração, passo 1 pela fila do cadastro: a conferência vê a mudança ("mudou"), nada é escrito por cima e a fila é reaplicada sobre a
//     versão da outra estação: o arquivo fica com a gravação dela e com o equipamento do passo 1;
//  G2 Linha 360°, passo 2 (pino e fecho em cadPropostas): o mesmo na base da Linha 360°;
//  G3 e G4 Administração, recriar o cadastro que sumiu (G3) ou ficou com 0 byte (G4): a outra estação recria e grava no instante em que esta abre
//     o arquivo; nada é escrito por cima e esta estação mostra o conflito.
const assert = require('assert/strict');
const abrirPasta = require('./pasta-ficticia.cjs');
const { prop, receber, baseLinha, cadastro, portal, linha, passo1, cadNaLinha } = require('./cad-passo2-ajuda.cjs');
const ok = m => console.log('ok ' + m);

/* o gancho, em cada contexto (casca e quadro): no primeiro createWritable do arquivo armado (top.__arma), a "outra estação" grava antes a
   mudança pedida; vacEscreverSeIgual, se existe, conta as vezes que viu a mudança (top.__mudou) */
const gancho = fr => fr.evaluate(() => {
  const P = FileSystemFileHandle.prototype;
  if (!P.__cwO) { const o = P.__cwO = P.createWritable;
    P.createWritable = async function (...a) { const A = top.__arma;
      if (A && this.name === A.nome) { top.__arma = null; let t = A.doc;   /* A.doc: o arquivo inteiro da outra estação (cadastro que sumiu ou está vazio) */
        if (!t) { const b = JSON.parse(await (await this.getFile()).text()); new Function('b', A.mexe)(b); t = JSON.stringify(b); }
        const w = await o.apply(this, []); await w.write(t); await w.close(); top.__armaFeito = (top.__armaFeito || 0) + 1; }
      return o.apply(this, a); }; }
  if (typeof window.vacEscreverSeIgual === 'function' && !window.__esiO) { const e = window.__esiO = window.vacEscreverSeIgual;
    window.vacEscreverSeIgual = async (...a) => { const r = await e(...a); if (r === 'mudou') top.__mudou = (top.__mudou || 0) + 1; return r; }; }
});
const arma = (p, nome, mexe) => p.evaluate(([nome, mexe]) => { top.__arma = { nome, mexe }; top.__mudou = 0; top.__armaFeito = 0; }, [nome, mexe]);
const armaDoc = (p, nome, doc) => p.evaluate(([nome, doc]) => { top.__arma = { nome, doc }; top.__mudou = 0; top.__armaFeito = 0; }, [nome, doc]);
const conta = p => p.evaluate(() => ({ feito: top.__armaFeito || 0, mudou: top.__mudou || 0, armado: !!top.__arma }));

const recria = (n, zero) => abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
  p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
  await gancho(p); const f = await portal(p); await gancho(f);
  const CF = 'vacutainer-cadastros.json', d = await cadastro(p); d.rev += 7; d.revId = 'r-outra-' + n; d.revBy = 'Outra Estação Fictícia'; const doc = JSON.stringify(d);
  await f.evaluate(() => Cad.ler());
  await p.evaluate(async ([n, zero]) => { if (!zero) return fixtureDir.removeEntry(n); const w = await (await fixtureDir.getFileHandle(n)).createWritable(); await w.close(); }, [CF, zero]);
  await armaDoc(p, CF, doc);
  const st = await f.evaluate(async () => { await Cad.ler(); if (!Cad.base) return 'sem cópia'; Cad.podeRecriar = () => true; await Cad.recriar(clone(Cad.base), 'recriação fictícia');
    for (let i = 0; i < 100 && (Cad.gravando || (Cad.fila.length && Cad.status !== 'conflito')); i++) await new Promise(r => setTimeout(r, 100)); return Cad.status; });
  const k = await conta(p);
  assert.equal(k.feito, 1, 'a outra estação gravou no meio da recriação');
  assert.equal(await p.evaluate(async n => (await (await fixtureDir.getFileHandle(n)).getFile()).text(), CF), doc, n + ': o cadastro da outra estação não pode ser trocado');
  assert.ok(k.mudou >= 1, 'a conferência viu a mudança (' + JSON.stringify(k) + ')');
  assert.equal(st, 'conflito', n + ': a recriação desta estação vira conflito');
  assert.deepEqual(erros, [], 'sem erro de JavaScript');
  ok(n + ' recriar com o cadastro ' + (zero ? 'de 0 byte' : 'ausente') + ': a outra estação grava no meio; a conferência vê e nada é escrito por cima');
});

abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
  p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
  await gancho(p);
  let f = await portal(p); await gancho(f);

  // G1) passo 1 com outra estação gravando o cadastro no meio
  const c0 = await cadastro(p), E = c0.equipamentos.filter(e => e.ativo !== false && e.tipo !== 'linha' && e.codigo !== 'LINHA'), pai = E[0].codigo;
  const A = '20261115-9099-31-gc31', PA = prop(A, '9099', { posicoes: [{ eq: 'N1', para: { x: 41, y: 43 } }], novos: [['N1', 'Esteira fictícia conferida', pai]] });
  await receber(f, PA);
  await arma(p, 'vacutainer-cadastros.json', "b.rev=(b.rev||0)+1;b.revId='r-outra-estacao';(b.auditoria=b.auditoria||[]).push({em:'2026-11-15T12:00:00.000Z',por:'Outra Estação Fictícia',acao:'edição',tipo:'parametros',codigo:null,campo:null,antes:null,depois:null,motivo:'outra-estacao-ficticia',origem:null})");
  const r1 = await passo1(p, PA); assert.equal(r1.estado, 'gravado', 'o passo 1 grava');
  const k1 = await conta(p), c1 = await cadastro(p);
  assert.equal(k1.feito, 1, 'a outra estação gravou no meio da gravação do passo 1');
  assert.ok(c1.auditoria.some(a => a && a.motivo === 'outra-estacao-ficticia'), 'a gravação da outra estação continua no arquivo');
  assert.equal(c1.equipamentos.filter(e => e.propostaCel && e.propostaCel.id === A).length, 1, 'o equipamento do passo 1 também está');
  assert.ok(k1.mudou >= 1, 'a conferência viu a mudança (' + JSON.stringify(k1) + ')');
  ok('G1 passo 1: outra estação grava o cadastro no meio; a conferência vê, nada é escrito por cima e a fila entra sobre a versão dela');

  // G2) passo 2 na Linha 360° com outra estação gravando a base no meio
  f = await linha(p); await gancho(f); await cadNaLinha(f, A, 1);
  await arma(p, 'linha360-base.json', "(b.auditoria=b.auditoria||[]).push({id:'outra-estacao-linha',em:'2026-11-15T12:00:00.000Z',por:'Outra Estação Fictícia',porId:'',k:'teste'});b.rev=(b.rev||0)+1");
  const r2 = await f.evaluate(async id => { const it = CadProp.item(id); const r = await CadProp.aplicar(it.p, it, {}); return { estado: r.estado, motivo: r.motivo || '' }; }, A);
  assert.equal(r2.estado, 'gravado', 'o passo 2 grava: ' + JSON.stringify(r2));
  const k2 = await conta(p), b2 = await baseLinha(p);
  assert.equal(k2.feito, 1, 'a outra estação gravou no meio da gravação do passo 2');
  assert.ok((b2.auditoria || []).some(a => a && a.id === 'outra-estacao-linha'), 'a gravação da outra estação continua na base');
  assert.ok((b2.cadPropostas || []).some(x => x && x.id === A), 'o fecho da proposta está na base');
  assert.ok((b2.pontos || []).some(q => String(q.id) === 'pc-' + A + '-N1'), 'o pino do N1 está na base');
  assert.ok(k2.mudou >= 1, 'a conferência viu a mudança (' + JSON.stringify(k2) + ')');
  ok('G2 passo 2: outra estação grava a base da Linha 360° no meio; a conferência vê, nada é escrito por cima e o pino e o fecho entram sobre a versão dela');
  assert.deepEqual(erros, [], 'sem erro de JavaScript');
})
/* G3 e G4) recriar o cadastro que sumiu ou ficou com 0 byte, com outra estação recriando no instante da escrita; uma pasta nova para cada */
  .then(() => recria('G3', false)).then(() => recria('G4', true)).catch(e => { console.error(e); process.exit(1); });
