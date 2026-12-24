// substituto de teste do contrato docs/receptor-v8-cadastro.md; sai quando a v8 real estiver na main
// Entrega 5b · Task 7 (24/12/2026). O receptor v8 real (CELULAR/receptor-drive.gs, do chat do celular) ainda não existe. Este arquivo cumpre só a parte do
// Cadastro do contrato (seções 3, 5 e 6) por cima de testes/receptor-sim.cjs, que roda o .gs v6 real: usa o mesmo Drive em memória e a mesma trava.
//  - GET: o do .gs com cadastro:true e v:8; com {sem:['cadastro']}, o GET do .gs como está (simula v6/v7: o celular decide por cadastro:true, não por v);
//  - POST acao 'cadEnviar' {token, acao, id, nome, conteudo, b64?, tipo, sha256?}: expressões fechadas, JPEG (FF D8 FF), 8 MB, sha256, só cria, ja:true na
//    repetição igual, pasta fechada por proposta.json, proposta cortada e foto cortada (prefixo exato na pasta aberta; renomeadas, nunca apagadas), faltam fotos,
//    nomes comparados e gravados em NFC; respostas {ok, nome, ja?, v:8} ou {ok:false, erro, v:8} (também token e config);
//  - POST acao 'listar': o do .gs, com bytes em cada arquivo (decisão 8);
//  - rota genérica (sem acao) com sub em Cadastro/: 'cadastro: use cadEnviar' (decisão 1);
//  - cair({apos, depois}) e voltar(): a rede cai depois de 'apos' pedidos; depois:true = o pedido que cai ainda grava e só a resposta se perde.
// Dados fictícios; tudo em memória.
'use strict';
const crypto = require('crypto');
const { receptor } = require('./receptor-sim.cjs');
// as expressões da seção 3 do contrato, iguais no celular e no receptor
const ID_RX = /^[0-9]{8}-[A-Za-z0-9]{1,20}-[0-9]{1,4}-[a-z0-9]{4}$/;
const NOME_RX = /^[\p{L}\p{N}](?!.*\.\.)[\p{L}\p{N}_.\-]{0,99}_[0-9]{8}_[0-9]{2}\.jpe?g$/u;   // aplicada depois de normalize('NFC') (rodada 1)
const MAX_FOTO = 8 * 1024 * 1024, MAX_PROPOSTA = 1024 * 1024, V = 8;
const E = { pasta: 'cadastro: pasta inválida', nome: 'cadastro: nome inválido', prop: 'cadastro: proposta inválida', tipo: 'cadastro: tipo de arquivo não aceito',
  grande: 'cadastro: arquivo grande (máx. 8 MB)', outro: 'cadastro: arquivo já existe com outro conteúdo', fechada: 'cadastro: pasta fechada',
  confere: 'cadastro: foto não confere', faltam: 'cadastro: faltam fotos', use: 'cadastro: use cadEnviar' };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const bytesDe = a => (a.bytes ? Buffer.from(a.bytes.map(x => (x + 256) % 256)) : Buffer.from(String(a.c), 'utf8'));
const propostaOk = (txt, id) => { let o = null; try { o = JSON.parse(txt); } catch (e) { return false; } return !!o && typeof o === 'object' && o.a === 'linha-cadastro-proposta' && o.v === 1 && o.id === id; };
const carimbo = d => d.toISOString().replace(/\D/g, '').slice(0, 14);

function receptorCad(props, opc = {}) {
  const R = receptor(props), sem = new Set(opc.sem || []), cad = !sem.has('cadastro'), rede = { apos: null, depois: false, caiu: false }, pedidos = [];
  const raizCad = () => { let p = R.raiz.pastas.find(x => x.nome === 'Cadastro'); if (!p) p = R.raiz.createFolder('Cadastro'); return p; };
  const nfc = n => String(n).normalize('NFC'), vivo = (pasta, nome) => pasta.arquivos.find(a => nfc(a.nome) === nfc(nome) && !a.lixo) || null;
  const partes = sub => (Array.isArray(sub) ? sub : String(sub || '').split('/')).map(s => String(s).trim()).filter(Boolean);
  function cadEnviar(d) {
    const TOKEN = props.TOKEN, PASTA_ID = props.PASTA_ID;
    if (!PASTA_ID || !String(PASTA_ID).trim()) return { ok: false, erro: 'config', v: V };
    if (!(TOKEN && String(TOKEN).trim() && d.token === TOKEN)) return { ok: false, erro: 'token', v: V };
    // fora da trava: expressões, base64, JPEG, tamanho e digest
    const id = String(d.id ?? ''), nome = String(d.nome ?? '').normalize('NFC');
    if (!ID_RX.test(id)) return { ok: false, erro: E.pasta, v: V };
    const ehProp = nome === 'proposta.json';
    if (!ehProp && !NOME_RX.test(nome)) return { ok: false, erro: E.nome, v: V };
    if (d.conteudo == null || d.conteudo === '') return { ok: false, erro: 'vazio', v: V };
    let bytes = null, texto = null;
    if (ehProp) {
      if (d.b64 === true || d.tipo !== 'application/json') return { ok: false, erro: E.prop, v: V };
      texto = String(d.conteudo);
      if (Buffer.byteLength(texto, 'utf8') > MAX_PROPOSTA || !propostaOk(texto, id)) return { ok: false, erro: E.prop, v: V };
    } else {
      if (d.b64 !== true || d.tipo !== 'image/jpeg') return { ok: false, erro: E.tipo, v: V };
      if (String(d.conteudo).length > MAX_FOTO * 1.4) return { ok: false, erro: E.grande, v: V };
      bytes = Buffer.from(String(d.conteudo), 'base64');
      if (bytes.length < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return { ok: false, erro: E.tipo, v: V };
      if (bytes.length > MAX_FOTO) return { ok: false, erro: E.grande, v: V };
      if (typeof d.sha256 !== 'string' || sha(bytes) !== d.sha256) return { ok: false, erro: E.confere, v: V };
    }
    // dentro da trava (em Node, um pedido por vez): pasta, existência, estado da pasta e gravação
    const raiz = raizCad(); let pasta = raiz.pastas.find(x => x.nome === id); if (!pasta) pasta = raiz.createFolder(id);
    const pj = vivo(pasta, 'proposta.json'), fechada = !!pj && propostaOk(bytesDe(pj).toString('utf8'), id), cortada = !!pj && !fechada;
    const ja = vivo(pasta, nome);
    let fotoCortada = false;
    if (ja && !(ehProp && cortada)) {
      const velho = bytesDe(ja), igual = ehProp ? velho.toString('utf8') === texto : sha(velho) === sha(bytes);
      if (igual) return { ok: true, nome, ja: true, v: V };
      // foto cortada: na pasta aberta, a velha é um prefixo exato da nova (gravação que parou no meio)
      fotoCortada = !ehProp && !fechada && velho.length < bytes.length && bytes.subarray(0, velho.length).equals(velho);
      if (!fotoCortada) return { ok: false, erro: E.outro, v: V };
    }
    if (fechada) return { ok: false, erro: E.fechada, v: V };
    if (ehProp) {
      const P = JSON.parse(texto), F = P.mudancas && Array.isArray(P.mudancas.fotos) ? P.mudancas.fotos : [];
      for (const f of F) { const a = f && typeof f.nome === 'string' ? vivo(pasta, f.nome) : null; if (!a || bytesDe(a).length !== f.bytes) return { ok: false, erro: E.faltam, v: V }; }
      if (cortada) pj.nome = 'proposta.cortado-' + carimbo(new Date()) + '.json';   // uma das duas trocas de nome permitidas (a outra é a foto cortada); o conteúdo fica
      pasta.createFile(nome, texto, 'application/json');
    } else {
      if (fotoCortada) ja.nome = nome + '.cortada-' + carimbo(new Date());   // a velha fica, com outro nome; só então a nova é gravada
      const novo = pasta.createFile({ nome, bytes: [...bytes].map(b => (b > 127 ? b - 256 : b)) });
      if (!novo || novo.getSize() !== bytes.length) throw new Error('foto sem confirmação de tamanho');
    }
    return { ok: true, nome, v: V };
  }
  function listar(d) {
    const r = R.post(d); if (!r || r.ok !== true || !Array.isArray(r.arquivos)) return r;
    const pasta = R.pasta(partes(d.sub).join('/')) || (partes(d.sub).length ? null : R.raiz);
    return { ...r, arquivos: r.arquivos.map(a => { const f = pasta && vivo(pasta, a.nome); return { ...a, bytes: f ? bytesDe(f).length : 0 }; }), ...(cad ? { v: V } : {}) };
  }
  function trata(d) {
    if (!cad) return R.post(d);
    if (d.acao === 'cadEnviar') return cadEnviar(d);
    if (d.acao === 'listar') return listar(d);
    if (d.acao === 'ler') return R.post(d);
    if (partes(d.sub)[0] === 'Cadastro') return { ok: false, erro: E.use, v: V };
    const r = R.post(d); return r && typeof r === 'object' && 'v' in r ? { ...r, v: V } : r;
  }
  const passa = () => { if (rede.caiu) throw new Error('rede caiu (simulado)'); if (rede.apos != null && rede.apos-- <= 0) { rede.caiu = true; return false; } return true; };
  function post(o) {
    const d = JSON.parse(JSON.stringify(o));
    if (passa()) { pedidos.push(d); try { return trata(d); } catch (err) { return { ok: false, erro: String(err), v: V }; } }
    if (rede.depois) { pedidos.push(d); try { trata(d); } catch (e) { /* a resposta se perde de qualquer jeito */ } }
    throw new Error('rede caiu (simulado)');
  }
  function get() { if (rede.caiu) throw new Error('rede caiu (simulado)'); const g = R.get(); return cad ? { ...g, v: opc.v || V, cadastro: true } : g; }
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

module.exports = { receptorCad, ID_RX, NOME_RX, MAX_FOTO };
