/**
 * Receptor Backup Plataforma · versão 3 (14/12/2026)
 *
 * Configure PASTA_ID e TOKEN em Configurações do projeto › Propriedades do script.
 * Para a Gestão do Linha, crie também TOKEN_LEITURA (outro valor): ele só lista e lê a pasta Gestao.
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
 */

const VERSAO = 3;
const PASTA_LEITURA = 'Gestao';
const MAX_BYTES = 25 * 1024 * 1024;     // limite de um arquivo (PDF com fotos pesa 1 a 4 MB)
const MAX_NIVEIS = 3;                   // Técnicos/Nome/… (profundidade máxima da subpasta)

function doGet() {
  return saida({ ok: true, msg: 'Receptor ativo', v: VERSAO, pdf: true, sub: true, ler: true });
}

function doPost(e) {
  const trava = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    const props = PropertiesService.getScriptProperties();
    const TOKEN = props.getProperty('TOKEN'), LEITURA = props.getProperty('TOKEN_LEITURA'), PASTA_ID = props.getProperty('PASTA_ID');
    if (!PASTA_ID || !PASTA_ID.trim()) return saida({ ok: false, erro: 'token' });
    const grava = !!(TOKEN && TOKEN.trim() && d.token === TOKEN);
    const le = grava || !!(LEITURA && LEITURA.trim() && d.token === LEITURA);
    if (d.acao === 'listar' || d.acao === 'ler') {
      if (!le || (!grava && partes(d.sub).join('/') !== PASTA_LEITURA)) return saida({ ok: false, erro: 'token' });
      return saida(ler(DriveApp.getFolderById(PASTA_ID), d));
    }
    if (!grava) return saida({ ok: false, erro: 'token' });
    const nome = limpa(d.nome, 120, true);
    if (!nome || !d.conteudo) return saida({ ok: false, erro: 'vazio' });

    // duas gravações iguais ao mesmo tempo não podem criar o arquivo (ou a pasta) duas vezes
    trava.waitLock(20000);
    const pasta = subpasta(DriveApp.getFolderById(PASTA_ID), d.sub);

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
    return saida({ ok: true, nome: nome, v: VERSAO });
  } catch (err) {
    return saida({ ok: false, erro: String(err) });
  } finally {
    try { trava.releaseLock(); } catch (x) { /* sem trava */ }
  }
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
  return { ok: true, nome: bruto, conteudo: it.next().getBlob().getDataAsString(), v: VERSAO };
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
