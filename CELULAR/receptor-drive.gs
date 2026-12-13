/**
 * Receptor Backup Plataforma · versão 2 (11/12/2026)
 *
 * Como atualizar (uma vez, 2 minutos):
 *  1. Abra o seu projeto "Receptor Backup Plataforma" em script.google.com.
 *  2. Mantenha as DUAS primeiras linhas do seu código atual (PASTA_ID e TOKEN) com os valores que já estão aí.
 *  3. Apague o resto e cole tudo a partir de "// ---- daqui para baixo" (abaixo).
 *  4. Implantar › Gerenciar implantações › lápis (editar) › Versão: "Nova versão" › Implantar.
 *     O link continua o mesmo; o app não precisa ser reconfigurado.
 *  5. No celular: Dados e envio › Configurar backup › Testar conexão. Deve dizer "Receptor v2".
 *
 * O que muda em relação à versão 1:
 *  - continua gravando o backup em JSON na pasta raiz (mesmo nome = sobrescreve);
 *  - aceita arquivo binário (PDF) em base64 e SUBPASTAS (ex.: Técnicos/João Silva), criadas na hora;
 *  - o GET responde { ok, v: 2, pdf: true, sub: true }: é assim que o app sabe que pode mandar PDF e ordens por técnico.
 *    Com o receptor antigo o app só manda o backup (nunca joga base64 em arquivo .pdf).
 */

const PASTA_ID = 'COLE_AQUI_O_ID_DA_PASTA_QUE_JA_ESTA_NO_SEU_SCRIPT';
const TOKEN = 'COLE_AQUI_O_TOKEN_QUE_JA_ESTA_NO_SEU_SCRIPT';

// ---- daqui para baixo --------------------------------------------------------------------------------------------

const VERSAO = 2;
const MAX_BYTES = 25 * 1024 * 1024;     // limite de um arquivo (PDF com fotos pesa 1 a 4 MB)
const MAX_NIVEIS = 3;                   // Técnicos/Nome/… (profundidade máxima da subpasta)

function doGet() {
  return saida({ ok: true, msg: 'Receptor ativo', v: VERSAO, pdf: true, sub: true });
}

function doPost(e) {
  const trava = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.token !== TOKEN) return saida({ ok: false, erro: 'token' });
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
function subpasta(raiz, sub) {
  const partes = (Array.isArray(sub) ? sub : String(sub || '').split('/'))
    .map(function (p) { return limpa(p, 60, false); })
    .filter(function (p) { return p && p !== '.' && p !== '..'; })
    .slice(0, MAX_NIVEIS);
  let pasta = raiz;
  partes.forEach(function (nome) {
    const it = pasta.getFoldersByName(nome);
    pasta = it.hasNext() ? it.next() : pasta.createFolder(nome);
  });
  return pasta;
}

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}
