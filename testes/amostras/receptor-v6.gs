/**
 * Receptor Backup Plataforma · versão 6 (21/12/2026; histórico das versões abaixo)
 *
 * Configure PASTA_ID e TOKEN em Configurações do projeto › Propriedades do script.
 * Para a Gestão do Linha, crie também TOKEN_LEITURA (outro valor): ele só lista e lê a pasta Gestao.
 * Para aceitar só os modelos (Gestao/modelos.json) assinados pela plataforma, crie MODELOS_CHAVE com a mesma "Chave dos modelos"
 * da Administração › Parâmetros (versão 6, abaixo).
 * Use a pasta atual e um novo token privado. Atualize a implantação e arquive as antigas.
 * Transmita a nova credencial aos aparelhos pelo QR privado ou por configuração manual.
 *
 * O que muda em relação à versão 1:
 *  - continua gravando o backup em JSON na pasta raiz (mesmo nome = sobrescreve);
 *  - aceita arquivo binário (PDF) em base64 e SUBPASTAS (ex.: Técnicos/João Silva), criadas na hora;
 *  - o GET responde { ok, v: 2, pdf: true, sub: true }: é assim que o app sabe que pode mandar PDF e ordens por técnico.
 *    Com o receptor antigo o app só manda o backup (nunca joga base64 em arquivo .pdf).
 *
 * Versão 3 (Gestão):
 *  - acao "listar" devolve { arquivos: [{ nome, em }] } da pasta (raiz ou sub); acao "ler" devolve { conteudo } de um arquivo;
 *  - TOKEN lista e lê qualquer pasta; TOKEN_LEITURA só lista e lê a pasta Gestao e não grava;
 *  - listar e ler não criam pasta; o nome lido não pode ter barra nem "..".
 *
 * Versão 4 (Linha 2.28.0, 15/12/2026 · resumo da equipe):
 *  - POST com item: { k: 'mm'|'rt'|'mt', id, dia: 'AAAA-MM-DD', editadoEm } grava o arquivo do item (item-<k>-<id>.json, na pasta
 *    da pessoa) e, na mesma trava, atualiza Gestao/equipe/<dia>.json (listas mt, mm, rt; o item entra pelo id, com _em = editadoEm e
 *    _andamento quando o conteúdo diz item.completo === false) e Gestao/equipe/indice.json (rev e hora de cada dia; id → dia);
 *  - editadoEm mais antigo que o guardado não troca nada (responde antigo: true); se o dia mudou, o item sai do dia antigo;
 *  - item: { k, id, apagado: true } tira o item do resumo e põe o arquivo no lixo;
 *  - o índice esquece dias e itens com mais de EQ_DIAS dias (os arquivos ficam);
 *  - TOKEN_LEITURA lê também Gestao/equipe; POST sem item grava como na versão 3.
 *
 * Versão 5 (Linha 2.31.0, 17/12/2026 · PDF do atendimento na ficha da Equipe):
 *  - acao "ler" com b64: true devolve { b64 } (bytes do arquivo em base64) em vez de { conteudo } texto; serve para PDF;
 *  - TOKEN_LEITURA lista e lê também os PDFs de Técnicos/<pessoa> (só arquivo .pdf, só dentro de uma pasta de pessoa);
 *    não lista a pasta Técnicos, não lê JSON de item nem outras pastas (Operação, raiz) e continua sem gravar;
 *  - o GET anuncia pdfLer: true.
 *
 * Versão 6 (21/12/2026 · REP-09, modelos assinados pela plataforma):
 *  - propriedade opcional MODELOS_CHAVE (a mesma "Chave dos modelos" da Administração › Parâmetros da plataforma; nunca vai ao celular);
 *  - com MODELOS_CHAVE, gravar Gestao/modelos.json exige o campo "assinatura" dentro do conteúdo: HMAC-SHA256 (hex) com a chave sobre o
 *    JSON canônico do conteúdo sem esse campo (chaves em ordem, sem espaços; função canon abaixo, igual à da plataforma);
 *    sem assinatura, assinatura que não confere, PDF, apagar ou rev mais antiga que a publicada são recusados com erro claro;
 *  - sem MODELOS_CHAVE, grava como a versão 5; os outros arquivos (backup, itens, PDFs, índice, propostas) não mudam;
 *  - o GET anuncia mdAssinado: true e mdChave (se a chave está configurada; o valor nunca sai).
 *  Para atualizar: cole este código no projeto e em Implantar › Gerenciar implantações edite a implantação ATUAL (Nova versão):
 *  o link continua o mesmo.
 */

const VERSAO = 6;
const PASTA_LEITURA = 'Gestao', PASTA_EQUIPE = 'Gestao/equipe', PASTA_PDF = 'Técnicos';
const EQ_DIAS = 60;                     // o índice da equipe guarda os últimos 60 dias
const MAX_BYTES = 25 * 1024 * 1024;     // limite de um arquivo (PDF com fotos pesa 1 a 4 MB)
const MAX_NIVEIS = 3;                   // Técnicos/Nome/… (profundidade máxima da subpasta)

function doGet() {
  const chave = PropertiesService.getScriptProperties().getProperty('MODELOS_CHAVE');
  return saida({ ok: true, msg: 'Receptor ativo', v: VERSAO, pdf: true, sub: true, ler: true, equipe: true, pdfLer: true, mdAssinado: true, mdChave: !!(chave && chave.trim()) });
}

function doPost(e) {
  const trava = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const TOKEN = props.getProperty('TOKEN'), LEITURA = props.getProperty('TOKEN_LEITURA'), PASTA_ID = props.getProperty('PASTA_ID');
    if (!PASTA_ID || !PASTA_ID.trim()) return saida({ ok: false, erro: 'config' });   // falta PASTA_ID: erro de configuração do receptor, não de token (CEL-15)
    const grava = !!(TOKEN && TOKEN.trim() && d.token === TOKEN);
    const le = grava || !!(LEITURA && LEITURA.trim() && d.token === LEITURA);
    if (d.acao === 'listar' || d.acao === 'ler') {
      const lida = partes(d.sub).join('/');
      const pdfOk = lida.indexOf(PASTA_PDF + '/') === 0 && (d.acao === 'listar' || /\.pdf$/i.test(String(d.nome || '')));
      if (!le || (!grava && lida !== PASTA_LEITURA && lida !== PASTA_EQUIPE && !pdfOk)) return saida({ ok: false, erro: 'token' });
      return saida(ler(DriveApp.getFolderById(PASTA_ID), d));
    }
    if (!grava) return saida({ ok: false, erro: 'token' });
    const nome = limpa(d.nome, 120, true);
    const recusaMd = modelosRecusa(props.getProperty('MODELOS_CHAVE'), nome, d);
    if (recusaMd) return saida({ ok: false, erro: recusaMd, v: VERSAO });
    const it = d.item == null ? null : itemOk(d.item);
    if (it === false) return saida({ ok: false, erro: 'item' });
    if (it && it.apagado) {
      if (!nome) return saida({ ok: false, erro: 'vazio' });
      trava.waitLock(20000);
      const raizA = DriveApp.getFolderById(PASTA_ID), pa = subpasta(raizA, d.sub), fa = pa.getFilesByName(nome);
      while (fa.hasNext()) fa.next().setTrashed(true);
      equipeApagar(raizA, it);
      return saida({ ok: true, nome: nome, v: VERSAO });
    }
    if (!nome || !d.conteudo) return saida({ ok: false, erro: 'vazio' });
    let pac = null;
    if (it) {
      try { pac = JSON.parse(d.conteudo); } catch (x) { pac = null; }
      if (!pac || !Array.isArray(pac[it.k]) || !pac[it.k][0] || typeof pac[it.k][0] !== 'object') return saida({ ok: false, erro: 'item' });
    }

    // duas gravações iguais ao mesmo tempo não podem criar o arquivo (ou a pasta) duas vezes
    trava.waitLock(20000);
    const raiz = DriveApp.getFolderById(PASTA_ID);
    const eq = it ? equipe(raiz, it, pac[it.k][0], !(pac.item && pac.item.completo === false)) : null;
    if (eq && eq.antigo) return saida({ ok: true, nome: nome, antigo: true, v: VERSAO });
    const pasta = subpasta(raiz, d.sub);

    if (d.b64 === true) {                                   // arquivo binário (PDF): base64 → bytes
      if (String(d.conteudo).length > MAX_BYTES * 1.4) return saida({ ok: false, erro: 'grande' });
      const tipo = String(d.tipo || 'application/pdf');
      const blob = Utilities.newBlob(Utilities.base64Decode(d.conteudo), tipo, nome);
      const it = pasta.getFilesByName(nome);
      const anteriores = [];
      while (it.hasNext()) anteriores.push(it.next());
      const novo = pasta.createFile(blob);
      if (!novo || novo.getSize() !== blob.getBytes().length) throw new Error('PDF sem confirmação de tamanho');
      anteriores.forEach(function (f) { f.setTrashed(true); });
    } else {                                                // texto (JSON do backup e das ordens)
      const it = pasta.getFilesByName(nome);
      if (it.hasNext()) it.next().setContent(d.conteudo);
      else pasta.createFile(nome, d.conteudo, String(d.tipo || 'application/json'));
    }
    if (eq) eq.salvar();
    return saida({ ok: true, nome: nome, v: VERSAO });
  } catch (err) {
    return saida({ ok: false, erro: String(err) });
  } finally {
    try { trava.releaseLock(); } catch (x) { /* sem trava */ }
  }
}

// v6 · Gestao/modelos.json só com a assinatura da plataforma quando MODELOS_CHAVE está configurada; devolve o motivo da recusa ou ''
function modelosRecusa(chave, nome, d) {
  if (!chave || !chave.trim()) return '';
  if (partes(d.sub).join('/').toLowerCase() !== PASTA_LEITURA.toLowerCase() || String(nome).toLowerCase() !== 'modelos.json') return '';
  if (d.b64 === true || (d.item && d.item.apagado === true) || typeof d.conteudo !== 'string') return 'modelos.json só como texto assinado pela plataforma';
  if (chave.trim().length < 16) return 'MODELOS_CHAVE curta: use pelo menos 16 caracteres';
  let pac = null;
  try { pac = JSON.parse(d.conteudo); } catch (x) { pac = null; }
  if (!pac || typeof pac !== 'object' || Array.isArray(pac)) return 'modelos.json inválido';
  if (!String(pac.assinatura || '').trim()) return 'modelos.json sem assinatura da plataforma';
  if (!assinaturaOk(pac, chave)) return 'assinatura dos modelos não confere';
  // só o publicado que também confere com a chave serve de comparação: um modelos.json antigo, sem assinatura ou forjado, não trava a plataforma
  const atual = lerJson(subpasta(DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('PASTA_ID')), PASTA_LEITURA), 'modelos.json');
  if (atual && assinaturaOk(atual, chave) && Number.isInteger(atual.rev) && Number.isInteger(pac.rev) &&
      (pac.rev < atual.rev || (pac.rev === atual.rev && Date.parse(pac.geradoEm || '') < Date.parse(atual.geradoEm || '')))) return 'modelos.json mais antigo que o publicado';
  return '';
}

// confere a assinatura sobre o pacote sem o campo assinatura; o texto é montado direto das chaves do objeto lido (copiar para outro objeto
// faria uma chave "__proto__" sumir do texto assinado)
function assinaturaOk(pac, chave) {
  if (!pac || typeof pac !== 'object' || Array.isArray(pac)) return false;
  const sig = String(pac.assinatura || '').trim().toLowerCase();
  if (!sig) return false;
  const texto = '{' + Object.keys(pac).filter(function (k) { return k !== 'assinatura' && pac[k] !== undefined; }).sort()
    .map(function (k) { return JSON.stringify(k) + ':' + canon(pac[k]); }).join(',') + '}';
  return igualSeguro(hmacHex(texto, chave.trim()), sig);
}

// JSON canônico: chaves dos objetos em ordem, sem espaços (o mesmo texto que a plataforma assina)
function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(function (x) { return x === undefined ? 'null' : canon(x); }).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).filter(function (k) { return v[k] !== undefined; }).sort()
    .map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}

function hmacHex(texto, chave) {
  return Utilities.computeHmacSha256Signature(texto, chave, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
}

function igualSeguro(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

// nome de arquivo ou de pasta: letras (com acento), números, espaço, ponto, hífen e sublinhado
function limpa(s, max, arquivo) {
  const t = String(s == null ? '' : s).normalize('NFC').replace(arquivo ? /[^\p{L}\p{N}_.\- ]/gu : /[^\p{L}\p{N}_\- ]/gu, '_').trim();
  return t.slice(0, max);
}

// d.sub: "Técnicos/João Silva" ou ["Técnicos", "João Silva"]; vazio = pasta raiz
function partes(sub) {
  return (Array.isArray(sub) ? sub : String(sub || '').split('/'))
    .map(function (p) { return limpa(p, 60, false); })
    .filter(function (p) { return p && p !== '.' && p !== '..'; })
    .slice(0, MAX_NIVEIS);
}

// listar e ler (v3): sem criar pasta; pasta que não existe = vazia
function ler(raiz, d) {
  let pasta = raiz;
  for (const nome of partes(d.sub)) {
    const it = pasta.getFoldersByName(nome);
    if (!it.hasNext()) return d.acao === 'listar' ? { ok: true, arquivos: [], v: VERSAO } : { ok: false, erro: 'ausente' };
    pasta = it.next();
  }
  if (d.acao === 'listar') {
    const it = pasta.getFiles(), arquivos = [];
    while (it.hasNext()) { const f = it.next(); arquivos.push({ nome: f.getName(), em: f.getLastUpdated().toISOString() }); }
    return { ok: true, arquivos: arquivos, v: VERSAO };
  }
  const bruto = String(d.nome || '');
  if (!bruto || /[\/]/.test(bruto) || bruto.indexOf('..') >= 0 || limpa(bruto, 120, true) !== bruto) return { ok: false, erro: 'nome' };
  const it = pasta.getFilesByName(bruto);
  if (!it.hasNext()) return { ok: false, erro: 'ausente' };
  const blob = it.next().getBlob();
  if (d.b64 === true) {                                   // v5: arquivo binário (PDF) em base64
    const bytes = blob.getBytes();
    if (bytes.length > MAX_BYTES) return { ok: false, erro: 'grande' };
    return { ok: true, nome: bruto, b64: Utilities.base64Encode(bytes), v: VERSAO };
  }
  return { ok: true, nome: bruto, conteudo: blob.getDataAsString(), v: VERSAO };
}

// v4 · item do POST: { k, id, dia, editadoEm } ou { k, id, apagado: true }; false = inválido
function itemOk(i) {
  if (!i || typeof i !== 'object' || ['mm', 'rt', 'mt'].indexOf(i.k) < 0) return false;
  const id = String(i.id == null ? '' : i.id).trim();
  if (!id) return false;
  if (i.apagado === true) return { k: i.k, id: id, apagado: true };
  const dia = String(i.dia || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  return { k: i.k, id: id, dia: dia, editadoEm: String(i.editadoEm || '') };
}

function lerJson(pasta, nome) {
  const it = pasta.getFilesByName(nome);
  if (!it.hasNext()) return null;
  try { return JSON.parse(it.next().getBlob().getDataAsString()); } catch (x) { return null; }
}

function gravaJson(pasta, nome, o) {
  const it = pasta.getFilesByName(nome), s = JSON.stringify(o);
  if (it.hasNext()) it.next().setContent(s); else pasta.createFile(nome, s, 'application/json');
}

function eqIndice(pasta) {
  const I = lerJson(pasta, 'indice.json');
  if (I && I.a === 'linha-equipe-indice' && I.dias && typeof I.dias === 'object' && I.itens && typeof I.itens === 'object') return I;
  return { a: 'linha-equipe-indice', v: 1, em: '', dias: {}, itens: {} };
}

function eqDia(pasta, dia) {
  const D = lerJson(pasta, dia + '.json');
  if (!D || D.a !== 'linha-equipe-dia' || D.dia !== dia) return { a: 'linha-equipe-dia', v: 1, dia: dia, em: '', rev: 0, mt: [], mm: [], rt: [] };
  ['mt', 'mm', 'rt'].forEach(function (k) { if (!Array.isArray(D[k])) D[k] = []; });
  D.rev = +D.rev || 0;
  return D;
}

function eqTroca(pasta, I, D, agora) {
  D.rev++; D.em = agora;
  gravaJson(pasta, D.dia + '.json', D);
  I.dias[D.dia] = { rev: D.rev, em: agora };
}

function eqGravaIndice(pasta, I, agora) {
  const lim = new Date(Date.now() - EQ_DIAS * 864e5).toISOString().slice(0, 10);
  Object.keys(I.dias).forEach(function (d) { if (d < lim) delete I.dias[d]; });
  Object.keys(I.itens).forEach(function (c) { if (String(I.itens[c]) < lim) delete I.itens[c]; });
  I.em = agora;
  gravaJson(pasta, 'indice.json', I);
}

// item novo ou editado: antigo = editadoEm anterior ao guardado (nada muda); salvar() grava o dia (e tira do dia antigo) e o índice
function equipe(raiz, it, x, completo) {
  const pasta = subpasta(raiz, PASTA_EQUIPE), I = eqIndice(pasta), ch = it.k + ':' + it.id, diaAnt = I.itens[ch];
  const D0 = diaAnt ? eqDia(pasta, diaAnt) : null, achou = D0 ? D0[it.k].filter(function (y) { return y && String(y.id) === it.id; })[0] : null;
  if (achou && it.editadoEm < String(achou._em || '')) return { antigo: true };
  return { antigo: false, salvar: function () {
    const agora = new Date().toISOString(), novo = JSON.parse(JSON.stringify(x));
    novo.id = x.id == null ? it.id : x.id; novo._em = it.editadoEm; delete novo._andamento;
    if (!completo) novo._andamento = true;
    if (D0 && diaAnt !== it.dia) {
      D0[it.k] = D0[it.k].filter(function (y) { return !(y && String(y.id) === it.id); });
      eqTroca(pasta, I, D0, agora);
    }
    const D = D0 && diaAnt === it.dia ? D0 : eqDia(pasta, it.dia), i = D[it.k].map(function (y) { return y && String(y.id); }).indexOf(it.id);
    if (i >= 0) D[it.k][i] = novo; else D[it.k].push(novo);
    eqTroca(pasta, I, D, agora);
    I.itens[ch] = it.dia;
    eqGravaIndice(pasta, I, agora);
  } };
}

function equipeApagar(raiz, it) {
  const pasta = subpasta(raiz, PASTA_EQUIPE), I = eqIndice(pasta), ch = it.k + ':' + it.id, dia = I.itens[ch];
  if (!dia) return;
  const agora = new Date().toISOString(), D = eqDia(pasta, dia);
  D[it.k] = D[it.k].filter(function (y) { return !(y && String(y.id) === it.id); });
  eqTroca(pasta, I, D, agora);
  delete I.itens[ch];
  eqGravaIndice(pasta, I, agora);
}

function subpasta(raiz, sub) {
  let pasta = raiz;
  partes(sub).forEach(function (nome) {
    const it = pasta.getFoldersByName(nome);
    pasta = it.hasNext() ? it.next() : pasta.createFolder(nome);
  });
  return pasta;
}

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}
