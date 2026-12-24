/**
 * Receptor Backup Plataforma · versão 7 (23/12/2026; histórico das versões abaixo)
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
 *
 * Versão 7 (23/12/2026 · checklist por turno):
 *  - ações chkEnviar, chkLista, chkLer, chkResponder, chkGrupo, chkResolver, chkConferir, chkConcluir, chkEditar, chkFoto, chkModelos e
 *    chkCadastro, só com o TOKEN: { token, acao, aparelho, porId, enviadoEm, chk: { … } } → { ok, agora, v: 7, … };
 *  - tudo fica em Checklist/ (o TOKEN_LEITURA não lê): turno/<id>.json, turno/indice.json, turno/<id>/ (fotos), cadastro.json e
 *    modelos-turno.json; gravar ou apagar esses arquivos pelo POST comum é recusado com erro "reservado";
 *  - as outras ações respondem como na versão 6; o GET anuncia chk: true.
 *  - o que está na lixeira do Drive (arquivo ou pasta) não é lido, listado nem gravado, em nenhuma ação; se a própria
 *    pasta do PASTA_ID estiver na lixeira, toda ação que lê ou grava no Drive responde "config".
 *  Para atualizar: cole este código no projeto e em Implantar › Gerenciar implantações edite a implantação ATUAL (Nova versão):
 *  o link continua o mesmo.
 */

const VERSAO = 7;
const PASTA_LEITURA = 'Gestao', PASTA_EQUIPE = 'Gestao/equipe', PASTA_PDF = 'Técnicos';
const EQ_DIAS = 60;                     // o índice da equipe guarda os últimos 60 dias
const MAX_BYTES = 25 * 1024 * 1024;     // limite de um arquivo (PDF com fotos pesa 1 a 4 MB)
const MAX_NIVEIS = 3;                   // Técnicos/Nome/… (profundidade máxima da subpasta)

function doGet() {
  const chave = PropertiesService.getScriptProperties().getProperty('MODELOS_CHAVE');
  return saida({ ok: true, msg: 'Receptor ativo', v: VERSAO, pdf: true, sub: true, ler: true, equipe: true, pdfLer: true, mdAssinado: true, mdChave: !!(chave && chave.trim()), chk: true });
}

function doPost(e) {
  const trava = LockService.getScriptLock();
  let ehChk = false;
  try {
    const d = JSON.parse(e.postData.contents);
    ehChk = /^\s*chk/i.test(String(d.acao || ''));
    const props = PropertiesService.getScriptProperties().getProperties();   // uma leitura só por pedido (cota diária)
    const TOKEN = props.TOKEN, LEITURA = props.TOKEN_LEITURA, PASTA_ID = props.PASTA_ID;
    if (!PASTA_ID || !PASTA_ID.trim()) return saida({ ok: false, erro: 'config' });   // falta PASTA_ID: erro de configuração do receptor, não de token (CEL-15)
    const grava = !!(TOKEN && TOKEN.trim() && d.token === TOKEN);
    const le = grava || !!(LEITURA && LEITURA.trim() && d.token === LEITURA);
    if (d.acao === 'listar' || d.acao === 'ler') {
      const lida = partes(d.sub).join('/');
      const pdfOk = lida.indexOf(PASTA_PDF + '/') === 0 && (d.acao === 'listar' || /\.pdf$/i.test(String(d.nome || '')));
      if (!le || (!grava && lida !== PASTA_LEITURA && lida !== PASTA_EQUIPE && !pdfOk)) return saida({ ok: false, erro: 'token' });
      return saida(ler(raizDrive(PASTA_ID), d));
    }
    if (ehChk) return saida(chk(d, PASTA_ID, trava, grava, le));   // v7 · nome desconhecido também para aqui, sem gravar
    if (!grava) return saida({ ok: false, erro: 'token' });
    const nome = limpa(d.nome, 120, true);
    if (chkReservado(nome, d)) return saida({ ok: false, erro: 'reservado', v: VERSAO });
    const recusaMd = modelosRecusa(props.MODELOS_CHAVE, nome, d, PASTA_ID);
    if (recusaMd) return saida({ ok: false, erro: recusaMd, v: VERSAO });
    const it = d.item == null ? null : itemOk(d.item);
    if (it === false) return saida({ ok: false, erro: 'item' });
    if (it && it.apagado) {
      if (!nome) return saida({ ok: false, erro: 'vazio' });
      trava.waitLock(20000);
      const raizA = raizDrive(PASTA_ID), pa = subpasta(raizA, d.sub), fa = vivos(pa.getFilesByName(nome));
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
    const raiz = raizDrive(PASTA_ID);
    const eq = it ? equipe(raiz, it, pac[it.k][0], !(pac.item && pac.item.completo === false)) : null;
    if (eq && eq.antigo) return saida({ ok: true, nome: nome, antigo: true, v: VERSAO });
    const pasta = subpasta(raiz, d.sub);

    if (d.b64 === true) {                                   // arquivo binário (PDF): base64 → bytes
      if (String(d.conteudo).length > MAX_BYTES * 1.4) return saida({ ok: false, erro: 'grande' });
      const tipo = String(d.tipo || 'application/pdf');
      const blob = Utilities.newBlob(Utilities.base64Decode(d.conteudo), tipo, nome);
      const it = vivos(pasta.getFilesByName(nome));
      const anteriores = [];
      while (it.hasNext()) anteriores.push(it.next());
      const novo = pasta.createFile(blob);
      if (!novo || novo.getSize() !== blob.getBytes().length) throw new Error('PDF sem confirmação de tamanho');
      anteriores.forEach(function (f) { f.setTrashed(true); });
    } else {                                                // texto (JSON do backup e das ordens)
      const it = vivos(pasta.getFilesByName(nome));
      if (it.hasNext()) it.next().setContent(d.conteudo);
      else pasta.createFile(nome, d.conteudo, String(d.tipo || 'application/json'));
    }
    if (eq) eq.salvar();
    return saida({ ok: true, nome: nome, v: VERSAO });
  } catch (err) {                          // nas ações chk* vai a versão: sem ela o celular entende que o receptor é antigo
    if (err && err.config) return saida({ ok: false, erro: 'config' });
    return saida(Object.assign({ ok: false, erro: String(err) }, ehChk ? { v: VERSAO } : {}));
  } finally {
    try { trava.releaseLock(); } catch (x) { /* sem trava */ }
  }
}

/* Toda busca do Drive passa por aqui: o Google não garante que ela pule a lixeira, e o que está lá não vale para ler, listar nem gravar.
   A busca desce sempre da pasta do receptor, então pular a pasta apagada basta para o que está dentro dela. Se isTrashed() falhar, o erro
   sobe e o pedido falha: nunca vira "não existe". */
function vivos(busca, serve) {            // serve (opcional): só pergunta da lixeira para o que interessa (cada pergunta é uma chamada ao Drive)
  let x = null;
  const tem = function () { while (!x && busca.hasNext()) { const y = busca.next(); if ((!serve || serve(y)) && !y.isTrashed()) x = y; } return !!x; };
  return { hasNext: tem, next: function () { tem(); const y = x; x = null; return y; } };
}

// a pasta do receptor na lixeira responde "config": gravar nela daria ok e o Google apagaria tudo em 30 dias; assim o celular guarda e manda depois
function raizDrive(id) {
  const p = DriveApp.getFolderById(id);
  if (p.isTrashed()) throw Object.assign(new Error('A pasta do PASTA_ID está na lixeira'), { config: true });
  return p;
}

// v6 · Gestao/modelos.json só com a assinatura da plataforma quando MODELOS_CHAVE está configurada; devolve o motivo da recusa ou ''
function modelosRecusa(chave, nome, d, pastaId) {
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
  const atual = lerJson(subpasta(raizDrive(pastaId), PASTA_LEITURA), 'modelos.json');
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
    const it = vivos(pasta.getFoldersByName(nome));
    if (!it.hasNext()) return d.acao === 'listar' ? { ok: true, arquivos: [], v: VERSAO } : { ok: false, erro: 'ausente' };
    pasta = it.next();
  }
  if (d.acao === 'listar') {
    const it = vivos(pasta.getFiles()), arquivos = [];
    while (it.hasNext()) { const f = it.next(); arquivos.push({ nome: f.getName(), em: f.getLastUpdated().toISOString() }); }
    return { ok: true, arquivos: arquivos, v: VERSAO };
  }
  const bruto = String(d.nome || '');
  if (!bruto || /[\/]/.test(bruto) || bruto.indexOf('..') >= 0 || limpa(bruto, 120, true) !== bruto) return { ok: false, erro: 'nome' };
  const it = vivos(pasta.getFilesByName(bruto));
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
  const it = vivos(pasta.getFilesByName(nome));
  if (!it.hasNext()) return null;
  try { return JSON.parse(it.next().getBlob().getDataAsString()); } catch (x) { return null; }
}

function gravaJson(pasta, nome, o) {
  const it = vivos(pasta.getFilesByName(nome)), s = JSON.stringify(o);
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
    const it = vivos(pasta.getFoldersByName(nome));
    pasta = it.hasNext() ? it.next() : pasta.createFolder(nome);
  });
  return pasta;
}

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

/* ---- v7 · checklist por turno ----
 * Checklist/turno/<id>.json (documento), Checklist/turno/indice.json, Checklist/turno/<id>/<foto>, Checklist/cadastro.json e Checklist/modelos-turno.json.
 * O documento só muda por eventos com id único, aplicados pelas regras abaixo, sempre com a trava. JSON ilegível nunca é recriado, salvo o índice e o cadastro, que são derivados. */
const CHK_PASTA = 'Checklist', CHK_TURNO = 'turno', CHK_INDICE = 'indice.json', CHK_CADASTRO = 'cadastro.json', CHK_MODELOS = 'modelos-turno.json';
const CHK_DIAS = 60;                    // dias guardados no índice (os arquivos ficam)
const CHK_EVENTOS = 50;                 // respostas por pedido
const CHK_MAX_DOC = 1024 * 1024;        // checklist enviado
const CHK_MAX_FOTO = 1.5 * 1024 * 1024; // foto, em bytes
const CHK_CACHE_S = 300;                // a revisão fica 5 min no cache; sem ela, o documento é lido
const CHK_COD = /^[A-Za-z0-9][\w.-]{0,59}$/;
const CHK_EVENTO = { chkGrupo: 'grupo', chkResolver: 'resolver', chkConferir: 'conferir', chkConcluir: 'concluir', chkEditar: 'editar' };
const CHK_FOTOS = [{ ext: '.jpg', tipo: 'image/jpeg' }, { ext: '.png', tipo: 'image/png' }, { ext: '.webp', tipo: 'image/webp' }];

// o que só as ações chk* podem gravar ou apagar; sem diferenciar maiúsculas
function chkReservado(nome, d) {
  const p = partes(d.sub).map(function (x) { return x.toLowerCase(); }), n = String(nome).toLowerCase();
  if (p[0] !== CHK_PASTA.toLowerCase()) return false;
  return p[1] === CHK_TURNO || (p.length === 1 && (n === CHK_CADASTRO || n === CHK_MODELOS));
}

function chk(d, pastaId, trava, grava, le) {
  const agora = new Date().toISOString(), fim = function (o) { return Object.assign({ ok: true }, o, { agora: agora, v: VERSAO }); };
  if (!grava) return fim(chkNao(le ? 'leitura-apenas' : 'token'));
  const acoes = { chkEnviar: chkEnviar, chkLista: chkLista, chkLer: chkLer, chkResponder: chkResponder, chkFoto: chkFoto, chkModelos: chkModelos, chkCadastro: chkCadastro };
  Object.keys(CHK_EVENTO).forEach(function (a) { acoes[a] = chkUmEvento; });
  if (!Object.prototype.hasOwnProperty.call(acoes, d.acao)) return fim(chkNao('invalido', { campo: 'acao' }));
  if (!chkObj(d.chk)) return fim(chkNao('invalido', { campo: 'chk' }));
  let r = null;                         // a pasta só é aberta (e conferida) quando a ação vai ao Drive: "sem mudança" sai do cache com 0 chamadas
  const raiz = function () { return r || (r = raizDrive(pastaId)); };
  try {
    return fim(acoes[d.acao]({ d: d, p: d.chk, agora: agora, raiz: raiz, trava: trava, regras: contratoTurno() }));
  } catch (err) {                       // nada confirmado: o celular guarda e manda de novo com o mesmo id
    if (err && err.config) return fim(chkNao('config'));
    return fim(chkNao(err && err.ocupado ? 'ocupado' : 'falha', { tentar: true, detalhe: String(err) }));
  }
}

function chkNao(erro, x) { return Object.assign({ ok: false, erro: erro }, x); }
function chkObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
function chkTxt(v) { return String(v == null ? '' : v).trim(); }
// começa com letra ou número, como no celular e na plataforma ('...' não é nome de pasta); 'indice' ficaria com o nome do arquivo do índice
function chkId(id) { return typeof id === 'string' && /^[A-Za-z0-9][\w.-]{2,39}$/.test(id) && id.toLowerCase() !== 'indice'; }
function chkInstante(v) { return /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/.test(chkTxt(v)) && isFinite(Date.parse(v)); }
function chkAntes(agora, dias) { return new Date(Date.parse(agora) - dias * 864e5).toISOString().slice(0, 10); }

function chkTrava(c) {
  try { c.trava.waitLock(20000); } catch (x) { const e = new Error(String(x)); e.ocupado = true; throw e; }
}

// o cache só acelera: se falhar, o documento é lido
function chkCache(op, k, v) {
  try { const C = CacheService.getScriptCache(); return op === 'get' ? C.get(k) : op === 'put' ? C.put(k, v, CHK_CACHE_S) : C.remove(k); } catch (x) { return null; }
}

// Checklist/turno (turno = true) ou Checklist; null se não existe e não é para criar
function chkPasta(c, turno, criar) {
  let p = c.raiz();
  for (const nome of turno ? [CHK_PASTA, CHK_TURNO] : [CHK_PASTA]) {
    const it = vivos(p.getFoldersByName(nome));
    if (it.hasNext()) p = it.next(); else if (criar) p = p.createFolder(nome); else return null;
  }
  return p;
}

// { doc } | { erro: 'ausente' } | { erro: 'ilegivel' }; serve = confere se o conteúdo é mesmo o esperado
function chkAbre(pasta, nome, serve) {
  const it = pasta ? vivos(pasta.getFilesByName(nome)) : null;
  if (!it || !it.hasNext()) return { erro: 'ausente' };
  const s = it.next().getBlob().getDataAsString();
  let o = null;
  try { o = JSON.parse(s); } catch (x) { o = null; }
  return chkObj(o) && serve(o) ? { doc: o } : { erro: 'ilegivel' };
}
function chkAbreDoc(pasta, id) {
  return chkAbre(pasta, id + '.json', function (o) {
    return o.a === 'linha-checklist' && +o.v === 1 && o.id === id && Number.isInteger(o.rev) && ['lista', 'cl', 'avulsas', 'tiradas', 'grupos', 'respostas', 'resolvidas', 'conferencias', 'atrasadas', 'faltas', 'passos', 'pessoas'].every(function (k) { return Array.isArray(o[k]); });
  });
}
function chkGente(c) {
  return chkAbre(chkPasta(c), CHK_CADASTRO, function (o) { return o.a === 'linha-checklist-cadastro' && Array.isArray(o.gente); });
}

/* ---- índice: resumo de cada checklist dos últimos CHK_DIAS dias, refeito dos documentos quando falta ----
 * 'chk:sujo' no cache guarda os ids cuja gravação começou e não terminou: o próximo que usar o índice confere só esses. */
function chkResumo(o) {
  return { id: o.id, nome: o.nome, dia: o.dia, turno: o.turno, prazo: o.prazo, modo: o.modo, status: o.status, pessoas: o.pessoas, criadoPorId: o.criadoPorId, concluidaPorId: o.concluidaPorId || '', concluidaEm: o.concluidaEm || '' };
}
// só com a trava; { I, antes }: antes = texto do que está gravado, para gravar só se mudou.
// Checklist ilegível continua ocupando o turno enquanto está no índice; se o índice também for refeito, deixa de ocupar, porque o dia dele
// se perdeu (aparece só em ilegiveis).
// conferir = procura também arquivo da pasta que não está no índice (gravação que parou no meio e cache perdido)
function chkIndice(c, pasta, conferir) {
  const r = chkAbre(pasta, CHK_INDICE, function (o) { return o.a === 'linha-checklist-indice' && chkObj(o.itens); });
  const I = r.doc || { a: 'linha-checklist-indice', v: 1, em: '', itens: {}, ilegiveis: [] }, antes = r.doc ? canon([I.itens, I.ilegiveis]) : '';
  if (!Array.isArray(I.ilegiveis)) I.ilegiveis = [];
  const ids = [];
  if (r.doc) String(chkCache('get', 'chk:sujo') || '').split('|').filter(chkId).forEach(function (id) { ids.push(id); });
  if (!r.doc || conferir) {
    const lim = Date.parse(c.agora) - CHK_DIAS * 864e5, idDe = function (f) { return f.getName().replace(/\.json$/, ''); };
    const it = vivos(pasta.getFiles(), function (f) { const id = idDe(f); return id !== f.getName() && chkId(id) && !I.itens[id] && ids.indexOf(id) < 0 && f.getLastUpdated().getTime() >= lim; });
    while (it.hasNext()) ids.push(idDe(it.next()));
  }
  ids.forEach(function (id) {
    const o = chkAbreDoc(pasta, id);
    I.ilegiveis = I.ilegiveis.filter(function (x) { return x !== id; });
    if (o.doc) I.itens[id] = chkResumo(o.doc); else if (o.erro === 'ausente') delete I.itens[id]; else I.ilegiveis.push(id);
  });
  return { I: I, antes: antes };
}
function chkIndicePoe(ind, doc) {
  ind.I.itens[doc.id] = chkResumo(doc);
  ind.I.ilegiveis = ind.I.ilegiveis.filter(function (x) { return x !== doc.id; });
}
function chkIndiceGrava(c, pasta, ind) {
  const lim = chkAntes(c.agora, CHK_DIAS), T = ind.I.itens;
  Object.keys(T).forEach(function (id) { if (String(T[id].dia) < lim) delete T[id]; });
  if (canon([T, ind.I.ilegiveis]) !== ind.antes) { ind.I.em = c.agora; gravaJson(pasta, CHK_INDICE, ind.I); }
  chkCache('remove', 'chk:sujo');
}
// documento, índice (se o resumo mudou) e revisão no cache, nessa ordem. A revisão antiga sai do cache antes: se não sair, nada é gravado,
// senão os outros celulares leriam "sem mudança"
function chkGrava(c, pasta, doc, ind) {
  if (ind) chkCache('put', 'chk:sujo', String(chkCache('get', 'chk:sujo') || '').split('|').filter(function (x) { return x && x !== doc.id; }).concat(doc.id).join('|'));
  CacheService.getScriptCache().remove('chk:rev:' + doc.id);
  gravaJson(pasta, doc.id + '.json', doc);
  if (ind) { chkIndicePoe(ind, doc); chkIndiceGrava(c, pasta, ind); }
  chkCache('put', 'chk:rev:' + doc.id, String(doc.rev));
}

/* ---- ações ---- */
// chk: { documento }. O reenvio responde ok com o status atual, que pode ser 'cancelado' ou 'concluido': a tela olha o status.
// Um por dia e turno depende de o Drive já mostrar o arquivo recém-criado por outro celular: medir no piloto
function chkEnviar(c) {
  const e = c.p.documento;
  if (!chkObj(e)) return chkNao('invalido', { campo: 'documento' });
  if (!chkId(e.id)) return chkNao('invalido', { campo: 'id' });
  if (chkTxt(c.d.porId) !== chkTxt(e.criadoPorId)) return chkNao('invalido', { campo: 'criadoPorId' });
  const texto = canon(e);
  if (texto.length > CHK_MAX_DOC) return chkNao('grande');
  // resumo do que foi enviado: o reenvio compara com ele, não com o documento já respondido
  const envio = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8).map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
  chkTrava(c);
  let pasta = chkPasta(c, true);
  const ja = chkAbreDoc(pasta, e.id);
  if (ja.erro === 'ilegivel') return chkNao('ilegivel', { id: e.id });
  if (ja.doc) {
    if (ja.doc.envio !== envio) return chkNao('conflito', { id: e.id, rev: ja.doc.rev });
    chkAcertaIndice(c, pasta, ja.doc);
    return { id: e.id, rev: ja.doc.rev, status: ja.doc.status, repetido: true };
  }
  const cad = chkGente(c);
  if (cad.erro === 'ilegivel') return chkNao('ilegivel', { arquivo: CHK_CADASTRO });
  const r = c.regras.validarEnvio(e, { agora: c.agora, gente: cad.doc ? cad.doc.gente : null });
  if (!r.ok) return r;
  if (r.doc.dia < chkAntes(c.agora, 7) || r.doc.dia > chkAntes(c.agora, -31)) return chkNao('invalido', { campo: 'dia' });   // celular com data errada
  pasta = pasta || chkPasta(c, true, true);
  const ind = chkIndice(c, pasta, true), T = ind.I.itens;
  for (const id of Object.keys(T)) {    // um por dia e turno; cancelado não conta
    if (id === e.id || T[id].dia !== r.doc.dia || chkTxt(T[id].turno) !== r.doc.turno || T[id].status === 'cancelado') continue;
    const o = chkAbreDoc(pasta, id);    // o índice pode estar atrasado: vale o documento
    if (o.erro === 'ausente') { delete T[id]; continue; }
    if (o.doc && o.doc.status === 'cancelado') { T[id] = chkResumo(o.doc); continue; }
    return chkNao('ja-existe', { id: id });
  }
  r.doc.envio = envio;
  chkGrava(c, pasta, r.doc, ind);
  return { id: r.doc.id, rev: r.doc.rev, status: r.doc.status };
}
// no reenvio: a gravação anterior pode ter parado entre o documento e o índice
function chkAcertaIndice(c, pasta, doc) {
  const ind = chkIndice(c, pasta);
  chkIndicePoe(ind, doc);
  chkIndiceGrava(c, pasta, ind);
}

// chk: { dias, porId }: os abertos sempre entram, de qualquer dia; dias (7) vale para os encerrados. Trava só para refazer o índice
function chkLista(c) {
  const pasta = chkPasta(c, true), dias = Math.min(CHK_DIAS, Math.max(1, Math.floor(+c.p.dias) || 7)), lim = chkAntes(c.agora, dias + 1), quem = chkTxt(c.p.porId);
  if (!pasta) return { itens: [], ilegiveis: [] };
  let I = chkCache('get', 'chk:sujo') ? null : chkAbre(pasta, CHK_INDICE, function (o) { return o.a === 'linha-checklist-indice' && chkObj(o.itens); }).doc;
  if (!I) {
    chkTrava(c);
    const ind = chkIndice(c, pasta);
    I = ind.I;
    try { chkIndiceGrava(c, pasta, ind); } catch (x) { /* a lista está certa; o próximo pedido tenta gravar o índice */ }
  }
  const itens = Object.keys(I.itens).map(function (id) { return I.itens[id]; }).filter(function (i) {
    return (i.dia >= lim || i.status === 'aberto' || i.status === 'aguardando-conferencia') && (!quem || i.criadoPorId === quem || i.pessoas.indexOf(quem) >= 0);
  }).sort(function (a, b) { return a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : String(b.prazo).localeCompare(String(a.prazo)); });
  return { itens: itens, ilegiveis: I.ilegiveis || [] };
}

// chk: { id, rev }: rev igual = semMudanca; rev anterior = só o que mudou; sem rev, 0 ou maior que a atual = tudo (completo). Sem trava
function chkLer(c) {
  const id = c.p.id, rev = Number.isInteger(+c.p.rev) && +c.p.rev > 0 ? +c.p.rev : 0;
  if (!chkId(id)) return chkNao('invalido', { campo: 'id' });
  if (rev && chkCache('get', 'chk:rev:' + id) === String(rev)) return { id: id, rev: rev, semMudanca: true };
  const o = chkAbreDoc(chkPasta(c, true), id);
  if (o.erro) return chkNao(o.erro, { id: id });
  if (o.doc.rev === rev) return { id: id, rev: rev, semMudanca: true };
  const de = rev < o.doc.rev ? rev : 0;
  return { id: id, rev: o.doc.rev, status: o.doc.status, completo: !de, doc: c.regras.mudancas(o.doc, de) };
}

// aplica os eventos na ordem recebida e grava uma vez; volta { doc, resultados } ou { erro }
function chkAplica(c, id, eventos, acao) {
  chkTrava(c);
  const pasta = chkPasta(c, true), o = chkAbreDoc(pasta, id);
  if (o.erro) return { erro: o.erro };
  const cad = chkGente(c), gente = cad.doc ? cad.doc.gente : null;   // cadastro com problema não segura resposta: só enviar e editar dependem dele
  let doc = o.doc, mudou = false, repetido = false, geral = '';
  const um = function (x) {
    const e = Object.assign({}, chkObj(x) ? x : {}), idEv = e.id == null ? '' : e.id;
    if (e.acao != null && e.acao !== acao) return Object.assign({ id: idEv }, chkNao('invalido', { campo: 'acao' }));
    // autor e aparelho de quem respondeu, mesmo que outra pessoa esteja usando o celular na hora do envio; a hora de envio é a deste pedido
    e.acao = acao; e.porId = chkTxt(e.porId) || c.d.porId; e.aparelho = chkTxt(e.aparelho) || c.d.aparelho; delete e.enviadoEm;
    const r = c.regras.aplicar(doc, e, { agora: c.agora, gente: gente, enviadoEm: c.d.enviadoEm });
    // o problema é do documento ou da versão do receptor, não do evento: erro do pedido inteiro, e o celular guarda as respostas
    if (r.resultado.erro === 'versao') geral = 'versao'; else if (r.resultado.erro === 'invalido' && r.resultado.campo === 'documento') geral = 'ilegivel';
    doc = r.doc; mudou = mudou || r.mudou; repetido = repetido || !!r.resultado.repetido;
    return Object.assign({ id: idEv }, r.resultado);
  };
  const resultados = eventos.map(function (x) {   // evento malformado não segura os outros
    try { return um(x); } catch (err) { return Object.assign({ id: chkObj(x) && x.id != null ? x.id : '' }, chkNao('invalido', { campo: 'evento' })); }
  });
  if (geral) return { erro: geral };
  // só a inclusão de perguntas tem limite: resposta e cancelamento nunca são barrados pelo tamanho
  if (mudou && acao === 'editar' && eventos[0].incluir != null && eventos[0].cancelar !== true && JSON.stringify(doc).length > CHK_MAX_DOC) return { erro: 'grande' };
  if (mudou) chkGrava(c, pasta, doc, canon(chkResumo(o.doc)) !== canon(chkResumo(doc)) ? chkIndice(c, pasta) : null);
  if (repetido) chkAcertaIndice(c, pasta, doc);
  return { doc: doc, resultados: resultados };
}

// chk: { id, eventos: [...] }: um resultado por evento; recusado não segura os outros
function chkResponder(c) {
  const L = c.p.eventos;
  if (!chkId(c.p.id)) return chkNao('invalido', { campo: 'id' });
  if (!Array.isArray(L) || !L.length || L.length > CHK_EVENTOS) return chkNao('invalido', { campo: 'eventos', max: CHK_EVENTOS });
  const r = chkAplica(c, c.p.id, L, 'responder');
  return r.erro ? chkNao(r.erro, { id: c.p.id }) : { id: c.p.id, rev: r.doc.rev, status: r.doc.status, resultados: r.resultados };
}

// chkGrupo, chkResolver, chkConferir, chkConcluir e chkEditar · chk: { id, evento }
function chkUmEvento(c) {
  if (!chkId(c.p.id)) return chkNao('invalido', { campo: 'id' });
  if (!chkObj(c.p.evento)) return chkNao('invalido', { campo: 'evento' });
  const r = chkAplica(c, c.p.id, [c.p.evento], CHK_EVENTO[c.d.acao]);
  if (r.erro) return chkNao(r.erro, { id: c.p.id });
  const x = r.resultados[0], o = { id: c.p.id, rev: r.doc.rev, status: r.doc.status, resultado: x };
  return x.ok ? o : chkNao(x.erro, o);
}

// tipo da imagem pelos primeiros bytes (o Apps Script devolve bytes com sinal)
function chkImagem(b) {
  const h = b.slice(0, 12).map(function (x) { return ('0' + (x & 255).toString(16)).slice(-2); }).join('');
  if (h.indexOf('ffd8ff') === 0) return CHK_FOTOS[0];
  if (h.indexOf('89504e470d0a1a0a') === 0) return CHK_FOTOS[1];
  return /^52494646.{8}57454250$/.test(h) ? CHK_FOTOS[2] : null;
}
// chk: { id, fotoId, b64 } grava; { id, fotoId, ler: true } lê. Não muda a revisão do checklist
function chkFoto(c) {
  const p = c.p, id = p.id;
  if (!chkId(id)) return chkNao('invalido', { campo: 'id' });
  if (typeof p.fotoId !== 'string' || !CHK_COD.test(p.fotoId)) return chkNao('invalido', { campo: 'fotoId' });
  const acha = function (turno) {
    const dir = turno ? vivos(turno.getFoldersByName(id)) : null, pasta = dir && dir.hasNext() ? dir.next() : null;
    for (const f of pasta ? CHK_FOTOS : []) { const it = vivos(pasta.getFilesByName(p.fotoId + f.ext)); if (it.hasNext()) return { pasta: pasta, arq: it.next(), tipo: f.tipo }; }
    return { pasta: pasta };
  };
  if (p.ler === true) {
    const f = acha(chkPasta(c, true));
    return f.arq ? { id: id, fotoId: p.fotoId, nome: f.arq.getName(), tipo: f.tipo, b64: Utilities.base64Encode(f.arq.getBlob().getBytes()) } : chkNao('ausente', { id: id, fotoId: p.fotoId });
  }
  if (typeof p.b64 !== 'string') return chkNao('invalido', { campo: 'b64' });
  if (p.b64.length > Math.ceil(CHK_MAX_FOTO / 3) * 4) return chkNao('grande');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(p.b64)) return chkNao('invalido', { campo: 'b64' });
  let bytes = [];
  try { bytes = Utilities.base64Decode(p.b64); } catch (x) { bytes = []; }
  const img = chkImagem(bytes);
  if (!img) return chkNao('invalido', { campo: 'b64' });
  if (bytes.length > CHK_MAX_FOTO) return chkNao('grande');
  chkTrava(c);
  const turno = chkPasta(c, true);
  if (!turno || !vivos(turno.getFilesByName(id + '.json')).hasNext()) return chkNao('ausente', { id: id });
  const f = acha(turno);
  if (f.arq) return f.arq.getSize() === bytes.length ? { id: id, fotoId: p.fotoId, nome: f.arq.getName(), repetido: true } : chkNao('conflito', { id: id, fotoId: p.fotoId });
  const nome = p.fotoId + img.ext, novo = (f.pasta || turno.createFolder(id)).createFile(Utilities.newBlob(bytes, img.tipo, nome));
  if (novo.getSize() !== bytes.length) { novo.setTrashed(true); throw new Error('Foto sem confirmação de tamanho'); }
  return { id: id, fotoId: p.fotoId, nome: nome };
}

// modelo da liderança: só códigos e as perguntas avulsas, sem cópia do catálogo nem nome de pessoa; null = inválido
function chkModeloOk(m) {
  if (!chkObj(m) || !chkId(m.id)) return null;
  const nome = chkTxt(m.nome), lista = function (L) { return L == null ? [] : L; }, cod = function (x) { return typeof x === 'string' && CHK_COD.test(x); };
  const cel = lista(m.celulas), av = lista(m.avulsas), tirar = lista(m.tirar), ordem = lista(m.ordem);
  if (nome.length < 3 || nome.length > 60 || ['livre', 'dividido'].indexOf(m.modo) < 0) return null;
  if ([cel, av, tirar, ordem].some(function (L) { return !Array.isArray(L) || L.length > 400; }) || !(cel.length + av.length)) return null;
  if (!tirar.every(cod) || !ordem.every(cod)) return null;
  if (!cel.every(function (x) { return chkObj(x) && chkTxt(x.eq) && chkTxt(x.eq).length <= 80 && [0, 1, 2, 3].indexOf(x.nivel) >= 0; })) return null;
  if (!av.every(function (x) { return chkObj(x) && cod(x.id) && chkTxt(x.texto) && ['oknok', 'numero', 'texto', 'foto'].indexOf(x.tipo) >= 0; })) return null;
  return { id: m.id, nome: nome, modo: m.modo, celulas: cel.map(function (x) { return { eq: chkTxt(x.eq), nivel: x.nivel }; }), tirar: tirar, ordem: ordem, avulsas: av.map(function (x) { return { id: x.id, texto: chkTxt(x.texto).slice(0, 300), tipo: x.tipo }; }) };
}
// chk: { ler: true } | { modelo: { id, nome, …, rev } } | { apagar: id, rev }; rev = a que o celular leu (0 no modelo novo)
function chkModelos(c) {
  const p = c.p, abre = function () { return chkAbre(chkPasta(c), CHK_MODELOS, function (o) { return o.a === 'linha-modelos-turno' && Array.isArray(o.modelos); }); };
  if (p.ler === true) { const r = abre(); return r.erro === 'ilegivel' ? chkNao('ilegivel', { arquivo: CHK_MODELOS }) : { modelos: r.doc ? r.doc.modelos : [] }; }
  const novo = p.modelo == null ? null : chkModeloOk(p.modelo), id = novo ? novo.id : p.apagar, rev = novo ? +p.modelo.rev || 0 : +p.rev || 0, quem = chkTxt(c.d.porId);
  if (!chkId(id) || (p.modelo != null && !novo)) return chkNao('invalido', { campo: p.modelo != null ? 'modelo' : 'apagar' });
  chkTrava(c);
  const cad = chkGente(c), eu = cad.doc ? cad.doc.gente.filter(function (g) { return g.id === quem; })[0] : null;
  if (cad.erro) return cad.erro === 'ausente' ? chkNao('sem-cadastro') : chkNao('ilegivel', { arquivo: CHK_CADASTRO });
  if (!eu || eu.enviar !== true) return chkNao('sem-permissao');
  const r = abre();
  if (r.erro === 'ilegivel') return chkNao('ilegivel', { arquivo: CHK_MODELOS });
  const M = r.doc || { a: 'linha-modelos-turno', v: 1, modelos: [] }, i = M.modelos.map(function (m) { return m.id; }).indexOf(id), atual = M.modelos[i];
  if (atual && atual.porId !== quem) return chkNao('sem-permissao', { donoId: atual.porId });
  if (!novo && !atual) return { apagado: id, repetido: true };
  if (novo) {
    if (atual && canon(Object.assign({}, atual, { porId: 0, rev: 0, em: 0 })) === canon(Object.assign({}, novo, { porId: 0, rev: 0, em: 0 }))) return { modelo: atual, repetido: true };
    if (!atual && M.modelos.length >= 200) return chkNao('grande');
  }
  if (atual && atual.rev !== rev) return chkNao('conflito', { rev: atual.rev });
  if (novo) { Object.assign(novo, { porId: quem, rev: atual ? atual.rev + 1 : 1, em: c.agora }); if (atual) M.modelos[i] = novo; else M.modelos.push(novo); } else M.modelos.splice(i, 1);
  M.em = c.agora;
  gravaJson(chkPasta(c, false, true), CHK_MODELOS, M);
  return novo ? { modelo: novo } : { apagado: id };
}

// chk: { cadastro: { rev, geradoEm, gente } }, publicado pelo celular ADM. Só ids, turno, perfil e enviar: nome, e-mail e o resto são descartados
function chkCadastro(c) {
  const e = c.p.cadastro, ruim = function (campo) { return chkNao('invalido', { campo: campo }); };
  if (!chkObj(e)) return ruim('cadastro');
  if (!Number.isInteger(e.rev) || e.rev < 0) return ruim('rev');
  // hora muito adiantada travaria as próximas publicações
  if (!chkInstante(e.geradoEm) || Date.parse(e.geradoEm) > Date.parse(c.agora) + 864e5) return ruim('geradoEm');
  if (!Array.isArray(e.gente) || !e.gente.length || e.gente.length > 2000 || !e.gente.every(chkObj)) return ruim('gente');
  const curto = function (v) { const s = chkTxt(v); return s.length > 20 || s.indexOf('@') >= 0 ? '' : s; };
  const gente = e.gente.map(function (g) { return { id: chkTxt(g.id), t: curto(g.t), p: curto(g.p), enviar: g.enviar === true }; }), ids = gente.map(function (g) { return g.id; });
  if (ids.some(function (i) { return !/^[^@]{1,40}$/.test(i); }) || new Set(ids).size < ids.length) return ruim('gente');
  chkTrava(c);
  const r = chkGente(c);
  if (r.doc) {                          // ilegível é trocado: o cadastro é derivado da plataforma. Isso nunca vale para o documento do checklist
    const dif = Date.parse(e.geradoEm) - Date.parse(r.doc.geradoEm);
    if (dif < 0 || (dif === 0 && e.rev < r.doc.rev)) return chkNao('conflito', { rev: r.doc.rev, geradoEm: r.doc.geradoEm });
    if (dif === 0 && e.rev === r.doc.rev && canon(gente) === canon(r.doc.gente)) return { rev: e.rev, geradoEm: r.doc.geradoEm, pessoas: gente.length, repetido: true };
  }
  gravaJson(chkPasta(c, false, true), CHK_CADASTRO, { a: 'linha-checklist-cadastro', v: 1, rev: e.rev, geradoEm: e.geradoEm, recebidoEm: c.agora, gente: gente });
  return { rev: e.rev, geradoEm: e.geradoEm, pessoas: gente.length };
}

// Regras do checklist: cópia do bloco celular/turno-regras da Plataforma.html. Não editar aqui: node scripts/receptor-regras.mjs
/* TURNO_REGRAS */
/* /TURNO_REGRAS */
