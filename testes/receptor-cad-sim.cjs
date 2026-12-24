// Entrega 5b · Cadastro de campo contra o receptor real (CELULAR/receptor-drive.gs, v8), rodando em testes/receptor-sim.cjs.
// Enquanto a v8 não existia, este arquivo imitava o contrato docs/receptor-v8-cadastro.md; agora só acrescenta o que os testes precisam:
//  - {sem:['cadastro']}: o receptor v6 real (testes/amostras), que não anuncia cadastro:true nem conhece cadEnviar;
//  - cair({apos, depois}) e voltar(): a rede cai depois de 'apos' pedidos; depois:true = o pedido que cai ainda grava e só a resposta se perde;
//  - criar(caminho, conteudo) e bytes(caminho): montar e ler arquivos direto no Drive em memória; pedidos = os que chegaram.
// Dados fictícios; tudo em memória.
'use strict';
const { receptor, codigo } = require('./receptor-sim.cjs');
const bytesDe = a => (a.bytes ? Buffer.from(a.bytes.map(x => (x + 256) % 256)) : Buffer.from(String(a.c), 'utf8'));

function receptorCad(props, opc = {}) {
  const R = receptor(props, { fonte: codigo((opc.sem || []).includes('cadastro') ? 'v6' : '') }), rede = { apos: null, depois: false, caiu: false }, pedidos = [];
  const passa = () => { if (rede.caiu) throw new Error('rede caiu (simulado)'); if (rede.apos != null && rede.apos-- <= 0) { rede.caiu = true; return false; } return true; };
  function post(o) {
    const d = JSON.parse(JSON.stringify(o));
    if (passa()) { pedidos.push(d); return R.post(d); }
    if (rede.depois) { pedidos.push(d); try { R.post(d); } catch (e) { /* a resposta se perde de qualquer jeito */ } }
    throw new Error('rede caiu (simulado)');
  }
  function get() { if (rede.caiu) throw new Error('rede caiu (simulado)'); const g = R.get(); return opc.v ? { ...g, v: opc.v } : g; }
  // cria um arquivo direto no Drive em memória (só para montar casos: proposta cortada, outro conteúdo com o mesmo nome)
  function criar(caminho, conteudo) {
    const i = caminho.lastIndexOf('/'); let p = R.raiz;
    for (const n of caminho.slice(0, i).split('/').filter(Boolean)) p = p.pastas.find(x => x.nome === n) || p.createFolder(n);
    const nome = caminho.slice(i + 1);
    return Buffer.isBuffer(conteudo) ? p.createFile({ nome, bytes: [...conteudo].map(b => (b > 127 ? b - 256 : b)) }) : p.createFile(nome, String(conteudo));
  }
  return { ...R, post, get, criar, pedidos, cair({ apos = 0, depois = false } = {}) { rede.apos = apos; rede.depois = depois; rede.caiu = false; }, voltar() { rede.apos = null; rede.caiu = false; },
    bytes: caminho => { const a = R.arquivo(caminho); return a ? bytesDe(a) : null; } };
}

module.exports = { receptorCad };
