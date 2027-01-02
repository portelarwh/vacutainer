/**
 * Receptor Backup Plataforma · versão 9 (01/01/2027; histórico das versões abaixo)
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
 *
 * Versão 8 (24/12/2026 · Cadastro de campo e avisos):
 *  - ação cadEnviar, só com o TOKEN, um arquivo por pedido: { token, acao, id, nome, conteudo, b64, tipo, sha256 }. As fotos (JPEG até 8 MB) e,
 *    por último, proposta.json vão para Cadastro/<id>/; repetição igual responde ja: true e nada é regravado nem apagado;
 *  - gravar ou apagar em Cadastro/ pelo POST comum é recusado ("cadastro: use cadEnviar"); o TOKEN_LEITURA não abre a pasta;
 *  - "listar" com o TOKEN devolve também bytes (tamanho do arquivo); o GET anuncia cadastro: true;
 *  - ações avisoConfig, avisoInscrever, avisoSair e avisoContato, só com o TOKEN, e avisoNovos, com a chave da inscrição:
 *    { token, acao, aparelho, porId, enviadoEm, av: { … } } → { ok, agora, v: 8, … }. Tudo fica em Checklist/avisos.json e Checklist/avisos/,
 *    que nem o TOKEN lista, lê, grava ou apaga pelas ações comuns. A função avisosRodada, no acionador que
 *    prepararAvisos cria, envia por Web Push, sem texto: o celular busca a mensagem com avisoNovos. Avisa o
 *    técnico (atendimento aberto) e, conforme a lista publicada, checklist enviado, concluído ou vencido e turno fechado. Desligados
 *    até alguém ligar na Administração: atendimento aberto há mais de 12 h e versão nova do app (lê versao.json na página do Linha, 1 vez por hora);
 *  - pararAvisos, no editor, desliga todos os avisos sem trocar a versão publicada; prepararAvisos religa;
 *  - o GET anuncia aviso: true e, depois de prepararAvisos, avisoPub (a chave pública dos avisos);
 *  - rode prepararAvisos no editor ANTES de publicar (crie antes a propriedade AVISO_SITE, o endereço https da página do Linha). Ela cria AVISO_PRIV e
 *    AVISO_PUB, que não se copiam para lugar nenhum. Sem ela, a versão 8 funciona e só os avisos não saem. Passo a passo e volta: CELULAR/LEIAME.md;
 *  - as outras ações respondem como na versão 7.
 *
 * Versão 9 (01/01/2027 · convite, chave por celular, senha e registros). Contrato completo: CELULAR/RECEPTOR-V9.md
 *  - o campo token aceita também a chave do celular (vk1.…), que sai na ativação do convite. Ela vale só para o que o papel permite:
 *    pessoa (os próprios envios e a leitura da pasta Gestao) ou adm. O TOKEN e o TOKEN_LEITURA continuam valendo até serem trocados;
 *  - ações acessoAtivar (sem token), acessoSenha e acessoTrocarSenha; só para a chave do papel adm: acessoConvidar, acessoListar e acessoCancelar;
 *  - ação regEnviar: parada do operador, decisão do líder, tempo por atividade e pedido do NOK, em Registros/<dia>.json;
 *  - regLer devolve os registros de um dia; admJuntar, admEstado, admPublicar e admAtualizacao, só para o papel adm: juntam 30 dias em ADM/tudo.json e
 *    publicam em Gestao/ o ADM/atualizacao.json da plataforma. Também andam sozinhas, pelos acionadores que prepararJuncao cria, depois de publicar; pararJuncao os tira;
 *  - o resumo da equipe guarda a hora do servidor em cada item (_recebidoEm) e os apagados do dia. Entre duas versões vale a mais nova por essa hora, não pelo relógio do celular;
 *  - a pasta ADM só abre com a chave do papel adm. O TOKEN_LEITURA não lê Gestao/cadastro.json nem Gestao/dia.json;
 *  - convites, resumos das chaves e das senhas ficam nas Propriedades do script (ACESSO_…), nunca no Drive. O GET anuncia acesso, acessoPronto, registros, juntar e publicar;
 *  - crie a propriedade ACESSO_ADM (o ID da pessoa ADM no cadastro) e rode prepararAcesso no editor ANTES de publicar: ela cria ACESSO_SEGREDO,
 *    que não se copia para lugar nenhum, e o primeiro convite, na propriedade ACESSO_CONVITE. Sem isso, a versão 9 funciona como a 8;
 *  - criarToken, no editor, sorteia e grava um TOKEN novo depois de você apagar o antigo;
 *  - as outras ações respondem como na versão 8.
 *  Para atualizar: cole este código no projeto e em Implantar › Gerenciar implantações edite a implantação ATUAL (Nova versão):
 *  o link continua o mesmo.
 */

const VERSAO = 9;
const PASTA_LEITURA = 'Gestao', PASTA_EQUIPE = 'Gestao/equipe', PASTA_PDF = 'Técnicos';
const EQ_DIAS = 60;                     // o índice da equipe guarda os últimos 60 dias
const MAX_BYTES = 25 * 1024 * 1024;     // limite de um arquivo (PDF com fotos pesa 1 a 4 MB)
const MAX_NIVEIS = 3;                   // Técnicos/Nome/… (profundidade máxima da subpasta)

function doGet() {
  const props = PropertiesService.getScriptProperties().getProperties(), chave = props.MODELOS_CHAVE, par = avPar(props);
  return saida(Object.assign({ ok: true, msg: 'Receptor ativo', v: VERSAO, pdf: true, sub: true, ler: true, equipe: true, pdfLer: true, mdAssinado: true, mdChave: !!(chave && chave.trim()), chk: true, cadastro: true,
    aviso: true, acesso: true, acessoPronto: !!acSegredo(props), registros: true, juntar: true, publicar: true }, par ? { avisoPub: par.publica } : {}));   // só com o par completo: quem não pode enviar não chama ninguém para se inscrever
}

function doPost(e) {
  const trava = LockService.getScriptLock();
  const av = { props: null, c: null, inicio: Date.now() };   // c: preenchido quando o pedido pôs aviso na fila
  let nova = '';                           // família da ação desde a v7: 'chk', 'cad', 'aviso', 'acesso', 'reg' ou 'adm'
  try {
    let d = null;
    try { d = JSON.parse(e.postData.contents); } catch (x) { throw new Error('O pedido não é JSON.'); }   // o erro do JavaScript repete um pedaço do pedido, que pode ter a chave ou o código
    const torto = tipoErrado(d);
    if (torto) return saida({ ok: false, erro: 'invalido', campo: torto, v: VERSAO });
    nova = (/^\s*(chk|cad|aviso|acesso|reg|adm)/i.exec(String(d.acao || '')) || ['', ''])[1].toLowerCase();   // nome desconhecido também para aqui, sem gravar
    const props = PropertiesService.getScriptProperties().getProperties();   // uma leitura só por pedido (cota diária)
    const TOKEN = props.TOKEN, LEITURA = props.TOKEN_LEITURA, PASTA_ID = props.PASTA_ID;
    if (!PASTA_ID || !PASTA_ID.trim()) return saida(Object.assign({ ok: false, erro: 'config' }, nova && nova !== 'chk' ? { v: VERSAO } : {}));   // falta PASTA_ID: erro de configuração do receptor, não de token (CEL-15)
    let grava = !!(TOKEN && TOKEN.trim() && d.token === TOKEN), quem = null;   // quem: { id, porId, papel } quando o pedido veio com a chave de um celular (v9)
    if (!grava && acEhChave(d.token) && AC_SEM_CHAVE.indexOf(d.acao) < 0) {
      quem = acQuem(props, d.token, trava);
      const nao = quem.erro ? quem : acRecusa(quem, d, nova);
      if (nao) return saida(Object.assign({ ok: false }, nao, { agora: new Date().toISOString(), v: VERSAO }));
      d.porId = quem.porId;
      grava = quem.papel === 'adm' || (d.acao !== 'listar' && d.acao !== 'ler');   // acRecusa já barrou o que a pessoa não pode
    }
    const le = grava || !!quem || !!(LEITURA && LEITURA.trim() && d.token === LEITURA);
    if (d.acao === 'listar' || d.acao === 'ler') {
      if (!le || (!grava && !leituraLivre(d)) || (!grava && !quem && soComChave(d))) return saida({ ok: false, erro: 'token' });
      if (avReservado(d.sub, d.acao === 'ler' ? d.nome : '') || (ehPasta(d.sub, ADM_PASTA) && !(quem && quem.papel === 'adm'))) return saida({ ok: false, erro: 'reservado', v: VERSAO });
      return saida(ler(raizDrive(PASTA_ID), d, grava));
    }
    av.props = props;
    if (nova === 'chk') return saida(chk(d, PASTA_ID, trava, grava, le, av, quem));   // v7
    if (nova === 'cad') return saida(cad(d, PASTA_ID, trava, grava));       // v8
    if (nova === 'aviso') return saida(aviso(d, PASTA_ID, trava, grava, le, avPar(props), quem));
    if (nova === 'acesso') return saida(acesso(d, PASTA_ID, trava, grava || le, quem));   // v9
    if (nova === 'reg') return saida(registros(d, PASTA_ID, trava, grava, le, quem));
    if (nova === 'adm') return saida(adm(d, PASTA_ID, trava, grava || le, quem));
    if (!grava) return saida({ ok: false, erro: 'token' });
    const nome = limpa(d.nome, 120, true);
    const recusa = chkReservado(nome, d);
    if (recusa) return saida({ ok: false, erro: recusa, v: VERSAO });
    const recusaMd = modelosRecusa(props.MODELOS_CHAVE, nome, d, PASTA_ID);
    if (recusaMd) return saida({ ok: false, erro: recusaMd, v: VERSAO });
    const it = d.item == null ? null : itemOk(d.item);
    if (it === false) return saida({ ok: false, erro: 'item' });
    const alheio = it && quem && quem.papel !== 'adm' ? function (x) { const dono = itemDono(x, it.k); return dono !== '' && dono !== quem.porId; } : null;   // v9: a pessoa não muda nem apaga o que é de outra
    if (it && it.apagado) {
      if (!nome) return saida({ ok: false, erro: 'vazio' });
      trava.waitLock(20000);
      const raizA = raizDrive(PASTA_ID), pa = subpasta(raizA, d.sub), fa = vivos(pa.getFilesByName(nome));
      let fica = false;
      while (fa.hasNext()) { const f = fa.next(); if (alheio && alheio(itemDoArquivo(f, it.k))) fica = true; else f.setTrashed(true); }
      if (!equipeApagar(raizA, it, alheio)) fica = true;
      return saida(Object.assign({ ok: true, nome: nome, v: VERSAO }, fica ? { mantido: true } : {}));   // mantido: é de outra pessoa e continua no Drive; o celular tira da fila
    }
    if (!nome || !d.conteudo) return saida({ ok: false, erro: 'vazio' });
    let pac = null;
    if (it) {
      try { pac = JSON.parse(d.conteudo); } catch (x) { pac = null; }
      if (!pac || !Array.isArray(pac[it.k]) || !pac[it.k][0] || typeof pac[it.k][0] !== 'object') return saida({ ok: false, erro: 'item' });
      if (alheio && String(pac[it.k][0].id).trim() !== it.id) return saida({ ok: false, erro: 'item' });
    }

    // duas gravações iguais ao mesmo tempo não podem criar o arquivo (ou a pasta) duas vezes
    trava.waitLock(20000);
    const raiz = raizDrive(PASTA_ID);
    const eq = it ? equipe(raiz, it, pac[it.k][0], !(pac.item && pac.item.completo === false), quem ? quem.porId : pac.origem && pac.origem.id != null ? String(pac.origem.id).trim() : '', alheio) : null;
    if (eq && eq.alheio) return saida({ ok: false, erro: 'outra-pessoa', v: VERSAO });
    if (eq && eq.antigo) return saida({ ok: true, nome: nome, antigo: true, v: VERSAO });
    const pasta = subpasta(raiz, d.sub);
    if (alheio) { const ja = vivos(pasta.getFilesByName(nome)); while (ja.hasNext()) if (alheio(itemDoArquivo(ja.next(), it.k))) return saida({ ok: false, erro: 'outra-pessoa', v: VERSAO }); }

    if (d.b64 === true) {                                   // arquivo binário (PDF): base64 → bytes
      if (String(d.conteudo).length > MAX_BYTES * 1.4) return saida({ ok: false, erro: 'grande' });
      const tipo = String(d.tipo || 'application/pdf');
      const blob = Utilities.newBlob(Utilities.base64Decode(d.conteudo), tipo, nome);
      const it = vivos(pasta.getFilesByName(nome));
      const anteriores = [];
      while (it.hasNext()) anteriores.push(it.next());
      const novo = pasta.createFile(blob);
      if (!novo || novo.getSize() !== blob.getBytes().length) throw new Error('PDF sem confirmação de tamanho');
      if (!quem || quem.papel === 'adm' || acPasta(partes(d.sub)[1], quem.porId)) anteriores.forEach(function (f) { f.setTrashed(true); });   // na pasta de um colega, o PDF anterior dele fica
    } else {                                                // texto (JSON do backup e das ordens)
      const it = vivos(pasta.getFilesByName(nome));
      if (it.hasNext()) it.next().setContent(d.conteudo);
      else pasta.createFile(nome, d.conteudo, String(d.tipo || 'application/json'));
    }
    if (eq) eq.salvar();
    if (eq && eq.fechou) avTurnoFila({ agora: new Date().toISOString(), raiz: raiz, trava: trava, aviso: av }, it, pac);
    return saida({ ok: true, nome: nome, v: VERSAO });
  } catch (err) {                          // nas ações novas vai a versão: sem ela o celular entende que o receptor é antigo
    if (err && err.config) return saida({ ok: false, erro: 'config' });
    return saida(Object.assign({ ok: false, erro: String(err) }, nova ? { v: VERSAO } : {}));
  } finally {
    try { trava.releaseLock(); } catch (x) { /* sem trava */ }
    if (av.c) avisoJa(av);                 // a resposta já está pronta e a trava, solta
  }
}

// v9 · o que decide acesso só vale como texto: lista de um texto passa por igual numa busca por nome e diferente numa comparação. Devolve o campo errado ou ''
function tipoErrado(d) {
  const texto = function (v) { return v == null || typeof v === 'string'; };
  if (!chkObj(d)) return '';
  for (const k of ['acao', 'token', 'aparelho', 'porId']) if (!texto(d[k])) return k;
  if (!texto(d.nome) && d.acao !== 'cadEnviar') return 'nome';   // cadEnviar confere id e nome com as mensagens dele
  if (!(Array.isArray(d.sub) ? d.sub.every(function (x) { return typeof x === 'string'; }) : texto(d.sub))) return 'sub';
  return chkObj(d.item) && !(texto(d.item.k) && texto(d.item.id) && texto(d.item.dia) && texto(d.item.editadoEm) && (d.item.apagado == null || typeof d.item.apagado === 'boolean')) ? 'item' : '';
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
// v8 · a pasta do receptor, ou null se ela mesma está na lixeira: o Cadastro e os avisos recusam com o próprio erro
function raizViva(id) { const r = DriveApp.getFolderById(id); return r.isTrashed() ? null : r; }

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

// o que se lê sem o token de gravação: a pasta Gestao, o resumo da equipe e os PDFs de Técnicos/<pessoa>
function leituraLivre(d) {
  const lida = partes(d.sub).join('/');
  return lida === PASTA_LEITURA || lida === PASTA_EQUIPE || (lida.indexOf(PASTA_PDF + '/') === 0 && (d.acao === 'listar' || /\.pdf$/i.test(String(d.nome || ''))));
}
// v9 · têm nomes da equipe: o token de leitura, que vai na página pública, não abre
function soComChave(d) { return d.acao === 'ler' && ehPasta(d.sub, PASTA_LEITURA) && ['cadastro.json', 'dia.json'].map(nomeBase).indexOf(nomeBase(d.nome)) >= 0; }
function ehPasta(sub, nome) { return nomeBase(partes(sub)[0] || '') === nomeBase(nome); }

// listar e ler (v3): sem criar pasta; pasta que não existe = vazia
function ler(raiz, d, grava) {
  let pasta = raiz;
  for (const nome of partes(d.sub)) {
    const it = vivos(pasta.getFoldersByName(nome));
    if (!it.hasNext()) return d.acao === 'listar' ? { ok: true, arquivos: [], v: VERSAO } : { ok: false, erro: 'ausente' };
    pasta = it.next();
  }
  if (d.acao === 'listar') {
    const it = vivos(pasta.getFiles()), arquivos = [];
    while (it.hasNext()) { const f = it.next(); arquivos.push(Object.assign({ nome: f.getName(), em: f.getLastUpdated().toISOString() }, grava ? { bytes: f.getSize() } : {})); }   // bytes: v8, só com o TOKEN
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

// v9 · de quem é o item ('' = sem dono) e o que está gravado no arquivo dele; arquivo ilegível = null, que conta como de outra pessoa
function itemDono(x, k) { return chkObj(x) ? chkTxt(k === 'mt' ? x.opId : x.tecId) : '?'; }
function itemDoArquivo(f, k) { try { const o = JSON.parse(f.getBlob().getDataAsString()); return chkObj(o) && Array.isArray(o[k]) && chkObj(o[k][0]) ? o[k][0] : null; } catch (x) { return null; } }
// o nome que o Linha dá ao arquivo do item (bkSlug e bkArqNome, no celular)
function itemNome(it) { return ('item-' + it.k + '-' + (it.id.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'sem-id')).replace(/-+$/, '') + '.json'; }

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

// v8 · "Continua no próximo turno" fica à parte no celular do técnico: o de um colega reenvia o mesmo atendimento sem ela. Só o dono tira. Reenvio sem a
// marca, de outra pessoa ou de não se sabe quem (de = ID de quem enviou), mantém a do mesmo técnico por 7 dias, o prazo do celular
function eqMantem(achou, novo, de) {
  const c = achou && achou._continua, dono = novo.tecId == null ? '' : String(novo.tecId).trim();
  return !!c && typeof c === 'object' && !avTem(novo, '_continua') && dono !== '' && String(achou.tecId).trim() === dono && de !== dono && Date.parse(c.em) >= Date.now() - 7 * 864e5;
}

// item novo ou editado: antigo = editadoEm anterior ao guardado (nada muda); fechou = turno que passou a fechado, ou o mesmo pedido de novo; salvar() grava o dia (e tira do dia antigo) e o índice
// v9 · a hora da edição vale até a hora em que o Drive recebeu: relógio adiantado não vence a correção feita depois. a e b = { em, rec }
function editadoAntes(a, b) {
  const ta = Date.parse(a.em), tb = Date.parse(b.em), ra = Date.parse(a.rec), rb = Date.parse(b.rec);
  if (!isFinite(ta) || !isFinite(tb)) return String(a.em || '') < String(b.em || '');
  return ta > ra + 3e5 && tb > rb + 3e5 ? ta < tb : ordemDe(a.em, a.rec) < ordemDe(b.em, b.rec);   // as duas com mais de 5 min adiantados: é o mesmo relógio errado
}
function ordemDe(em, rec) { const t = Date.parse(em), r = Date.parse(rec); return isFinite(t) ? isFinite(r) ? Math.min(t, r) : t : 0; }
// _antes = as últimas 10 edições já trocadas cuja hora ainda passaria da que vale (relógio adiantado): a cópia antiga reenviada não volta. Com o relógio certo não há lista
function equipeAntes(achou, em, agora) {
  const vale = ordemDe(em, agora), L = achou ? (Array.isArray(achou._antes) ? achou._antes : []).concat(achou._em) : [];
  return L.filter(function (x) { return x !== em && Date.parse(x) >= vale; }).slice(-10);
}
function equipe(raiz, it, x, completo, de, alheio) {
  const pasta = subpasta(raiz, PASTA_EQUIPE), I = eqIndice(pasta), ch = it.k + ':' + it.id, diaAnt = I.itens[ch];
  const D0 = diaAnt ? eqDia(pasta, diaAnt) : null, achou = D0 ? D0[it.k].filter(function (y) { return y && String(y.id) === it.id; })[0] : null;
  const agora = new Date().toISOString();
  if (achou && it.editadoEm !== String(achou._em || '') && ((Array.isArray(achou._antes) && achou._antes.indexOf(it.editadoEm) >= 0) || editadoAntes({ em: it.editadoEm, rec: agora }, { em: achou._em, rec: achou._recebidoEm || D0.em }))) return { antigo: true };
  if (achou && alheio && alheio(achou)) return it.editadoEm === String(achou._em || '') ? { antigo: true } : { alheio: true };   // a cópia igual de um colega não muda nada; a mudança é só do dono
  return { antigo: false, fechou: it.k === 'mt' && x.f === true && !(achou && achou.f === true && it.editadoEm !== achou._em), salvar: function () {
    const novo = JSON.parse(JSON.stringify(x));
    novo.id = x.id == null ? it.id : x.id; novo._em = it.editadoEm; delete novo._andamento;
    if (!completo) novo._andamento = true;
    if (it.k === 'mm' && eqMantem(achou, novo, de)) novo._continua = achou._continua;
    const antes = equipeAntes(achou, it.editadoEm, agora);
    delete novo._antes;
    if (antes.length) novo._antes = antes;
    delete novo._recebidoEm;              // v9: hora do servidor; o reenvio igual não muda
    novo._recebidoEm = achou && achou._recebidoEm && canon(novo) === canon(Object.assign({}, achou, { _recebidoEm: undefined })) ? achou._recebidoEm : agora;
    if (D0 && diaAnt !== it.dia) {
      D0[it.k] = D0[it.k].filter(function (y) { return !(y && String(y.id) === it.id); });
      eqTroca(pasta, I, D0, agora);
    }
    const D = D0 && diaAnt === it.dia ? D0 : eqDia(pasta, it.dia), i = D[it.k].map(function (y) { return y && String(y.id); }).indexOf(it.id);
    if (i >= 0) D[it.k][i] = novo; else D[it.k].push(novo);
    if (Array.isArray(D.apagados)) D.apagados = D.apagados.filter(function (y) { return !(chkObj(y) && y.k === it.k && y.id === it.id); });
    eqTroca(pasta, I, D, agora);
    I.itens[ch] = it.dia;
    eqGravaIndice(pasta, I, agora);
  } };
}

// devolve false quando o item é de outra pessoa e ficou
function equipeApagar(raiz, it, alheio) {
  const pasta = subpasta(raiz, PASTA_EQUIPE), I = eqIndice(pasta), ch = it.k + ':' + it.id, dia = I.itens[ch];
  if (!dia) return true;
  const agora = new Date().toISOString(), D = eqDia(pasta, dia);
  if (alheio && D[it.k].some(function (y) { return y && String(y.id) === it.id && alheio(y); })) return false;
  D[it.k] = D[it.k].filter(function (y) { return !(y && String(y.id) === it.id); });
  D.apagados = (Array.isArray(D.apagados) ? D.apagados : []).filter(function (y) { return !(chkObj(y) && y.k === it.k && y.id === it.id); }).concat({ k: it.k, id: it.id, em: agora }).slice(-500);   // v9: vai em apagados no ADM/tudo.json
  eqTroca(pasta, I, D, agora);
  delete I.itens[ch];
  eqGravaIndice(pasta, I, agora);
  return true;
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
const CHK_ABERTO = ['aberto', 'aguardando-conferencia'];
const CHK_COD = /^[A-Za-z0-9][\w.-]{0,59}$/;
const CHK_EVENTO = { chkGrupo: 'grupo', chkResolver: 'resolver', chkConferir: 'conferir', chkConcluir: 'concluir', chkEditar: 'editar' };
const CHK_FOTOS = [{ ext: '.jpg', tipo: 'image/jpeg' }, { ext: '.png', tipo: 'image/png' }, { ext: '.webp', tipo: 'image/webp' }];

// o que o POST comum não pode gravar nem apagar, sem diferenciar maiúsculas: devolve o erro ou ''
function chkReservado(nome, d) {
  const p = partes(d.sub).map(function (x) { return x.toLowerCase(); }), n = String(nome).toLowerCase();
  if (nomeBase(p[0] || '') === nomeBase(CAD_PASTA)) return 'cadastro: use cadEnviar';
  if (avReservado(d.sub, nome) || ehPasta(d.sub, ADM_PASTA) || ehPasta(d.sub, REG_PASTA)) return 'reservado';
  if (p[0] !== CHK_PASTA.toLowerCase()) return '';
  return p[1] === CHK_TURNO || (p.length === 1 && (n === CHK_CADASTRO || n === CHK_MODELOS)) ? 'reservado' : '';
}

function chk(d, pastaId, trava, grava, le, av, quem) {
  const agora = new Date().toISOString(), fim = function (o) { return Object.assign({ ok: true }, o, { agora: agora, v: VERSAO }); };
  if (!grava) return fim(chkNao(le ? 'leitura-apenas' : 'token'));
  const acoes = { chkEnviar: chkEnviar, chkLista: chkLista, chkLer: chkLer, chkResponder: chkResponder, chkFoto: chkFoto, chkModelos: chkModelos, chkCadastro: chkCadastro };
  Object.keys(CHK_EVENTO).forEach(function (a) { acoes[a] = chkUmEvento; });
  if (!avTem(acoes, d.acao)) return fim(chkNao('invalido', { campo: 'acao' }));
  if (!chkObj(d.chk)) return fim(chkNao('invalido', { campo: 'chk' }));
  let r = null;                         // a pasta só é aberta (e conferida) quando a ação vai ao Drive: "sem mudança" sai do cache com 0 chamadas
  const raiz = function () { return r || (r = raizDrive(pastaId)); };
  try {
    return fim(acoes[d.acao]({ d: d, p: d.chk, agora: agora, get raiz() { return raiz(); }, trava: trava, regras: contratoTurno(), aviso: av, quem: quem }));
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
  let p = c.raiz;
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
  return chkAbre(pasta, id + '.json', function (o) { return chkDocOk(o, id); });
}
function chkDocOk(o, id) {
  return chkObj(o) && o.a === 'linha-checklist' && +o.v === 1 && o.id === id && Number.isInteger(o.rev) && ['lista', 'cl', 'avulsas', 'tiradas', 'grupos', 'respostas', 'resolvidas', 'conferencias', 'atrasadas', 'faltas', 'passos', 'pessoas'].every(function (k) { return Array.isArray(o[k]); });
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
    avChkFila(c, null, ja.doc, null, ja.doc.criadoPorId);
    return { id: e.id, rev: ja.doc.rev, status: ja.doc.status, repetido: true };
  }
  const cad = chkGente(c);
  if (cad.erro === 'ilegivel') return chkNao('ilegivel', { arquivo: CHK_CADASTRO });
  const r = c.regras.validarEnvio(e, { agora: c.agora, gente: cad.doc ? cad.doc.gente : null });
  if (!r.ok) return r;
  if (chkChaveRepetida(r.doc)) return chkNao('invalido', { campo: 'lista', causa: 'chave-repetida' });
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
  avChkFila(c, null, r.doc, cad.doc.gente, r.doc.criadoPorId);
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

// pergunta nova (na criação ou incluída agora) com a mesma chave de outra da lista: a plataforma recusaria o arquivo na importação.
// Só olha o que entrou nesta rev (r = rev atual): o que já estava gravado não é conferido. Compara 60 letras, como a plataforma
function chkChaveRepetida(doc) {
  const chave = function (i) { return i.chave ? String(i.chave).slice(0, 60) : ''; };
  return doc.lista.some(function (i) { return i.r === doc.rev && chave(i) && doc.lista.some(function (x) { return x !== i && chave(x) === chave(i); }); });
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
    if (c.quem && e.porId !== c.quem.porId) return Object.assign({ id: idEv }, chkNao('outra-pessoa'));   // v9: a chave só responde por quem a ativou
    const r = c.regras.aplicar(doc, e, { agora: c.agora, gente: gente, enviadoEm: c.d.enviadoEm });
    // o problema é do documento ou da versão do receptor, não do evento: erro do pedido inteiro, e o celular guarda as respostas
    if (r.resultado.erro === 'versao') geral = 'versao'; else if (r.resultado.erro === 'invalido' && r.resultado.campo === 'documento') geral = 'ilegivel';
    if (r.mudou && acao === 'editar' && chkChaveRepetida(r.doc)) return Object.assign({ id: idEv }, chkNao('invalido', { campo: 'incluir', causa: 'chave-repetida' }));
    doc = r.doc; mudou = mudou || r.mudou; repetido = repetido || !!r.resultado.repetido;
    return Object.assign({ id: idEv }, r.resultado);
  };
  const resultados = eventos.map(function (x) {   // evento malformado não segura os outros
    try { return um(x); } catch (err) { return Object.assign({ id: chkObj(x) && x.id != null ? x.id : '' }, chkNao('invalido', { campo: 'evento' })); }
  });
  if (geral) return { erro: geral };
  if (mudou && acao === 'editar' && avPar(c.aviso.props)) {     // quem esta edição incluiu, para o reenvio saber a quem falta avisar. Sem a chave dos avisos, o documento fica igual ao da v7
    const novas = doc.pessoas.filter(function (p) { return o.doc.pessoas.indexOf(p) < 0; });
    if (novas.length) doc.passos[doc.passos.length - 1].novas = novas;
  }
  // só a inclusão de perguntas tem limite: resposta e cancelamento nunca são barrados pelo tamanho
  if (mudou && acao === 'editar' && eventos[0].incluir != null && eventos[0].cancelar !== true && JSON.stringify(doc).length > CHK_MAX_DOC) return { erro: 'grande' };
  if (mudou) chkGrava(c, pasta, doc, canon(chkResumo(o.doc)) !== canon(chkResumo(doc)) ? chkIndice(c, pasta) : null);
  if (repetido) chkAcertaIndice(c, pasta, doc);
  // sem gravação nova, a anterior pode ter parado antes da fila: repõe o reenvio e, na conclusão, também quem chega depois
  const de = repetido && acao === 'editar' ? doc.passos.filter(function (x) { return x.id === eventos[0].id; })[0] : null;
  if (mudou || de || (acao === 'concluir' && (resultados[0].ok || resultados[0].erro === 'ja-concluido'))) avChkFila(c, o.doc, doc, gente, chkTxt(eventos[0].porId) || chkTxt(c.d.porId), !mudou, de);
  if (acao === 'responder' || acao === 'resolver') avDesafioFila(c, doc, gente, resultados.filter(function (r) { return r.ok; }).map(function (r) { return r.id; }));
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
  const crono = chkObj(m.crono) && ['total', 'atividade'].indexOf(m.crono.por) >= 0 ? { crono: { por: m.crono.por, ordem: m.crono.ordem === 'livre' ? 'livre' : 'seq' } } : {};   // com cronômetro: campo opcional
  return Object.assign({ id: m.id, nome: nome, modo: m.modo, celulas: cel.map(function (x) { return { eq: chkTxt(x.eq), nivel: x.nivel }; }), tirar: tirar, ordem: ordem, avulsas: av.map(function (x) { return { id: x.id, texto: chkTxt(x.texto).slice(0, 300), tipo: x.tipo }; }) }, crono);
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

/* ---- v8 · Cadastro de campo ----
 * Cadastro/<id>/: as fotos e, por último, proposta.json, que fecha a pasta. Só cria: nada é regravado nem apagado. Só muda de nome, com a pasta
 * aberta e quando chega o completo, o que o Drive gravou cortado (hora UTC; se o nome já existe, o segundo seguinte livre):
 * proposta.json vira proposta.cortado-<AAAAMMDDhhmmss>.json e a foto vira <foto>.cortada-<AAAAMMDDhhmmss>.
 * O celular compara os textos de erro: não mudar. */
const CAD_PASTA = 'Cadastro', CAD_PROPOSTA = 'proposta.json';
const CAD_ID = /^[0-9]{8}-[A-Za-z0-9]{1,20}-[0-9]{1,4}-[a-z0-9]{4}$/;
const CAD_FOTO = /^[\p{L}\p{N}](?!.*\.\.)[\p{L}\p{N}_.\-]{0,99}_[0-9]{8}_[0-9]{2}\.jpe?g$/u;   // sobre o nome em NFC (cadNome)
const CAD_MAX_FOTO = 8 * 1024 * 1024, CAD_MAX_PROPOSTA = 1024 * 1024, CAD_FOTOS = 60;   // bytes, bytes, fotos por proposta

// letras e números sem acento e em minúsculas: "CADASTRO", " Cadástro_" e "Cadastro." são a mesma pasta para o Drive ou para limpa()
function nomeBase(s) { return String(s).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function hex(bytes) { return bytes.map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); }

// o mesmo acento pode vir em NFC ou NFD, do celular ou do Drive: compara, grava e responde sempre em NFC. Sem limpa(): ela conserta o nome em vez de recusar
function cadNome(s) { return typeof s === 'string' ? s.normalize('NFC') : ''; }

// { token, acao: 'cadEnviar', id, nome, conteudo, b64, tipo, sha256 }
function cad(d, pastaId, trava, grava) {
  const nao = function (erro) { return { ok: false, erro: erro, v: VERSAO }; };
  if (!grava) return nao('token');
  if (d.acao !== 'cadEnviar') return nao('cadastro: ação inválida');
  if (typeof d.id !== 'string' || !CAD_ID.test(d.id)) return nao('cadastro: pasta inválida');
  const nome = cadNome(d.nome), ehProposta = nome === CAD_PROPOSTA;
  if (!ehProposta && !CAD_FOTO.test(nome)) return nao('cadastro: nome inválido');
  const x = ehProposta ? cadProposta(d) : cadFoto(d);   // tudo o que não depende do Drive fica fora da trava
  if (x.erro) return nao(x.erro);
  if (!ehProposta) x.blob = Utilities.newBlob(x.bytes, 'image/jpeg', nome);
  const raiz = raizViva(pastaId);
  if (!raiz) return nao('cadastro: a pasta do receptor está na lixeira do Drive');
  const fora = cadOlha(cadPastas(raiz, d.id).L, nome, x);
  let r = null;
  for (let vez = 0, cortadas = []; ; vez++) {
    trava.waitLock(20000);
    r = cadGrava(raiz, d.id, nome, x, fora, cortadas);
    trava.releaseLock();
    if (!r.iguais) break;
    // já existe foto com esse nome: comparar até 8 MB não segura a trava. Se for cortada, volta à trava, que confere se ela ainda é a mesma
    const c = r.iguais.map(function (f) { return cadCompara(f.arq, x.bytes); });
    if (c.indexOf('igual') >= 0) { r = { ja: true }; break; }
    if (!r.aberta || c.indexOf('outro') >= 0) return nao('cadastro: arquivo já existe com outro conteúdo');
    if (vez === 2) throw new Error('A foto no Drive mudou durante a conferência');
    cortadas = r.iguais.map(function (f) { return f.marca; });
  }
  if (r.erro) return nao(r.erro);
  return Object.assign({ ok: true, nome: nome }, r.ja ? { ja: true } : {}, { v: VERSAO });
}

// 'igual', 'comeco' (o Drive gravou só o começo, ou nada) ou 'outro'
function cadCompara(arq, bytes) {
  if (arq.getSize() > bytes.length) return 'outro';
  const b = arq.getBlob().getBytes();
  if (b.length > bytes.length) return 'outro';
  for (let i = 0; i < b.length; i++) if ((b[i] ^ bytes[i]) & 255) return 'outro';
  return b.length === bytes.length ? 'igual' : 'comeco';
}

function cadFoto(d) {
  const s = d.conteudo, tipo = { erro: 'cadastro: tipo de arquivo não aceito' }, difere = { erro: 'cadastro: foto não confere' }, grande = { erro: 'cadastro: arquivo grande (máx. 8 MB)' };
  if (d.b64 !== true || d.tipo !== 'image/jpeg') return tipo;
  if (s == null || s === '') return { erro: 'vazio' };
  if (typeof s !== 'string') return tipo;
  if (s.length > Math.ceil(CAD_MAX_FOTO / 3) * 4) return grande;
  const fim = s.indexOf('=');
  if (s.length % 4 || /[^A-Za-z0-9+/=]/.test(s) || (fim >= 0 && !/^={1,2}$/.test(s.slice(fim)))) return difere;   // chegou cortada ou estragada
  const bytes = Utilities.base64Decode(s);
  if (hex(bytes.slice(0, 3)) !== 'ffd8ff') return tipo;
  if (bytes.length > CAD_MAX_FOTO) return grande;
  const sha = hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, bytes));
  return typeof d.sha256 === 'string' && d.sha256.toLowerCase() === sha ? { bytes: bytes, tamanho: bytes.length } : difere;
}

// o objeto da proposta, ou null se o texto está vazio, cortado ou é de outra pasta
function cadLe(texto, id) {
  let o = null;
  try { o = JSON.parse(texto); } catch (x) { o = null; }
  return chkObj(o) && o.a === 'linha-cadastro-proposta' && o.v === 1 && o.id === id ? o : null;
}
// só o que o receptor precisa conferir; a validação completa é da plataforma (vacCadProp.valida)
function cadProposta(d) {
  const s = d.conteudo, ruim = { erro: 'cadastro: proposta inválida' };
  if (d.b64 !== undefined) return ruim;
  if (d.tipo != null && d.tipo !== 'application/json') return { erro: 'cadastro: tipo de arquivo não aceito' };
  if (s == null || s === '') return { erro: 'vazio' };
  if (typeof s !== 'string' || s.length > CAD_MAX_PROPOSTA) return ruim;
  const conta = function (c) { return Utilities.newBlob(c, 'application/json', CAD_PROPOSTA).getBytes().length; };
  const o = cadLe(s, d.id), L = o && chkObj(o.mudancas) ? o.mudancas.fotos : null;
  if (conta(s) > CAD_MAX_PROPOSTA || !Array.isArray(L) || L.length > CAD_FOTOS) return ruim;
  const fotos = L.map(function (f) { return chkObj(f) ? { nome: cadNome(f.nome), bytes: f.bytes } : { nome: '' }; });
  if (!fotos.every(function (f) { return CAD_FOTO.test(f.nome) && Number.isInteger(f.bytes) && f.bytes > 0; })) return ruim;
  if (new Set(fotos.map(function (f) { return f.nome; })).size < fotos.length) return ruim;
  // o nome vai ao Drive em NFC: o da proposta tem de ser igual, porque a plataforma compara o texto exato. Sem nome a trocar, o texto fica como veio
  let texto = s;
  if (L.some(function (f, i) { return f.nome !== fotos[i].nome; })) { L.forEach(function (f, i) { f.nome = fotos[i].nome; }); texto = JSON.stringify(o); }
  return { tamanho: conta(texto), texto: texto, fotos: fotos };
}

// as pastas Cadastro e, nelas, todas as <id>, da mais antiga para a mais nova (no empate, pelo id do Drive). O receptor cria uma só; a repetida viria de
// mão humana ou de atraso do Drive. Grava sempre na primeira, e a proposta em qualquer uma fecha todas
function cadPastas(raiz, id) {
  const acha = function (pais, n) {
    const L = [];
    pais.forEach(function (p) { const it = vivos(p.getFoldersByName(n)); while (it.hasNext()) { const f = it.next(); if (f.getName() === n) L.push(f); } });
    if (L.length < 2) return L;
    return L.map(function (f) { return { f: f, em: f.getDateCreated().getTime(), id: f.getId() }; }).sort(function (a, b) { return a.em - b.em || (a.id < b.id ? -1 : 1); }).map(function (x) { return x.f; });
  };
  const cads = acha([raiz], CAD_PASTA);
  return { cads: cads, L: acha(cads, id) };
}
// sem a trava, o que é demorado: percorrer a pasta. nomes = como o nome da foto está escrito no Drive (getFilesByName não acha em NFC o que está em NFD);
// faltam = fotos da proposta que não estão na pasta com o tamanho certo. Vale depois, já na trava: foto com o tamanho certo não muda nem sai dali
function cadOlha(L, nome, x) {
  const nomes = [nome], tem = {};
  (x.fotos ? L.slice(0, 1) : L).forEach(function (p) {
    const it = vivos(p.getFiles());
    while (it.hasNext()) {
      const f = it.next(), n = f.getName(), nfc = cadNome(n);
      if (nfc === nome && nomes.indexOf(n) < 0) nomes.push(n);
      if (x.fotos && CAD_FOTO.test(nfc)) (tem[nfc] = tem[nfc] || []).push(f);
    }
  });
  return { pasta: L.length ? L[0].getId() : '', nomes: nomes, faltam: !!x.fotos && !x.fotos.every(function (f) { return avTem(tem, f.nome) && tem[f.nome].some(function (a) { return a.getSize() === f.bytes; }); }) };
}

// só com a trava: { erro } | { iguais: [{ arq, marca }] com o mesmo nome, a comparar, aberta } | { ja: true } | {} (gravado).
// fora = cadOlha; cortadas = marcas das fotos que já foram comparadas e são só o começo da nova
function cadGrava(raiz, id, nome, x, fora, cortadas) {
  const P = cadPastas(raiz, id), acha = function (pasta, n) { const it = vivos(pasta.getFilesByName(n)), L = []; while (it.hasNext()) { const f = it.next(); if (f.getName() === n) L.push(f); } return L; };
  let pasta = P.L[0] || null;
  const propostas = [];
  P.L.forEach(function (p, i) { acha(p, CAD_PROPOSTA).forEach(function (f) { const s = f.getBlob().getDataAsString(); propostas.push({ arq: f, daqui: i === 0, texto: s, ok: !!cadLe(s, id) }); }); });
  const usados = [], poeCortado = function (arq, antes, depois) {   // sem repetir nome que já está na pasta
    let quando = Date.now(), novo = '';
    do { novo = antes + new Date(quando).toISOString().replace(/\D/g, '').slice(0, 14) + depois; quando += 1000; } while (usados.indexOf(novo) >= 0 || acha(pasta, novo).length);
    arq.setName(novo);
    usados.push(novo);
  };
  const fechada = propostas.some(function (p) { return p.ok; });
  if (x.fotos) {
    if (fechada) return propostas.some(function (p) { return p.texto === x.texto; }) ? { ja: true } : { erro: 'cadastro: arquivo já existe com outro conteúdo' };
    if (fora.faltam) return { erro: 'cadastro: faltam fotos' };
    if (fora.pasta !== (pasta ? pasta.getId() : '')) throw new Error('A pasta do Cadastro mudou durante a conferência');   // conferiu as fotos de outra
    propostas.forEach(function (p) { if (p.daqui) poeCortado(p.arq, 'proposta.cortado-', '.json'); });
  } else {
    const iguais = [];
    (fechada ? P.L : P.L.slice(0, 1)).forEach(function (p) {
      fora.nomes.forEach(function (n) { acha(p, n).forEach(function (f) { iguais.push({ arq: f, marca: [f.getId(), f.getSize(), f.getLastUpdated().getTime()].join('|') }); }); });
    });
    if (iguais.length && (fechada || !iguais.every(function (f) { return cortadas.indexOf(f.marca) >= 0; }))) return { iguais: iguais, aberta: !fechada };
    if (fechada) return { erro: 'cadastro: pasta fechada' };
    iguais.forEach(function (f) { poeCortado(f.arq, nome + '.cortada-', ''); });
  }
  pasta = pasta || (P.cads[0] || raiz.createFolder(CAD_PASTA)).createFolder(id);
  const novo = x.fotos ? pasta.createFile(nome, x.texto, 'application/json') : pasta.createFile(x.blob);
  if (!novo || novo.getSize() !== x.tamanho) throw new Error('Arquivo do Cadastro sem confirmação de tamanho');   // não apaga: o reenvio troca o nome do cortado
  return {};
}

/* ---- v8 · avisos do Linha ----
 * Checklist/avisos.json (configuração publicada pelo celular ADM) e Checklist/avisos/: inscricoes.json, contatos.json e envios-<dia>.json.
 * { token, acao, aparelho, porId, enviadoEm, av: { … } }; avisoNovos dispensa o token e usa a chave da inscrição. Só estas ações abrem os arquivos:
 * listar, ler e o POST comum são recusados ali até com o TOKEN. Arquivo ilegível nunca é recriado por cima, nem o da configuração.
 * Endereço de inscrição não aparece em resposta, nem dentro de texto de erro. */
const AV_CONFIG = 'avisos.json', AV_PASTA = 'avisos', AV_INSCRICOES = 'inscricoes.json', AV_CONTATOS = 'contatos.json';
const AV_DIAS_CONTATO = 30, AV_MAX_INSCRICOES = 1000;
const AV_SERVICOS = ['fcm.googleapis.com', '*.push.apple.com', 'updates.push.services.mozilla.com', '*.notify.windows.com'];
// o que avisoNovos devolve de dados em cada evento: números e o nome do checklist, nunca nome de pessoa
const AV_RESULTADO = ['feitos', 'nok', 'na', 'faltas'], AV_NOME = 60;
const AV_DADOS = { man: ['fechar', 'falta', 'rotina', 'h'], chkEnviado: ['id', 'nome', 'dia', 'turno', 'prazo'], chkConcluido: ['id', 'nome', 'sit'].concat(AV_RESULTADO), chkPrazo: ['id', 'nome', 'sit', 'prazo'].concat(AV_RESULTADO), turnoFechado: ['dia', 'turno'], aberto12h: ['abertos', 'seus'], versao: ['versao'], desafioNok: ['id', 'nome', 'desafio'] };

function avReservado(sub, nome) {
  const p = partes(sub).map(nomeBase);
  return p[0] === nomeBase(CHK_PASTA) && (p.length === 1 ? nomeBase(nome) : p[1]).indexOf(AV_PASTA) === 0;
}
function avTem(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function avPessoa(id) { return /^[\p{L}\p{N}][^@\p{C}]{0,39}$/u.test(id); }
function avSha(texto) { return hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8)); }

function aviso(d, pastaId, trava, grava, le, par, quem) {
  const agora = new Date().toISOString(), fim = function (o) { return Object.assign({ ok: true }, o, { agora: agora, v: VERSAO }); };
  const novos = d.acao === 'avisoNovos', acoes = { avisoConfig: avisoConfig, avisoInscrever: avisoInscrever, avisoSair: avisoSair, avisoContato: avisoContato };
  if (!novos && !grava) return fim(chkNao(le ? 'leitura-apenas' : 'token'));
  if (!novos && !avTem(acoes, d.acao)) return fim(chkNao('invalido', { campo: 'acao' }));
  if (!chkObj(d.av)) return fim(novos ? chkNao('token') : chkNao('invalido', { campo: 'av' }));
  try {
    const raiz = raizViva(pastaId);
    if (!raiz) return fim(novos ? chkNao('falha', { tentar: true }) : chkNao('pasta-lixeira'));   // sem token não diz o motivo
    return fim((novos ? avisoNovos : acoes[d.acao])({ d: d, p: d.av, agora: agora, raiz: raiz, trava: trava, par: par, quem: quem }));
  } catch (err) {                       // sem o texto do erro: ele pode trazer o endereço da inscrição
    return fim(chkNao(err && err.ocupado ? 'ocupado' : 'falha', { tentar: true }));
  }
}

// Checklist/avisos; null se não existe e não é para criar
function avPasta(c, criar) {
  if (c.av) return c.av;
  const p = chkPasta(c, false, criar), it = p ? vivos(p.getFoldersByName(AV_PASTA)) : null;
  c.av = it && it.hasNext() ? it.next() : criar ? p.createFolder(AV_PASTA) : null;   // uma procura por pedido
  return c.av;
}
// { doc } com itens, vazio se o arquivo ainda não existe | { erro: 'ilegivel' }
function avAbre(c, nome, a) {
  const r = chkAbre(avPasta(c), nome, function (o) { return o.a === a && chkObj(o.itens); });
  return r.erro === 'ausente' ? { doc: { a: a, v: 1, itens: {} } } : r;
}
function avInscricoes(c) { return avAbre(c, AV_INSCRICOES, 'linha-avisos-inscricoes'); }

// um evento da configuração, só com os campos conhecidos; null = inválido. Campo ausente fica ausente: valem os padrões das regras
function avEvento(k, e) {
  const r = {}, liga = k === 'man' ? ['on', 'antes', 'depois'] : ['on'];
  if (!chkObj(e)) return null;
  for (const c of liga) if (e[c] !== undefined) { if (typeof e[c] !== 'boolean') return null; r[c] = e[c]; }
  for (const c of k === 'man' ? ['antesMin', 'depoisMin'] : []) if (e[c] !== undefined) { if (!Number.isInteger(e[c]) || e[c] < 5 || e[c] > 120) return null; r[c] = e[c]; }
  if (e.para !== undefined) {           // já resolvido em IDs pela plataforma
    if (!Array.isArray(e.para) || e.para.length > 2000 || !e.para.every(function (i) { return typeof i === 'string' && avPessoa(i); })) return null;
    r.para = e.para.slice();
  }
  return r;
}
function avJornada(j) {
  const hora = /^([01]?\d|2[0-3]):[0-5]\d$/, dia = /^(\d{4}-\d\d-\d\d)?$/;
  if (!chkObj(j)) return null;
  const r = { c: chkTxt(j.c), i: chkTxt(j.i), f: chkTxt(j.f), de: chkTxt(j.de), ate: chkTxt(j.ate), dias: j.dias == null ? [] : j.dias };
  const ok = r.c && r.c.length <= 20 && hora.test(r.i) && hora.test(r.f) && dia.test(r.de) && dia.test(r.ate) && Array.isArray(r.dias) && r.dias.every(function (n) { return Number.isInteger(n) && n >= 0 && n <= 6; });
  return ok ? r : null;
}
function avFuso(f) {
  if (typeof f !== 'string' || !/^[A-Za-z][A-Za-z0-9_+\-\/]{1,59}$/.test(f)) return false;
  if (typeof Intl === 'undefined') return true;
  try { new Intl.DateTimeFormat('en-US', { timeZone: f }); return true; } catch (x) { return false; }
}
// av: { config: { rev, geradoEm, fuso, jornadas, ev } }, publicado pelo celular ADM junto com o chkCadastro
function avisoConfig(c) {
  const e = c.p.config, ruim = function (campo) { return chkNao('invalido', { campo: campo }); };
  if (!chkObj(e)) return ruim('config');
  if (!Number.isInteger(e.rev) || e.rev < 0) return ruim('rev');
  if (!chkInstante(e.geradoEm) || Date.parse(e.geradoEm) > Date.parse(c.agora) + 864e5) return ruim('geradoEm');
  if (!avFuso(e.fuso)) return ruim('fuso');
  const jornadas = Array.isArray(e.jornadas) && e.jornadas.length <= 500 ? e.jornadas.map(avJornada) : [null];
  if (jornadas.indexOf(null) >= 0) return ruim('jornadas');
  if (!chkObj(e.ev)) return ruim('ev');
  const ev = {};
  for (const k of Object.keys(contratoAvisos().PADRAO)) if (avTem(e.ev, k)) { ev[k] = avEvento(k, e.ev[k]); if (!ev[k]) return ruim('ev'); }
  chkTrava(c);
  const r = chkAbre(chkPasta(c), AV_CONFIG, function (o) { return o.a === 'linha-avisos' && Number.isInteger(o.rev) && chkInstante(o.geradoEm); });
  if (r.erro === 'ilegivel') return chkNao('ilegivel', { arquivo: AV_CONFIG });
  const novo = { a: 'linha-avisos', v: 1, rev: e.rev, geradoEm: e.geradoEm, recebidoEm: c.agora, fuso: e.fuso, jornadas: jornadas, ev: ev };
  if (r.doc) {
    const dif = Date.parse(e.geradoEm) - Date.parse(r.doc.geradoEm);
    if (dif < 0 || (dif === 0 && e.rev < r.doc.rev)) return chkNao('conflito', { rev: r.doc.rev, geradoEm: r.doc.geradoEm });
    if (canon(Object.assign({}, r.doc, { recebidoEm: 0 })) === canon(Object.assign({}, novo, { recebidoEm: 0 }))) return { rev: e.rev, geradoEm: e.geradoEm, repetido: true };
  }
  gravaJson(chkPasta(c, false, true), AV_CONFIG, novo);
  return { rev: e.rev, geradoEm: e.geradoEm };
}

// só https de um serviço de push conhecido, sem porta, usuário nem fragmento (o Apps Script não tem URL)
function avEndereco(s) {
  const m = typeof s === 'string' && s.length <= 2000 ? /^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)\/(?:[A-Za-z0-9_\-.~:\/?=&+,;@!$'()*]|%[0-9A-Fa-f]{2})+$/.exec(s) : null;
  return !!m && AV_SERVICOS.some(function (h) { return h[0] === '*' ? m[1].length > h.length - 1 && m[1].endsWith(h.slice(1)) : m[1] === h; });
}
function avQuem(c) {
  const q = { porId: chkTxt(c.d.porId), aparelho: chkTxt(c.d.aparelho) };
  return !avPessoa(q.porId) ? { erro: 'porId' } : !CHK_COD.test(q.aparelho) ? { erro: 'aparelho' } : q;
}
// av: { endpoint }. A chave só sai aqui; o Drive guarda o resumo dela. Mesmo aparelho ou mesmo endereço troca a inscrição anterior
function avisoInscrever(c) {
  const q = avQuem(c), url = c.p.endpoint;
  if (q.erro) return chkNao('invalido', { campo: q.erro });
  if (!avEndereco(url)) return chkNao('invalido', { campo: 'endpoint' });
  const id = Utilities.getUuid().replace(/-/g, ''), chave = avSha([1, 2, 3, 4].map(function () { return Utilities.getUuid(); }).join(''));
  chkTrava(c);
  const r = avInscricoes(c);
  if (r.erro) return chkNao(r.erro, { arquivo: AV_INSCRICOES });
  const T = r.doc.itens;
  Object.keys(T).forEach(function (k) { if (T[k].aparelho === q.aparelho || T[k].endpoint === url) delete T[k]; });
  if (Object.keys(T).length >= AV_MAX_INSCRICOES) return chkNao('grande');
  T[id] = { porId: q.porId, aparelho: q.aparelho, endpoint: url, chaveHash: avSha(chave), em: c.agora };
  if (c.par) T[id].pub = avPubId(c.par);   // com qual chave pública nasceu: depois da troca, o serviço de push recusa
  if (c.quem) T[id].ac = c.quem.id;        // v9: cancelar o celular tira a inscrição dele
  gravaJson(avPasta(c, true), AV_INSCRICOES, r.doc);
  return { id: id, chave: chave };
}
function avId(v) { return typeof v === 'string' && /^[0-9a-f]{32}$/.test(v); }
// av: { id }
function avisoSair(c) {
  const id = c.p.id;
  if (!avId(id)) return chkNao('invalido', { campo: 'id' });
  chkTrava(c);
  const r = avInscricoes(c);
  if (r.erro) return chkNao(r.erro, { arquivo: AV_INSCRICOES });
  if (!avTem(r.doc.itens, id)) return { id: id, repetido: true };
  delete r.doc.itens[id];
  gravaJson(avPasta(c, true), AV_INSCRICOES, r.doc);
  return { id: id };
}
// av: { fila }: quantos itens o celular ainda tem para enviar. A hora é a do receptor; fila ausente é recusada, porque não saber não é zero
function avisoContato(c) {
  const q = avQuem(c), fila = c.p.fila;
  if (q.erro) return chkNao('invalido', { campo: q.erro });
  if (!Number.isInteger(fila) || fila < 0) return chkNao('invalido', { campo: 'fila' });
  chkTrava(c);
  const r = avAbre(c, AV_CONTATOS, 'linha-avisos-contatos');
  if (r.erro) return chkNao(r.erro, { arquivo: AV_CONTATOS });
  const T = r.doc.itens, lim = new Date(Date.parse(c.agora) - AV_DIAS_CONTATO * 864e5).toISOString();
  if (!avTem(T, q.porId)) T[q.porId] = {};
  T[q.porId][q.aparelho] = { em: c.agora, fila: fila };
  Object.keys(T).forEach(function (p) {
    Object.keys(T[p]).forEach(function (a) { if (String(T[p][a].em) < lim) delete T[p][a]; });
    if (!Object.keys(T[p]).length) delete T[p];
  });
  gravaJson(avPasta(c, true), AV_CONTATOS, r.doc);
  return { fila: fila };
}

// av: { id, chave }, sem token: o service worker consulta ao receber o push. id que não existe e chave errada dão a mesma resposta.
// O que ainda está na fila não aparece
function avisoNovos(c) {
  const id = c.p.id, chave = c.p.chave;
  if (!avId(id) || typeof chave !== 'string' || !/^[0-9a-f]{64}$/.test(chave)) return chkNao('token');
  const r = avInscricoes(c);
  if (r.erro) return chkNao(r.erro);
  const eu = avTem(r.doc.itens, id) ? r.doc.itens[id] : null;
  if (!igualSeguro(avSha(chave), String(eu ? eu.chaveHash : avSha('')))) return chkNao('token');
  const E = avEnvios(c), de = new Date(Date.parse(c.agora) - 864e5).toISOString(), L = [];
  if (E.erro) return chkNao(E.erro);
  for (const e of E.L) {
    Object.keys(e.doc.itens).forEach(function (k) {
      const x = e.doc.itens[k];
      if (!chkObj(x) || x.porId !== eu.porId || x.estado === 'fila' || !(String(x.em) >= de)) return;
      const dados = chkObj(x.dados) ? {} : null;
      if (dados) (avTem(AV_DADOS, x.ev) ? AV_DADOS[x.ev] : []).forEach(function (n) { const v = avTem(x.dados, n) ? x.dados[n] : ''; if (v && ['number', 'string'].indexOf(typeof v) >= 0) dados[n] = n === 'nome' ? avNome(v) : v; });
      L.push({ k: k, ev: chkTxt(x.ev), dados: dados, rota: ['man', 'chk', 'ges'].indexOf(x.rota) >= 0 ? x.rota : '', em: x.em });
    });
  }
  return { mensagens: L.sort(function (a, b) { return a.em < b.em ? -1 : a.em > b.em ? 1 : 0; }) };
}

/* ---- v8 · fila dos avisos e acionador ----
 * Checklist/avisos/envios-<dia>.json: { a, v, dia, itens: { [chave]: { ev, porId, dados, rota, estado: 'fila'|'tentando'|'enviado'|'falhou', em } } }.
 * dia = data UTC de em, o mesmo critério do avisoNovos. A chave é única por evento e pessoa: man|<dia>|<turno>|<porId>|antes ou depois. Quem confere é o
 * arquivo de hoje e o de ontem: um evento não pode ser refeito depois disso.
 * Perder em vez de repetir: 'tentando' é gravado antes do envio e nada volta para 'fila'. A trava nunca fica presa durante o envio de rede. */
const AV_ENVIOS = 'envios-', AV_DIAS_ENVIOS = 7, AV_VALE_MIN = 60;   // o que ficou na fila mais de AV_VALE_MIN não sai mais
const AV_TRAVA_MS = 5000, AV_MINUTOS = 10, AV_ANTES_MIN = 2 * AV_MINUTOS;   // com menos, o "antes" cairia entre duas rodadas

function avEnviosNome(dia) { return AV_ENVIOS + dia + '.json'; }
// os arquivos de ontem e de hoje (UTC): { L: [{ dia, doc, novo }] } | { erro: 'ilegivel' }
function avEnvios(c) {
  const L = [];
  for (const dia of [chkAntes(c.agora, 1), chkAntes(c.agora, 0)]) {
    const r = chkAbre(avPasta(c), avEnviosNome(dia), function (o) { return o.a === 'linha-avisos-envios' && chkObj(o.itens); });
    if (r.erro === 'ilegivel') return { erro: 'ilegivel', arquivo: avEnviosNome(dia) };
    L.push({ dia: dia, mudou: false, doc: r.doc || { a: 'linha-avisos-envios', v: 1, dia: dia, itens: {} } });
  }
  return { L: L };
}
function avEnvio(E, k) { const f = E.L.filter(function (x) { return avTem(x.doc.itens, k); })[0]; return f ? { arq: f, x: f.doc.itens[k] } : null; }
// só com a trava
function avEnviosGrava(c, E) {
  E.L.forEach(function (f) { if (f.mudou) gravaJson(avPasta(c, true), avEnviosNome(f.dia), f.doc); f.mudou = false; });
}
// com a trava: só envios-<dia>.json vencido vai para o lixo
function avLimpa(c) {
  const pasta = avPasta(c);
  if (!pasta) return;
  const it = vivos(pasta.getFiles()), lim = chkAntes(c.agora, AV_DIAS_ENVIOS), velhos = [];
  while (it.hasNext()) { const f = it.next(), m = /^envios-(\d{4}-\d\d-\d\d)\.json$/.exec(f.getName()); if (m && m[1] < lim) velhos.push(f); }
  velhos.forEach(function (f) { f.setTrashed(true); });
}
function avPoe(c, E, msgs) {
  let n = 0;
  msgs.forEach(function (m) {
    if (!/^[A-Za-z]/.test(m.k) || avEnvio(E, m.k)) return;
    E.L[1].doc.itens[m.k] = { ev: m.ev, porId: m.porId, dados: m.dados, rota: m.rota, estado: 'fila', em: c.agora };
    if (m.cobre) E.L[1].doc.itens[m.k].cobre = m.cobre;
    E.L[1].mudou = true; n++;
  });
  return n;
}
// propriedades de serviço, que a rodada já lê sem custo: AVISO_FILA (há aviso na fila; sem ela a rodada parada não abre os envios),
// AVISO_LIMPEZA (dia UTC da última limpeza), AVISO_VERSAO (versão do app já vista) e AVISO_ESTADO (arquivo que parou os lembretes). Falhar aqui não segura o aviso
function avProp(k, v) {
  try { const S = PropertiesService.getScriptProperties(); if (v == null) S.deleteProperty(k); else { const o = {}; o[k] = v; S.setProperties(o, false); } } catch (x) { /* fica para a próxima */ }
}

// AVISO_PARADO: gravada por pararAvisos e apagada por prepararAvisos. Lida na hora, porque o pedido pode ter começado antes
function avParado() { return !!PropertiesService.getScriptProperties().getProperty('AVISO_PARADO'); }

// põe na fila sem enviar; quem chama já está com a trava e depois de soltar chama avisoDespacha(c, []). msgs: [{ k, ev, porId, dados, rota }]
function avisoFila(c, msgs) {
  const E = avEnvios(c);
  if (E.erro) return { novos: 0, erro: E.erro, arquivo: E.arquivo };
  const n = avPoe(c, E, msgs);
  if (n) { avEnviosGrava(c, E); avProp('AVISO_FILA', '1'); }
  return { novos: n };
}
// põe msgs na fila e envia tudo o que está nela. Pega e solta a trava duas vezes: para marcar 'tentando' e para anotar o resultado.
// planos: funções que recebem os envios já com a trava e devolvem os avisos que ainda valem; a que falha fica para a próxima rodada
function avisoDespacha(c, msgs, planos) {
  if (!c.par) return { motivo: 'sem-chave', enviados: 0 };   // antes de marcar: nada se perde
  const trava = function (ms) { try { c.trava.waitLock(ms); } catch (x) { const e = new Error('trava'); e.ocupado = true; throw e; } };
  let itens = {};
  const espera = c.espera || [AV_TRAVA_MS, 20000], vai = [], lim = new Date(Date.parse(c.agora) - AV_VALE_MIN * 6e4).toISOString();
  trava(espera[0]);
  try {
    if (avParado()) return { motivo: 'parado', enviados: 0 };
    const E = avEnvios(c);              // relê com a trava: outra rodada pode ter posto as mesmas chaves
    if (E.erro) return { motivo: E.erro, enviados: 0, arquivo: E.arquivo };
    const ins = avInscricoes(c);
    if (ins.erro) return { motivo: ins.erro, enviados: 0, arquivo: AV_INSCRICOES };
    itens = ins.doc.itens;
    avTiraVelhas(c, ins.doc);
    avPoe(c, E, msgs);
    (planos || []).forEach(function (f) { let L = []; try { L = f(E); } catch (x) { console.warn('Avisos que não puderam ser conferidos. Tenta de novo na próxima rodada.'); } avPoe(c, E, L); });
    E.L.forEach(function (f) {
      Object.keys(f.doc.itens).forEach(function (k) {
        const x = f.doc.itens[k];
        if (!chkObj(x) || x.estado !== 'fila') return;
        x.estado = String(x.em) < lim ? 'falhou' : 'tentando'; f.mudou = true;
        if (x.estado === 'falhou') x.causa = 'tarde';
        if (x.estado === 'tentando') vai.push({ k: k, ev: x.ev, porId: x.porId, dados: x.dados, rota: x.rota });
      });
    });
    avEnviosGrava(c, E);                // se falhar, nada saiu e nada é enviado
    avProp('AVISO_FILA', null);
  } finally { c.trava.releaseLock(); }
  if (!vai.length) return { motivo: 'nada', enviados: 0 };
  const res = avisoEnvia(vai, itens, c.par) || {}, saem = [];
  trava(espera[1]);
  try {
    vai.forEach(function (m) { const r = avTem(res, m.k) && res[m.k]; if (r && r.saem) r.saem.forEach(function (x) { saem.push(x); }); });
    if (saem.length) avSaem(c, saem);
    const E = avEnvios(c);
    if (E.erro) return { motivo: E.erro, enviados: vai.length };
    vai.forEach(function (m) {
      const e = avEnvio(E, m.k), r = avTem(res, m.k) && res[m.k] || {}, s = +r.status || 0;
      if (!e) return;
      e.x.estado = s >= 200 && s < 300 ? 'enviado' : 'falhou'; e.arq.mudou = true;
      if (e.x.estado === 'falhou') e.x.causa = r.causa || avCausa(s);
    });
    avEnviosGrava(c, E);
  } finally { c.trava.releaseLock(); }
  return { motivo: 'enviado', enviados: vai.length };
}
// tira as inscrições feitas com uma chave que já foi trocada. Só com a trava; se não gravar, a próxima tenta de novo
function avTiraVelhas(c, doc) {
  const T = doc.itens, velhas = Object.keys(T).filter(function (id) { return chkObj(T[id]) && T[id].pub && T[id].pub !== avPubId(c.par); });
  velhas.forEach(function (id) { delete T[id]; });
  if (velhas.length) try { gravaJson(avPasta(c, true), AV_INSCRICOES, doc); } catch (x) { /* o envio segue sem elas */ }
}
// tira as inscrições que o serviço de push disse não existir mais. Só com a trava; a que foi refeita nesse meio-tempo tem outro id e fica
function avSaem(c, L) {
  const r = avInscricoes(c);
  if (r.erro) return;
  let mudou = false;
  L.forEach(function (id) { if (avTem(r.doc.itens, id)) { delete r.doc.itens[id]; mudou = true; } });
  if (mudou) gravaJson(avPasta(c, true), AV_INSCRICOES, r.doc);
}

/* ---- v8 · Web Push com VAPID (RFC 8030 e 8292) ----
 * AVISO_PRIV, AVISO_PUB e AVISO_SITE ficam só nas propriedades do script. O pedido vai sem corpo: o serviço de push não vê texto, nome nem ID.
 * Chave privada, JWT e endereço de inscrição não aparecem em registro, resposta, arquivo de envios nem erro. O texto de erro do UrlFetchApp traz a URL: nunca é usado. */
const AV_TTL_S = 1800, AV_JWT_S = 12 * 3600, AV_JWT_CACHE_S = 5 * 3600, AV_LOTE = 50;

// { privada, publica, sub } | null. Só o formato: a conta fica para a hora de assinar
function avPar(props) {
  const p = { privada: String(props.AVISO_PRIV || '').trim(), publica: String(props.AVISO_PUB || '').trim(), sub: String(props.AVISO_SITE || '').trim() };
  return avPrivada(p.privada) && /^B[A-Za-z0-9_-]{86}$/.test(p.publica) && avSite(p.sub) ? p : null;
}
function avPubId(par) { return par.publica.slice(1, 17); }
function avPrivada(s) { return /^[A-Za-z0-9_-]{43}$/.test(s); }
function avSite(s) { return /^https:\/\/[^\s\/]+\.[^\s]+$/.test(s); }
function avCausa(s) { return s === 404 || s === 410 ? 'inscricao' : s === 401 || s === 403 ? 'chave' : s === 429 ? 'limite' : s >= 400 && s < 500 ? 'pedido' : s ? 'servico' : 'rede'; }

// o mesmo JWT serve a todos os aparelhos de um serviço; o guardado de uma chave trocada não serve, porque a pública vai no fim dele
function avJwt(E, origem, par) {
  const k = 'av:jwt:' + origem, serve = function (v) { return typeof v === 'string' && /^vapid t=[\w-]+\.[\w-]+\.[\w-]{86}, k=/.test(v) && v.endsWith(', k=' + par.publica); };
  let v = null;
  try { v = CacheService.getScriptCache().get(k); } catch (x) { v = null; }
  if (serve(v)) return v;
  const agora = Math.floor(Date.now() / 1000);
  v = E.vapid({ aud: origem, sub: par.sub, agora: agora, exp: agora + AV_JWT_S }, { privada: par.privada, publica: par.publica });
  try { CacheService.getScriptCache().put(k, v, AV_JWT_CACHE_S); } catch (x) { /* assina de novo na próxima */ }
  return v;
}
// envio de rede, sempre sem a trava e uma vez só: { [k]: { status, causa, saem: [id da inscrição] } }. Um aparelho que aceitou basta para 'enviado'
function avisoEnvia(msgs, itens, par) {
  const res = {}, lotes = {}, conta = {}, E = contratoES256();
  const anota = function (q, status, causa) {
    const r = res[q.k], ok = status >= 200 && status < 300;
    if (!ok) conta[causa] = (conta[causa] || 0) + 1;
    if (causa === 'inscricao' && status) r.saem.push(q.id);
    if (!(r.status >= 200 && r.status < 300)) { r.status = status; r.causa = ok ? '' : causa; }
  };
  msgs.forEach(function (m) {
    res[m.k] = { status: 0, causa: 'sem-inscricao', saem: [] };
    const topico = E.b64u(avResumo(m.k)).slice(0, 32);
    Object.keys(itens).forEach(function (id) {
      const i = itens[id];
      if (!chkObj(i) || i.porId !== m.porId) return;
      const q = { k: m.k, id: id, url: i.endpoint, topico: topico };
      if (!avEndereco(q.url)) return anota(q, 0, 'inscricao');   // conferido de novo aqui: o arquivo pode ter sido mexido à mão
      const origem = /^https:\/\/[^\/]+/.exec(q.url)[0];
      (lotes[origem] = lotes[origem] || []).push(q);
    });
  });
  Object.keys(lotes).forEach(function (origem) {
    let auth = '';
    try { auth = avJwt(E, origem, par); } catch (x) { lotes[origem].forEach(function (q) { anota(q, 0, 'chave'); }); return; }
    // o que o UrlFetchApp recusa sai antes, um a um: getRequest só monta o pedido, não envia. Assim ele não derruba o lote dos outros
    const bons = lotes[origem].filter(function (q) {
      q.pedido = { method: 'post', headers: { Authorization: auth, TTL: String(AV_TTL_S), Urgency: 'high', Topic: q.topico }, followRedirects: false, muteHttpExceptions: true };
      try { if (typeof UrlFetchApp.getRequest === 'function') UrlFetchApp.getRequest(q.url, q.pedido); return true; } catch (x) { anota(q, 0, 'pedido'); return false; }
    });
    for (let i = 0; i < bons.length; i += AV_LOTE) {
      const L = bons.slice(i, i + AV_LOTE);
      let S = null;
      try {
        S = UrlFetchApp.fetchAll(L.map(function (q) { return Object.assign({ url: q.url }, q.pedido); })).map(function (r) { return r.getResponseCode(); });
      } catch (x) { S = null; }         // não se sabe quais saíram: o lote inteiro conta como falho e não repete
      L.forEach(function (q, n) { const s = S ? S[n] : 0; anota(q, s, avCausa(s)); });
    }
  });
  const falhas = Object.keys(conta).sort().map(function (k) { return k + ' ' + conta[k]; });
  if (falhas.length) console.warn('Avisos que não saíram, por causa: ' + falhas.join(', ') + '.');
  return res;
}
function avResumo(texto) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texto, Utilities.Charset.UTF_8).map(function (b) { return b & 255; }); }

// hora local da planta, em texto, pelo fuso do pacote; nunca pelo fuso do projeto
function avLocal(ms, fuso) { return Utilities.formatDate(new Date(ms), fuso, "yyyy-MM-dd'T'HH:mm"); }
function avHoraItem(v, fuso) { const t = chkTxt(v); return chkInstante(t) ? avLocal(Date.parse(t), fuso) : t.slice(0, 16); }

// a configuração publicada, lida uma vez por rodada ou pedido
function avConfig(c) {
  if (!c.cfg) c.cfg = chkAbre(chkPasta(c), AV_CONFIG, function (o) { return o.a === 'linha-avisos' && avFuso(o.fuso) && Array.isArray(o.jornadas) && chkObj(o.ev); });
  return c.cfg;
}

// lembrete do técnico (man): { msgs } ou { motivo }. Para na primeira resposta que decide, porque roda a cada 10 min. Sem trava
function avPlano(c) {
  const nao = function (motivo, arquivo) { return { motivo: motivo, msgs: [], arquivo: arquivo || '' }; }, li = function (nome) { c.lidos.push(nome); };
  const r = avConfig(c);
  if (r.erro) return r.erro === 'ausente' ? nao('sem-config') : nao(r.erro, AV_CONFIG);   // ainda não publicada: em silêncio
  li(AV_CONFIG);
  const R = contratoAvisos(), fuso = r.doc.fuso, man = Object.assign({}, R.PADRAO.man, r.doc.ev.man), antes = +man.antesMin, agora = avLocal(Date.parse(c.agora), fuso), J = {};
  if (antes < AV_ANTES_MIN) man.antesMin = AV_ANTES_MIN;   // só aqui: dentro do app o aviso continua no minuto configurado
  r.doc.jornadas.map(function (j) { return chkTxt(j && j.c); }).forEach(function (t) {
    const w = t && !avTem(J, t) ? R.janela({ jornadas: r.doc.jornadas, turno: t, agora: agora }) : null, h = w ? R.horarios(w, man).filter(function (f) { return agora >= f.de && agora <= f.ate; })[0] : null;
    if (h) J[t] = { w: w, h: h.h };
  });
  if (!Object.keys(J).length) return nao('fora-de-hora');
  const ins = avInscricoes(c);
  if (ins.erro) return nao(ins.erro, AV_INSCRICOES);
  li(AV_INSCRICOES);
  const inscritos = Object.keys(ins.doc.itens).map(function (k) { return chkTxt(ins.doc.itens[k] && ins.doc.itens[k].porId); });
  if (!inscritos.length) return nao('sem-inscricao');
  const cad = chkGente(c);
  if (cad.erro) return nao(cad.erro === 'ausente' ? 'sem-cadastro' : cad.erro, 'cadastro.json');
  li('cadastro.json');
  const chave = function (g) { const t = J[g.t]; return ['man', t.w.dia, g.t, g.id, t.h].join('|'); };
  let P = cad.doc.gente.filter(function (g) { return chkObj(g) && inscritos.indexOf(g.id) >= 0 && avTem(J, g.t); });
  if (!P.length) return nao('nada');
  const E = avEnvios(c);
  if (E.erro) return nao(E.erro, E.arquivo);
  li(avSemDia(AV_ENVIOS));
  P = P.filter(function (g) { return !avEnvio(E, chave(g)); });
  if (!P.length) return nao('nada');
  const con = avAbre(c, AV_CONTATOS, 'linha-avisos-contatos');
  if (con.erro) return nao(con.erro, AV_CONTATOS);
  li(AV_CONTATOS);
  const I = avItens(c, fuso, P.map(function (g) { return J[g.t].w.ini; }).sort()[0], agora.slice(0, 10));
  if (I.erro) return nao(I.erro, I.arquivo);
  li(avSemDia('equipe/'));
  const msgs = [];
  P.forEach(function (g) {
    const w = J[g.t].w, contato = avContato(con.doc.itens, g.id, w, fuso), a = R.abertos({ itens: I.itens, porId: g.id, janela: w });
    const d = R.decide({ janela: w, man: man, agora: agora, abertos: a, contato: contato, enviados: [] });
    if (!d.enviar) return;
    // sem número quando a conta pode estar incompleta: item sem hora de início, ou celular com item ainda por enviar
    const semHora = I.itens.some(function (x) { return x.k === 'mm' && !x.ini && a.fechar.concat(a.falta).indexOf(x.id) >= 0; });
    let dados = null;
    if (!d.generico && !semHora && !(contato && contato.fila > 0)) { dados = { h: d.h }; ['fechar', 'falta', 'rotina'].forEach(function (k) { if (a[k].length) dados[k] = a[k].length; }); }
    msgs.push({ k: chave(g), ev: 'man', porId: g.id, dados: dados, rota: 'man' });
  });
  return msgs.length ? { msgs: msgs } : nao('nada');
}
// um dia do resumo da equipe, lido uma vez por rodada
function avDia(c, d) {
  if (!c.dias) {
    let pasta = c.raiz;
    for (const n of [PASTA_LEITURA, 'equipe']) { const it = pasta ? vivos(pasta.getFoldersByName(n)) : null; pasta = it && it.hasNext() ? it.next() : null; }
    c.dias = {}; c.equipe = pasta;
  }
  if (!c.dias[d]) c.dias[d] = chkAbre(c.equipe, d + '.json', function (o) { return o.a === 'linha-equipe-dia' && Array.isArray(o.mm) && Array.isArray(o.rt); });
  return c.dias[d];
}
// atendimentos e rotinas do resumo da equipe, no formato das regras, do início do turno (com as 2 h de folga) até hoje
function avItens(c, fuso, ini, hoje) {
  const itens = [], vistos = {};
  // o mesmo atendimento em dois dias (índice da equipe perdido): vale o editado por último
  const poe = function (x, em) { const e = String(em || ''); if (!avTem(vistos, x.id)) { vistos[x.id] = { n: itens.length, em: e }; itens.push(x); } else if (e >= vistos[x.id].em) { itens[vistos[x.id].n] = x; vistos[x.id].em = e; } };
  for (let d = new Date(Date.parse(ini + ':00Z') - 72e5).toISOString().slice(0, 10); d <= hoje; d = new Date(Date.parse(d) + 864e5).toISOString().slice(0, 10)) {
    const r = avDia(c, d);
    if (r.erro === 'ilegivel') return { erro: r.erro, arquivo: 'equipe/' + d + '.json' };
    if (!r.doc) continue;
    r.doc.mm.filter(chkObj).forEach(function (x) {
      poe({ k: 'mm', id: 'mm:' + chkTxt(x.id), tecId: x.tecId, ini: avHoraItem(x.ini, fuso), fim: avHoraItem(x.fim, fuso), sit: x.sit, falta: x._andamento === true, motivoPend: x.motivoPend, continua: chkObj(x._continua) ? x._continua : null }, x._em);
    });
    r.doc.rt.filter(function (x) { return chkObj(x) && Array.isArray(x.l) && x.l.length; }).forEach(function (x) {   // rotina sem atividade não é cobrada
      poe({ k: 'rt', id: 'rt:' + chkTxt(x.id), tecId: x.tecId, d: chkTxt(x.d), fechada: x.fechada === true, criadaEm: avHoraItem(x._criadaEm, fuso) }, x._em);
    });
  }
  return { itens: itens };
}
// soma a fila dos aparelhos que falaram neste turno (com a folga); nenhum = null, que é não saber
function avContato(T, porId, w, fuso) {
  const de = new Date(Date.parse(w.ini + ':00Z') - 72e5).toISOString().slice(0, 16), A = avTem(T, porId) && chkObj(T[porId]) ? T[porId] : {};
  const L = Object.keys(A).map(function (a) { return A[a]; }).filter(function (x) { return chkObj(x) && Number.isInteger(x.fila) && chkInstante(x.em); }).map(function (x) { return { em: avLocal(Date.parse(x.em), fuso), fila: x.fila }; }).filter(function (x) { return x.em >= de; });
  return L.length ? { em: L.map(function (x) { return x.em; }).sort().pop(), fila: L.reduce(function (s, x) { return s + x.fila; }, 0) } : null;
}

/* ---- v8 · avisos do checklist e do turno fechado ----
 * Entram na fila na mesma trava da gravação; o envio é depois de soltá-la. Falha aqui nunca muda a resposta. Quem recebe é a lista publicada em
 * ev.<evento>.para, só quem está no cadastro e nunca o autor. Um aviso por pessoa e chave:
 *   chk|<id>|enviado|<porId>        às pessoas do checklist, ao enviar ou ao serem incluídas depois;
 *   chk|<id>|concluido|<porId>      concluído ou encerrado com falta, com o resultado;
 *   chk|<id>|conferir|<porId>       ninguém do turno pode conferir: pedido à liderança;
 *   chk|<id>|conferir|<n>|<porId>   reaberto e preenchido de novo: outro pedido, um por reabertura (n = 2, 3, …);
 *   chk|<id>|prazo|<prazo>|<porId>  venceu aberto; adiar permite outro, adiantar não. Se só falta conferir, o turno não recebe;
 *   chk|<id>|desafio|<item>|<autor>|<porId>   desafio de qualidade reprovado no celular; desligado por padrão;
 *   turno|<dia>|<turno>|<porId>     na passagem para fechado: um por turno, mesmo com mais de um operador.
 * Outra resposta, conferência feita ou que deixou de valer, resposta atrasada e cancelamento não avisam. */
const AV_JA_MS = 8000;                  // pedido que já demorou isto não envia na hora: fica para a rodada

function avNome(s) { return Array.from(chkTxt(s)).slice(0, AV_NOME).join(''); }
// { fuso, para } se o evento está ligado; senão null
function avLigado(c, ev) {
  const r = avConfig(c), e = r.doc && chkObj(r.doc.ev[ev]) ? r.doc.ev[ev] : {};
  return r.doc && (typeof e.on === 'boolean' ? e.on : contratoAvisos().PADRAO[ev].on) ? { fuso: r.doc.fuso, para: Array.isArray(e.para) ? e.para : [] } : null;
}
function avMsgs(ev, chave, dados, rota, quem, gente, autores) {
  const ids = gente.map(function (g) { return g.id; });
  return quem.filter(function (p) { return ids.indexOf(p) >= 0 && autores.indexOf(p) < 0; }).map(function (p) { return { k: chave + '|' + p, ev: ev, porId: p, dados: dados, rota: rota }; });
}
// o resultado em números; o que é zero não entra
function avResultado(regras, doc, dados) {
  const t = regras.situacao(doc).totais, v = { feitos: t.ok + t.valor, nok: t.nok, na: t.na, faltas: t.falta };
  AV_RESULTADO.forEach(function (k) { if (v[k] > 0) dados[k] = v[k]; });
  return dados;
}
// as pessoas do cadastro; ilegível ou ausente fica no registro, só com o nome do arquivo
function avGente(c) {
  const r = chkGente(c);
  if (r.erro) console.error('Aviso que não entrou na fila. ' + avMotivo(r.erro) + ': ' + CHK_CADASTRO + '.');
  return r.doc ? r.doc.gente : [];
}
// quantas vezes o checklist passou a esperar conferência. Enquanto espera, concluir de novo não grava outro passo: só cresce se uma pergunta nova o reabrir
function avVezConferir(doc) { return doc.passos.filter(function (x) { return x.acao === 'concluir' && x.status === 'aguardando-conferencia'; }).length; }
// com a trava e a gravação já feita. Sem a chave dos avisos, ou com os avisos parados, não lê nada
function avFilaSegura(c, monta) {
  try {
    c.par = c.aviso.props.AVISO_PARADO ? null : avPar(c.aviso.props);
    if (!c.par) return;
    const msgs = monta();
    if (!msgs.length || c.raiz.isTrashed() || avParado()) return;   // de novo: pararAvisos pode ter rodado no meio do pedido
    const r = avisoFila(c, msgs);
    if (r.erro) console.error('Aviso que não entrou na fila. Arquivo ilegível: ' + r.arquivo + '.');
    if (r.novos) c.aviso.c = c;
  } catch (x) { console.warn('Aviso que não entrou na fila. A gravação foi feita.'); }
}
// antes: o documento anterior, ou null no envio. reenvio: a gravação anterior pode ter parado antes da fila; vale enquanto a chave ainda é conferida.
// de: o passo da edição repetida, com quem ela incluiu
function avChkFila(c, antes, doc, gente, porId, reenvio, de) {
  avFilaSegura(c, function () {
    const recente = function (em) { return String(em).slice(0, 10) >= chkAntes(c.agora, 1); }, id = 'chk|' + doc.id + '|', dados = { id: doc.id, nome: avNome(doc.nome) };
    // a conclusão que não chegou à fila só é reposta na primeira hora, como tudo o que espera na fila: religar ou ampliar a lista não avisa um fato antigo
    const nova = function (x) { return !!x && Date.parse(c.agora) - Date.parse(x.recebidoEm) <= AV_VALE_MIN * 6e4; };
    const novas = CHK_ABERTO.indexOf(doc.status) < 0 || (!antes && !recente(doc.recebidoEm)) ? [] : doc.pessoas.filter(function (p) { return !antes || antes.pessoas.indexOf(p) < 0 || (de && recente(de.recebidoEm) && (de.novas || []).indexOf(p) >= 0); });
    const espera = doc.status === 'aguardando-conferencia', fechou = doc.status === 'concluido' || doc.status === 'encerrado-falta';
    const mudou = !!antes && (reenvio ? nova(doc.passos.filter(function (x) { return x.acao === 'concluir' && x.status === doc.status; }).pop()) : antes.status !== doc.status);
    const e = novas.length ? avLigado(c, 'chkEnviado') : null, f = mudou && (fechou || espera) ? avLigado(c, 'chkConcluido') : null;
    if (!e && !(f && f.para.length)) return [];
    const L = gente || avGente(c), vez = espera ? avVezConferir(doc) : 0;
    return (e ? avMsgs('chkEnviado', id + 'enviado', Object.assign({ dia: doc.dia, turno: doc.turno, prazo: avLocal(Date.parse(doc.prazo), e.fuso) }, dados), 'chk', novas, L, [porId]) : [])
      .concat(f ? avMsgs('chkConcluido', id + (fechou ? 'concluido' : vez > 1 ? 'conferir|' + vez : 'conferir'), avResultado(c.regras, doc, Object.assign({ sit: doc.status }, dados)), 'chk', f.para, L, [fechou ? doc.concluidaPorId : doc.preenchidaPorId]) : []);
  });
}
// desafio de qualidade com NOK que vale agora, respondido, resolvido ou chegado depois da conclusão; ids: os eventos deste pedido. Corrigido para OK no mesmo
// pedido não avisa, e o mesmo autor no mesmo desafio avisa uma vez. Sem desafio reprovado, nem a configuração é lida
function avDesafioFila(c, doc, gente, ids) {
  if (doc.status === 'cancelado') return;
  const nome = {}, V = c.regras.vigentes(doc);
  doc.lista.forEach(function (i) { if (i.cat === 'QUA') nome[i.id] = i.o; });
  const R = doc.atrasadas.filter(function (x) { return x.porque === 'concluido'; });
  Object.keys(nome).forEach(function (id) { const v = V[id]; R.push.apply(R, v.resolucao && v.sit !== 'divergente' ? [v.resolucao] : v.respostas); });
  const L = R.filter(function (x) { return x.v === 'nok' && avTem(nome, x.item) && ids.indexOf(x.id) >= 0 && Date.parse(c.agora) - Date.parse(x.recebidoEm) <= AV_VALE_MIN * 6e4; });
  if (!L.length) return;
  avFilaSegura(c, function () {
    const f = avLigado(c, 'desafioNok'), G = f && f.para.length ? gente || avGente(c) : [];
    return L.reduce(function (M, x) {
      return M.concat(G.length ? avMsgs('desafioNok', ['chk', doc.id, 'desafio', x.item, x.porId].join('|'), { id: doc.id, nome: avNome(doc.nome), desafio: avNome(nome[x.item]) }, 'chk', f.para, G, [x.porId]) : []);
    }, []);
  });
}
// turno da Operação que passou a fechado, ou o mesmo pedido de novo: a gravação anterior pode ter parado antes da fila. Turno, ou edição, de antes de ontem
// não avisa: a chave dele não é mais conferida
function avTurnoFila(c, it, pac) {
  avFilaSegura(c, function () {
    const x = pac.mt[0], turno = chkTxt(x.t);
    if (!turno || turno.length > 20 || [it.dia, String(it.editadoEm).slice(0, 10)].some(function (d) { return d < chkAntes(c.agora, 1); }) || it.dia > chkAntes(c.agora, -1)) return [];
    const f = avLigado(c, 'turnoFechado');
    return f && f.para.length ? avMsgs('turnoFechado', ['turno', it.dia, turno].join('|'), { dia: it.dia, turno: turno }, 'ges', f.para, avGente(c), [chkTxt(x.opId), chkTxt(pac.origem && pac.origem.id)]) : [];
  });
}
// checklists que venceram na última hora e continuam abertos: função que monta os avisos com a trava, ou null. O índice escolhe, o documento decide,
// e decide de novo com a trava: quem concluiu nesse meio-tempo não gera "venceu". Falha aqui não segura o resto da rodada
function avPlanoPrazo(c) {
  try {
    const f = avLigado(c, 'chkPrazo'), pasta = f ? chkPasta(c, true) : null, agora = Date.parse(c.agora);
    const venceu = function (o) { const p = Date.parse(o.prazo); return CHK_ABERTO.indexOf(o.status) >= 0 && p <= agora && p > agora - AV_VALE_MIN * 6e4; };
    const I = pasta ? chkAbre(pasta, CHK_INDICE, function (o) { return o.a === 'linha-checklist-indice' && chkObj(o.itens); }).doc : null;
    const le = function (ids) {         // enviado já vencido não avisa
      return ids.map(function (id) { return chkAbreDoc(pasta, id).doc; }).filter(function (o) { return o && venceu(o) && Date.parse(o.recebidoEm) < Date.parse(o.prazo); });
    };
    const D = le((I ? Object.keys(I.itens) : []).filter(function (id) { return chkId(id) && venceu(I.itens[id]); })), gente = D.length ? avGente(c) : [];
    const E0 = gente.length ? avEnvios(c) : null;
    const monta = function (E, docs) {
      const msgs = [];
      docs.forEach(function (doc) {
        const id = 'chk|' + doc.id + '|prazo|', prazo = Date.parse(doc.prazo), quem = (doc.status === 'aberto' ? doc.pessoas : []).concat(f.para);
        // já avisado num prazo mais tarde: adiantar o prazo não avisa de novo
        if (E.L.some(function (x) { return Object.keys(x.doc.itens).some(function (k) { return k.indexOf(id) === 0 && Date.parse(k.slice(id.length).split('|')[0]) > prazo; }); })) return;
        avMsgs('chkPrazo', id + new Date(prazo).toISOString(), avResultado(contratoTurno(), doc, { id: doc.id, nome: avNome(doc.nome), sit: doc.status, prazo: avLocal(prazo, f.fuso) }), 'chk', quem, gente, [])
          .forEach(function (m) { if (!avEnvio(E, m.k)) msgs.push(m); });
      });
      return msgs;
    };
    if (!E0 || E0.erro || !monta(E0, D).length) return null;
    return function (E) { return monta(E, le(D.map(function (o) { return o.id; }))); };
  } catch (x) { console.warn('A conferência dos prazos falhou. Tenta de novo na próxima rodada.'); return null; }
}
/* ---- v8 · atendimento aberto há mais de 12 h e versão nova do app; os dois desligados por padrão ----
 *   aberto12h|<id do primeiro>|<porId>   ao técnico e a ev.aberto12h.para: um aviso por rodada e pessoa, com a quantidade. Os atendimentos dele ficam
 *                                        em cobre: cada um entra uma vez só por pessoa;
 *   versao|<versão>|<porId>              a ev.versao.para, quando <AVISO_SITE>/versao.json traz versão maior que a guardada em AVISO_VERSAO. */
// Só quem começou entre AV_ABERTO_H e AV_ABERTO_ATE horas atrás: são menos de 24 h, então o aviso já dado está sempre no arquivo de hoje ou no de ontem
const AV_ABERTO_H = 12, AV_ABERTO_ATE = 35, AV_VERSAO_MS = 36e5, AV_VERSAO_MAX = 2000;

// função que monta os avisos com a trava, ou null. Falha aqui não segura o resto da rodada
function avPlanoAberto(c) {
  try {
    const f = avLigado(c, 'aberto12h'), h = function (n) { return avLocal(Date.parse(c.agora) - n * 36e5, f.fuso); };
    if (!f) return null;
    const de = h(AV_ABERTO_ATE), ate = h(AV_ABERTO_H), ruim = function (r) { console.error('Atendimentos abertos há mais de ' + AV_ABERTO_H + ' h: ' + avMotivo(r.erro) + ': ' + r.arquivo + '.'); return null; };
    const abertos = function () {
      const I = avItens(c, f.fuso, h(AV_ABERTO_ATE - 2), ate.slice(0, 10));
      if (I.erro) return ruim(I);
      // pendente com motivo já diz por que está aberto: vale como "Continua", como no lembrete
      return I.itens.filter(function (x) {
        return x.k === 'mm' && chkTxt(x.tecId) && /T\d\d:\d\d$/.test(x.ini) && x.ini > de && x.ini < ate && !x.fim && x.sit !== 'cancelada' && !x.continua && !contratoAvisos().motivoPend(x);
      });
    };
    let A = abertos();
    if (!A || !A.length) return null;
    const monta = function (E, gente) {
      const msgs = [], quem = A.map(function (x) { return chkTxt(x.tecId); }).concat(f.para).filter(function (p, i, L) { return L.indexOf(p) === i; });
      quem.forEach(function (p) {
        const ditos = {};
        E.L.forEach(function (d) { Object.keys(d.doc.itens).forEach(function (k) { const m = d.doc.itens[k]; if (chkObj(m) && m.ev === 'aberto12h' && m.porId === p && Array.isArray(m.cobre)) m.cobre.forEach(function (id) { ditos[id] = true; }); }); });
        const novos = A.filter(function (x) { return !avTem(ditos, x.id) && (f.para.indexOf(p) >= 0 || chkTxt(x.tecId) === p); }), seus = novos.filter(function (x) { return chkTxt(x.tecId) === p; }).length;
        if (!novos.length) return;
        const dados = seus ? { abertos: novos.length, seus: seus } : { abertos: novos.length };
        msgs.push({ k: ['aberto12h', novos[0].id, p].join('|'), ev: 'aberto12h', porId: p, dados: dados, rota: seus ? 'man' : 'ges', cobre: novos.map(function (x) { return x.id; }) });
      });
      return gente ? msgs.filter(function (m) { return gente.some(function (g) { return g.id === m.porId; }); }) : msgs;
    };
    const E0 = avEnvios(c), gente = !E0.erro && monta(E0, null).length ? avGente(c) : [];
    if (!gente.length || !monta(E0, gente).length) return null;
    // início corrigido volta à janela dias depois: só agora, que há o que avisar, olha também os envios mais antigos ainda guardados
    const V = [];
    for (let i = 2; i <= AV_DIAS_ENVIOS; i++) {
      const nome = avEnviosNome(chkAntes(c.agora, i)), r = chkAbre(avPasta(c), nome, function (o) { return o.a === 'linha-avisos-envios' && chkObj(o.itens); });
      if (r.erro === 'ilegivel') return ruim({ erro: r.erro, arquivo: nome });   // sem saber o que já foi dito, perder em vez de repetir
      if (r.doc) V.push({ doc: r.doc });
    }
    const todos = function (E) { return { L: V.concat(E.L) }; };
    if (!monta(todos(E0), gente).length) return null;
    // com a trava, relê os atendimentos: o que fechou nesse meio-tempo não avisa. Sem conseguir reler, fica para a próxima rodada
    return function (E) { c.dias = null; A = abertos(); return A ? monta(todos(E), gente) : []; };
  } catch (x) { console.warn('A conferência dos atendimentos abertos falhou. Tenta de novo na próxima rodada.'); return null; }
}

// 1 se a é maior que b, -1 se menor, 0 se igual; null se alguma não é 'n.n.n'
function avCompara(a, b) {
  const n = function (v) { return typeof v === 'string' && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v) ? v.split('.').map(Number) : null; }, x = n(a), y = n(b);
  if (!x || !y) return null;
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1;
  return 0;
}
// a versão publicada, ou '' se não deu para saber. O erro do UrlFetchApp traz o endereço: não é usado
function avVersaoSite(site) {
  const base = site.replace(/[?#].*$/, '').replace(/^(https:\/\/[^\/]+.*)\/[^\/]*\.html?$/i, '$1/').replace(/\/*$/, '/');
  try {
    const r = UrlFetchApp.fetch(base + 'versao.json', { method: 'get', followRedirects: false, muteHttpExceptions: true }), H = r.getHeaders() || {};
    if (r.getResponseCode() !== 200 || Object.keys(H).some(function (k) { return k.toLowerCase() === 'content-length' && +H[k] > AV_VERSAO_MAX; })) return '';
    const s = r.getContentText(), o = s.length <= AV_VERSAO_MAX ? JSON.parse(s) : null;
    return chkObj(o) && avCompara(o.versao, o.versao) === 0 ? o.versao : '';
  } catch (x) { return ''; }
}
// no fim da rodada, para a página fora do ar não segurar os outros avisos. AVISO_VERSAO = { v, em }: a versão guardada e a hora da última consulta, anotada
// antes dela. A versão só troca depois que os avisos entraram na fila. Desligado, a propriedade sai: religar começa de novo, sem avisar
function avVersao(c, props) {
  try {
    const f = avLigado(c, 'versao'), le = function (t) { try { const o = JSON.parse(t || 'null'); return chkObj(o) ? o : {}; } catch (x) { return {}; } };
    const cedo = function (g) { const d = Date.parse(c.agora) - Date.parse(g.em); return d >= 0 && d < AV_VERSAO_MS; };
    const S = PropertiesService.getScriptProperties(), poe = function (v) { S.setProperties({ AVISO_VERSAO: JSON.stringify({ v: v, em: c.agora }) }, false); };
    if (!f || !f.para.length) { if (c.cfg.doc && props.AVISO_VERSAO) avProp('AVISO_VERSAO', null); return; }
    if (cedo(le(props.AVISO_VERSAO))) return;
    let g = null;
    try { c.trava.waitLock(AV_TRAVA_MS); } catch (x) { return; }
    try {
      g = le(S.getProperty('AVISO_VERSAO'));   // outra rodada pode ter consultado agora
      if (cedo(g) || avParado()) return;
      g.v = avCompara(g.v, g.v) === 0 ? g.v : '';
      poe(g.v);
    } finally { c.trava.releaseLock(); }
    const v = avVersaoSite(props.AVISO_SITE.trim());
    if (!v) { console.warn('A versão publicada do Linha não pôde ser lida. Tenta de novo em 1 h.'); return; }
    if (!g.v) return poe(v);
    if (avCompara(v, g.v) !== 1) return;
    const gente = avGente(c);
    if (gente.length && ['enviado', 'nada'].indexOf(avisoDespacha(c, avMsgs('versao', 'versao|' + v, { versao: v }, '', f.para, gente, [])).motivo) >= 0) poe(v);
  } catch (x) { console.warn('A conferência da versão do Linha não terminou. Tenta de novo em 1 h.'); }
}
// logo depois da gravação, sem a trava e com espera curta; o que não sair agora sai na rodada
function avisoJa(av) {
  if (Date.now() - av.inicio > AV_JA_MS) return;
  av.c.espera = [1000, 3000];
  try { avisoDespacha(av.c, []); } catch (x) { /* fica na fila; se já tinha saído, só falta anotar o resultado */ }
}

// 'envios-2026-12-24.json' e 'equipe/2026-12-24.json' sem o dia: outro dia legível mostra que voltou
function avSemDia(nome) { return nome.replace(/\d{4}-\d\d-\d\d\.json$/, ''); }
// arquivo ilegível ou ausente para os lembretes de todos: fica no registro e em AVISO_ESTADO até a rodada conseguir lê-lo. Só motivo, arquivo e hora
function avEstado(props, c, r) {
  let antes = null;
  try { antes = JSON.parse(props.AVISO_ESTADO || 'null'); } catch (x) { antes = null; }
  if (r.arquivo) {
    console.error('avisosRodada: lembretes parados. ' + avMotivo(r.motivo) + ': ' + r.arquivo + '.');
    if (!antes || antes.arquivo !== r.arquivo || antes.motivo !== r.motivo) avProp('AVISO_ESTADO', JSON.stringify({ motivo: r.motivo, arquivo: r.arquivo, desde: c.agora }));
  } else if (props.AVISO_ESTADO && (!antes || c.lidos.indexOf(avSemDia(String(antes.arquivo))) >= 0)) avProp('AVISO_ESTADO', null);
}
function avMotivo(m) { return m === 'ilegivel' ? 'Arquivo ilegível' : 'Arquivo que falta'; }
// uma tentativa por dia; com a trava ocupada, a próxima rodada tenta
function avLimpaDoDia(props, c) {
  const hoje = chkAntes(c.agora, 0);
  if (props.AVISO_LIMPEZA === hoje) return;
  try { c.trava.waitLock(AV_TRAVA_MS); } catch (x) { return; }
  try { avProp('AVISO_LIMPEZA', hoje); avLimpa(c); } catch (x) { console.warn('A limpeza dos envios antigos falhou. Tenta de novo amanhã.'); } finally { c.trava.releaseLock(); }
}

// função do acionador. Não lança erro nem escreve endereço, chave ou pessoa no registro
function avisosRodada() {
  try {
    const props = PropertiesService.getScriptProperties().getProperties(), PASTA_ID = props.PASTA_ID, par = avPar(props);
    if (!PASTA_ID || !PASTA_ID.trim()) return { motivo: 'config', enviados: 0 };
    if (props.AVISO_PARADO) return { motivo: 'parado', enviados: 0 };
    if (!par) { console.error('avisosRodada: falta a chave dos avisos. Rode prepararAvisos.'); return { motivo: 'sem-chave', enviados: 0 }; }
    const raiz = raizViva(PASTA_ID);
    if (!raiz) { console.error('avisosRodada: a pasta do receptor está na lixeira do Drive.'); return { motivo: 'pasta-lixeira', enviados: 0 }; }
    const c = { agora: new Date().toISOString(), raiz: raiz, trava: LockService.getScriptLock(), par: par, lidos: [] };
    let r = null;
    try {
      const p = avPlano(c), L = p.msgs, planos = [avPlanoPrazo(c), avPlanoAberto(c)].filter(Boolean);   // arquivo com problema no lembrete não segura os outros avisos
      r = L.length || planos.length || props.AVISO_FILA ? avisoDespacha(c, L, planos) : { motivo: p.motivo, enviados: 0 };
      avEstado(props, c, p.arquivo ? p : r);
      avVersao(c, props);
    } finally { avLimpaDoDia(props, c); }
    return { motivo: r.motivo, enviados: r.enviados };
  } catch (err) {
    if (err && err.ocupado) return { motivo: 'ocupado', enviados: 0 };
    console.error('avisosRodada: não terminou; a próxima tenta de novo o que não saiu.');
    return { motivo: 'falha', enviados: 0 };
  }
}
function avAcionadores() { return ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'avisosRodada'; }); }
/* Origem da chave: 8 Utilities.getUuid(). Cada UUID v4 tem 122 bits de acaso (976 no total). Dois SHA-256 com começos diferentes dão 64 bytes, dos quais
   ficam 48: 384 bits, mais que os 256 da chave, e os 16 bytes a mais tiram o desvio do resto da divisão (FIPS 186-4, B.4.1). O Google descreve getUuid
   como o UUID.randomUUID do Java, que usa sorteio forte. É a única fonte de acaso do Apps Script: Math.random não serve. */
function avParNovo(E) {
  const U = [];
  for (let i = 0; i < 8; i++) U.push(String(Utilities.getUuid()).toLowerCase());
  if (new Set(U).size < 8 || !U.every(function (u) { return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(u); })) throw new Error('O sorteio do Apps Script não serve para criar a chave dos avisos.');
  return E.chaves(avResumo('1|' + U.join('|')).concat(avResumo('2|' + U.join('|'))).slice(0, 48));
}
// a conta do Apps Script confere? Chave de teste = número 1, sem segredo; a resposta certa foi aceita pelo crypto do Node (receptor-push.test.mjs)
const AV_TESTE = '47H4iK3TWZGq9dCzgSONJVvPNIbNabfNtqgn9GJpdpZ8B7WdzMC54AhWpfvN-4jr5AaV1QiZTDckmlgaf8qnwg';
function avConfere(E) {
  const um = []; for (let i = 0; i < 32; i++) um.push(i === 31 ? 1 : 0);
  if (E.b64u(E.assina(E.utf8('receptor'), E.b64u(um))) !== AV_TESTE) throw new Error('A assinatura de teste não conferiu neste Apps Script. Os avisos não foram ligados.');
}
function avComTrava(faz) {
  const trava = LockService.getScriptLock();
  try { trava.waitLock(20000); } catch (x) { throw new Error('Receptor ocupado. Rode de novo daqui a um minuto.'); }
  try { return faz(PropertiesService.getScriptProperties()); } finally { trava.releaseLock(); }
}

// rodar no editor do Apps Script antes de publicar; rodar de novo não troca a chave nem repete o acionador. O registro não leva chave nem endereço
function prepararAvisos() {
  // o Google para aqui e pede o que falta; sem isso, uma permissão desmarcada só apareceria no primeiro envio. Fora de try: a parada tem de subir
  if (typeof ScriptApp.requireAllScopes !== 'function') throw new Error('Não deu para conferir as permissões neste Apps Script. Os avisos não foram ligados: não publique.');
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  const p = PropertiesService.getScriptProperties().getProperties(), E = contratoES256();
  ['PASTA_ID', 'TOKEN'].forEach(function (k) { if (!p[k] || !p[k].trim()) throw new Error('Falta ' + k + ' nas propriedades do script.'); });
  if (!avSite(String(p.AVISO_SITE || '').trim())) throw new Error('Falta AVISO_SITE nas propriedades do script: o endereço https da página do Linha.');
  const raiz = raizViva(p.PASTA_ID);
  if (!raiz) throw new Error('A pasta do receptor está na lixeira do Drive.');
  avConfere(E);
  const privada = avComTrava(function (S) {
    const q = S.getProperties(), priv = String(q.AVISO_PRIV || '').trim(), pub = String(q.AVISO_PUB || '').trim();
    if (!priv && !pub) { const n = avParNovo(E); S.setProperties({ AVISO_PRIV: n.privada, AVISO_PUB: n.publica }, false); return n.privada; }
    let certa = '';
    try { certa = avPrivada(priv) ? E.publica(priv) : ''; } catch (x) { certa = ''; }
    // chave nova invalidaria todas as inscrições: nunca é criada aqui por cima de uma que existe
    if (!certa || (pub && pub !== certa)) throw new Error('AVISO_PRIV e AVISO_PUB não combinam. Volte os valores antigos. Se eles se perderam, use trocarChaveAvisos.');
    if (!pub) S.setProperties({ AVISO_PUB: certa }, false);
    return priv;
  });
  const t0 = Date.now(), vezes = 3;
  for (let i = 0; i < vezes; i++) E.assina(E.utf8('teste ' + i), privada);
  const ms = Math.round((Date.now() - t0) / vezes), L = avAcionadores(), cfg = chkAbre(chkPasta({ raiz: raiz }), AV_CONFIG, function (o) { return o.a === 'linha-avisos' && avFuso(o.fuso); });
  L.slice(1).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  if (!L.length) ScriptApp.newTrigger('avisosRodada').timeBased().everyMinutes(AV_MINUTOS).create();
  PropertiesService.getScriptProperties().deleteProperty('AVISO_PARADO');
  console.log('Avisos prontos. Assinatura: ' + ms + ' ms cada. Acionador: a cada ' + AV_MINUTOS + ' min. Fuso: ' + (cfg.doc ? cfg.doc.fuso : cfg.erro === 'ausente' ? 'ainda não publicado pelo celular ADM' : 'arquivo avisos.json ilegível') + '.');
  let e = null;
  try { e = JSON.parse(p.AVISO_ESTADO || 'null'); } catch (x) { e = null; }
  if (e) console.warn('Atenção: os lembretes pararam em ' + e.desde + '. ' + avMotivo(e.motivo) + ': ' + e.arquivo + '. O que fazer está no LEIAME.');
  if (!(e && e.arquivo === CHK_CADASTRO) && chkGente({ raiz: raiz }).erro === 'ilegivel') console.warn('Atenção: ninguém recebe aviso do checklist nem do turno. Arquivo ilegível: ' + CHK_CADASTRO + '. O que fazer está no LEIAME.');
}
// só quando a chave se perdeu ou vazou. Exige a propriedade AVISO_TROCAR = SIM, que vale uma vez, para não ser rodada por engano no editor
function trocarChaveAvisos() {
  const E = contratoES256();
  avComTrava(function (S) {
    if (S.getProperties().AVISO_TROCAR !== 'SIM') throw new Error('Nada foi trocado. Para trocar, crie a propriedade AVISO_TROCAR com o valor SIM e rode de novo. Depois disso, todos os celulares param de receber até ligarem os avisos outra vez.');
    avConfere(E);
    const n = avParNovo(E);
    S.deleteProperty('AVISO_TROCAR');    // antes da troca: se parar no meio, rodar de novo não troca outra vez
    S.setProperties({ AVISO_PRIV: n.privada, AVISO_PUB: n.publica }, false);
  });
  console.log('Chave trocada. Agora todos os celulares precisam ligar os avisos de novo.');
}
// para todos os avisos, também os do checklist e do turno, com a versão 8 publicada: nada entra na fila e nada sai até prepararAvisos rodar de novo.
// A chave e as inscrições ficam. Tira os envios com mais de 7 dias; os mais novos ficam, para nada repetir se os avisos voltarem
function pararAvisos() {
  const agora = new Date().toISOString();
  try { PropertiesService.getScriptProperties().setProperties({ AVISO_PARADO: agora }, false); } catch (x) { throw new Error('Os avisos não pararam. Rode pararAvisos de novo.'); }
  try { avAcionadores().forEach(function (t) { ScriptApp.deleteTrigger(t); }); } catch (x) { console.warn('O acionador não foi tirado, mas não envia mais nada. Rode pararAvisos de novo.'); }
  try {
    avComTrava(function (S) { const id = S.getProperties().PASTA_ID, raiz = id ? raizViva(id) : null; if (raiz) avLimpa({ agora: agora, raiz: raiz }); });
  } catch (x) { console.warn('Os envios antigos não foram apagados. Rode pararAvisos de novo mais tarde.'); }
  console.log('Avisos parados.');
}

/* ---- v9 · convite, chave por celular e senha ----
 * Um registro por convite: nasce como convite e vira o celular na ativação. Fica nas Propriedades do script, não no Drive: quem abre a pasta não vê
 * nem muda quem tem acesso. São 16 gavetas, ACESSO_0 a ACESSO_f, pelo começo do id: uma propriedade aceita 9 KB, e com dezenas delas a tela do
 * Apps Script deixa de editar as outras. Gravar uma gaveta é tudo ou nada. De código, chave e senha só se guarda o resumo (HMAC com ACESSO_SEGREDO).
 * A chave sai da conta segredo + convite + pedido: repetir o mesmo pedido devolve a mesma chave sem guardá-la.
 * ACESSO_USO = último dia de uso de cada um, à parte e sem trava, para nunca desfazer um cancelamento. */
const AC_MARCA = 'vk1.', AC_ID = /^[0-9a-f]{32}$/, AC_SEM_CHAVE = ['acessoAtivar', 'avisoNovos'];   // estas não olham o token
const AC_DIAS = 7, AC_ERROS = 5, AC_ESPERA_MIN = 5, AC_GUARDA = 90, AC_MAX = 240;   // validade do convite, erros até bloquear, minutos da senha bloqueada, dias do cancelado ou vencido na lista, registros
const AC_BYTES = 9 * 1024 - 16;         // uma propriedade aceita 9 KB, com o nome
const AC_GAVETAS = '0123456789abcdef'.split(''), AC_ADM = ['acessoConvidar', 'acessoListar', 'acessoCancelar'];

function acSegredo(props) { const s = String(props.ACESSO_SEGREDO || '').trim(); return /^[0-9a-f]{64}$/.test(s) ? s : ''; }
function acResumo(seg, tipo, id, valor) { return hmacHex(tipo + '|' + id + '|' + valor, seg).slice(0, 32); }   // 128 bits
function acSorteio() {
  const U = [1, 2, 3, 4].map(function () { return String(Utilities.getUuid()).toLowerCase(); });
  if (new Set(U).size < 4) throw new Error('O sorteio do Apps Script não serve para o acesso.');
  return avSha(U.join('|'));
}
// uma gaveta { id: registro }; null = ilegível, e aí ninguém grava por cima
function acGaveta(T, g) { try { const o = JSON.parse(T['ACESSO_' + g] || '{}'); return chkObj(o) ? o : null; } catch (x) { return null; } }
function acLe(T, id) { const o = acGaveta(T, id[0]); if (!o) throw new Error('Gaveta ilegível'); return avTem(o, id) && chkObj(o[id]) ? o[id] : null; }
function acTudo(T) { const L = []; AC_GAVETAS.forEach(function (g) { const o = acGaveta(T, g) || {}; Object.keys(o).forEach(function (id) { if (AC_ID.test(id) && chkObj(o[id])) L.push({ id: id, r: o[id] }); }); }); return L; }
// com a trava: regs = { id: registro, ou null para tirar }. T acompanha o que foi gravado
function acGrava(S, T, regs) {
  const novo = {};
  Object.keys(regs).forEach(function (id) {
    const k = 'ACESSO_' + id[0], o = acGaveta(avTem(novo, k) ? novo : T, id[0]);
    if (!o) throw new Error('Gaveta ilegível');
    if (regs[id]) o[id] = regs[id]; else delete o[id];
    novo[k] = JSON.stringify(o);
    if (utf8(k + novo[k]) > AC_BYTES) throw Object.assign(new Error('Gaveta cheia'), { grande: true });
  });
  if (Object.keys(novo).length) { S.setProperties(novo, false); Object.assign(T, novo); }
}
// bytes do texto em UTF-8, sem montar a lista de bytes
function utf8(s) { let n = s.length; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 127) n += c > 2047 && (c < 0xD800 || c > 0xDFFF) ? 2 : 1; } return n; }
// quanto um registro pode ocupar: já conta o que a ativação e o bloqueio da senha ainda vão acrescentar
function acPeso(id, r) {
  const o = r.fora ? r : Object.assign({}, r, { se: 0, sb: '0'.repeat(24), st: '0'.repeat(16) }, r.ativo ? {} : { ativo: '0'.repeat(24), chave: '0'.repeat(32), senha: '0'.repeat(32), aparelho: '0'.repeat(60), rotulo: '€'.repeat(40) });
  return utf8(JSON.stringify(id) + JSON.stringify(o)) + 2;
}
function acVence(r) { return acMais(r.em, AC_DIAS * 864e5); }
function acUsos(T) { try { const o = JSON.parse(T.ACESSO_USO || '{}'); return chkObj(o) ? o : {}; } catch (x) { return {}; } }
function acUso(T, id) { const o = acUsos(T), k = id.slice(0, 12); return avTem(o, k) ? String(o[k]) : ''; }
function acMais(agora, ms) { return new Date(Date.parse(agora) + ms).toISOString(); }

function acEhChave(t) { return typeof t === 'string' && t.indexOf(AC_MARCA) === 0; }
// { id, porId, papel } ou { erro }: token (chave que não existe ou foi cancelada) e preparar (falta ACESSO_SEGREDO: o celular guarda e tenta depois)
function acQuem(props, token, trava) {
  const p = token.split('.'), seg = acSegredo(props), id = p[1] || '';
  if (!seg) return { erro: 'preparar' };
  const certa = p.length === 3 && AC_ID.test(id);
  if (certa && !acGaveta(props, id[0])) return { erro: 'falha', tentar: true };   // não saber não é "chave errada": o celular guarda e tenta depois
  const r = certa ? acLe(props, id) : null;
  if (!r || !r.ativo || !igualSeguro(acResumo(seg, 'chave', id, p[2]), String(r.chave))) return { erro: 'token', motivo: 'chave' };
  if (r.fora) return { erro: 'token', motivo: 'cancelado' };
  const hoje = new Date().toISOString().slice(0, 10), antes = acUso(props, id);
  if (antes !== hoje) {                 // uma vez por dia, com a trava: uma gravação não desfaz a outra. O primeiro uso fecha a repetição da ativação, então ele não pode se perder
    try {
      trava.waitLock(antes ? 2000 : 20000);
      try { const S = PropertiesService.getScriptProperties(), o = acUsos(S.getProperties()); o[id.slice(0, 12)] = hoje; S.setProperties({ ACESSO_USO: JSON.stringify(o) }, false); } finally { trava.releaseLock(); }
    } catch (x) { if (!antes) return { erro: 'ocupado', tentar: true }; }
  }
  return { id: id, porId: r.porId, papel: r.papel };
}
// o que a chave não pode fazer: { erro } ou null. acesso* confere o papel nele mesmo
function acRecusa(quem, d, nova) {
  const porId = chkTxt(d.porId), papel = { erro: 'papel' };
  if (porId && porId !== quem.porId) return { erro: 'outra-pessoa' };
  if (quem.papel === 'adm' || nova === 'acesso' || nova === 'reg') return null;
  if (d.acao === 'listar' || d.acao === 'ler') return leituraLivre(d) ? null : papel;
  if (nova) return nova === 'chk' && d.acao !== 'chkCadastro' || nova === 'aviso' && d.acao !== 'avisoConfig' ? null : papel;
  const p = partes(d.sub), nome = limpa(d.nome, 120, true);   // gravar: o backup na raiz e os arquivos de Técnicos/<pessoa> e Operação/<pessoa>
  if (!p.length) return /^backup-linha-.+\.json$/.test(nome) && d.item == null && d.b64 !== true ? null : papel;
  if (p.length < 2 || [PASTA_PDF, 'Operação'].indexOf(p[0]) < 0) return papel;
  const it = d.item == null ? null : itemOk(d.item), ehItem = /^item-(mm|rt|mt)-/i.test(nome);
  if (it && it.apagado && !ehItem) return papel;
  if (it ? nome !== itemNome(it) || d.b64 === true : ehItem) return { erro: 'item' };   // o nome diz qual é o item: um não pode mexer no outro
  return !it && d.b64 !== true && !acPasta(p[1], quem.porId) ? papel : null;
}
// a pasta é desta pessoa? O Linha usa "<ID> <nome>", com o ID cortado em 20 (itens) ou 28 (PDF)
function acPasta(nome, porId) {
  const id = porId.normalize('NFC').replace(/[^\p{L}\p{N}_.\-]+/gu, '-').replace(/^-+|-+$/g, '');
  return [20, 28, 40].some(function (n) { const x = limpa(id.slice(0, n), 60, false); return !!x && (nome === x || String(nome).indexOf(x + ' ') === 0); });
}

// { token, acao, aparelho, porId, enviadoEm, ac: { … } } → { ok, agora, v, … }
function acesso(d, pastaId, trava, conhecido, quem) {
  const agora = new Date().toISOString(), fim = function (o) { return Object.assign({ ok: true }, o, { agora: agora, v: VERSAO }); };
  const acoes = { acessoAtivar: acAtivar, acessoSenha: acSenha, acessoTrocarSenha: acSenha, acessoConvidar: acConvidar, acessoListar: acListar, acessoCancelar: acCancelar };
  if (d.acao !== 'acessoAtivar' && !quem) return fim(chkNao(conhecido ? 'papel' : 'token'));
  if (!avTem(acoes, d.acao)) return fim(chkNao('invalido', { campo: 'acao' }));
  if (AC_ADM.indexOf(d.acao) >= 0 && quem.papel !== 'adm') return fim(chkNao('papel'));
  if (!chkObj(d.ac)) return fim(chkNao('invalido', { campo: 'ac' }));
  try {
    const S = PropertiesService.getScriptProperties(), T = S.getProperties(), seg = acSegredo(T);
    if (!seg) return fim(chkNao('preparar'));
    return fim(acoes[d.acao]({ d: d, p: d.ac, agora: agora, trava: trava, quem: quem, seg: seg, T: T, S: S, pastaId: pastaId }));
  } catch (err) {                       // sem o texto do erro. Nada confirmado: o celular repete igual
    if (err && err.grande) return fim(chkNao('grande', { max: AC_MAX }));
    return fim(chkNao(err && err.ocupado ? 'ocupado' : 'falha', { tentar: true }));
  }
}
// com a trava, o que valia antes dela é lido de novo
function acTrava(c) { chkTrava(c); c.T = c.S.getProperties(); }

function acFraca(s) { return /^(\d)\1{3}$/.test(s) || '0123456789'.indexOf(s) >= 0 || '9876543210'.indexOf(s) >= 0; }
function acSenhaOk(s, campo) { return typeof s !== 'string' || !/^\d{4}$/.test(s) ? chkNao('invalido', { campo: campo }) : acFraca(s) ? chkNao('senha-fraca') : null; }

// o convite do pedido: pelo id do link ou, no iPhone, pelo ID da pessoa (o mais novo dela que ainda pode ser ativado ou repetido)
function acAcha(c, chave) {
  const p = c.p;
  if (p.convite != null) { const r = acLe(c.T, p.convite); return r ? { id: p.convite, r: r } : null; }
  const lim = acMais(c.agora, -AC_DIAS * 864e5), L = acTudo(c.T)
    .filter(function (x) { return x.r.porId === chkTxt(p.porId) && !x.r.fora && (!x.r.ativo || x.r.ativo >= lim); })
    .sort(function (a, b) { return a.r.em < b.r.em ? 1 : -1; });
  return L.filter(function (x) { return acRepete(c, x, chave(x.id)); })[0] || L[0] || null;
}
// repetição do pedido que já ativou: mesma chave, dentro do prazo e só enquanto o celular não a usou
function acRepete(c, x, chave) {
  return !!x.r.ativo && !acUso(c.T, x.id) && x.r.ativo >= acMais(c.agora, -AC_DIAS * 864e5) && igualSeguro(acResumo(c.seg, 'chave', x.id, chave), String(x.r.chave));
}
// o convite de ADM feito no editor fica na propriedade ACESSO_CONVITE, para copiar; usado, cancelado ou trocado, sai de lá. Falhar aqui não desfaz nada: ele já não vale
function acUsado(T, ids) { const t = String(T.ACESSO_CONVITE || ''); if (ids.some(function (id) { return t.indexOf(id) >= 0; })) avProp('ACESSO_CONVITE'); }
// ac: { convite | porId, codigo, senha, pedido, rotulo }. Link, ID ou código sozinho não basta. A chave só sai aqui
function acAtivar(c) {
  const p = c.p, link = p.convite != null, ruim = function (campo) { return chkNao('invalido', { campo: campo }); };
  if (link ? typeof p.convite !== 'string' || !AC_ID.test(p.convite) : (typeof p.porId !== 'string' || !avPessoa(p.porId.trim()))) return ruim(link ? 'convite' : 'porId');
  if (typeof p.codigo !== 'string' || !/^\d{6}$/.test(p.codigo)) return ruim('codigo');
  if (typeof p.pedido !== 'string' || !/^[A-Za-z0-9_-]{22,64}$/.test(p.pedido)) return ruim('pedido');
  if (!CHK_COD.test(chkTxt(c.d.aparelho))) return ruim('aparelho');
  if (p.rotulo != null && typeof p.rotulo !== 'string') return ruim('rotulo');
  const s = acSenhaOk(p.senha, 'senha'), nada = link ? 'convite-invalido' : 'codigo', via = link ? 'tl' : 'tp';
  if (s) return s;
  const chave = function (id) { return hmacHex('nova|' + id + '|' + p.pedido, c.seg); };
  if (!acAcha(c, chave)) return chkNao(nada);   // sem convite não ocupa a trava
  acTrava(c);
  const x = acAcha(c, chave);
  if (!x) return chkNao(nada);
  const r = x.r, k = chave(x.id), certo = igualSeguro(acResumo(c.seg, 'codigo', x.id, p.codigo), String(r.cod));
  const senha = acResumo(c.seg, 'senha', x.id, p.senha), volta = function (o) { return Object.assign({ chave: AC_MARCA + x.id + '.' + k, id: x.id, porId: r.porId, papel: r.papel, ativadoEm: r.ativo }, o); };
  if (r.fora) return chkNao('convite-cancelado');
  if (certo && acRepete(c, x, k)) {     // a resposta se perdeu; vale a senha deste pedido, que é a última que a pessoa digitou
    if (r.senha !== senha) { Object.assign(r, { senha: senha, se: 0, sb: '' }); const g = {}; g[x.id] = r; acGrava(c.S, c.T, g); }
    return volta({ repetido: true });
  }
  const preso = link ? 'convite-bloqueado' : nada;   // pelo ID a resposta é sempre a mesma: não diz se a pessoa tem convite, nem se o código estava certo
  if (r[via] >= AC_ERROS) return chkNao(preso);
  const grava = {}; grava[x.id] = r;
  if (!certo) { r[via]++; acGrava(c.S, c.T, grava); return r[via] >= AC_ERROS ? chkNao(preso) : chkNao('codigo', link ? { restam: AC_ERROS - r[via] } : {}); }
  if (r.ativo) return chkNao('convite-usado');
  if (acVence(r) <= c.agora) return chkNao('convite-vencido');
  Object.assign(r, { ativo: c.agora, chave: acResumo(c.seg, 'chave', x.id, k), senha: senha, aparelho: chkTxt(c.d.aparelho), rotulo: chkTxt(p.rotulo).replace(/\p{C}/gu, ' ').slice(0, 40) });
  acGrava(c.S, c.T, grava);
  acUsado(c.T, [x.id]);
  return volta();
}

// acessoSenha · ac: { senha }; acessoTrocarSenha · ac: { atual, nova }. 5 erros seguidos bloqueiam por 5 min, também para trocar
function acSenha(c) {
  const troca = c.d.acao === 'acessoTrocarSenha', atual = troca ? c.p.atual : c.p.senha;
  if (typeof atual !== 'string' || !/^\d{4}$/.test(atual)) return chkNao('invalido', { campo: troca ? 'atual' : 'senha' });
  const ruim = troca ? acSenhaOk(c.p.nova, 'nova') : null;
  if (ruim) return ruim;
  acTrava(c);
  const id = c.quem.id, r = acLe(c.T, id), g = {}, preso = function () { return chkNao('senha-bloqueada', { ate: r.sb, faltamS: Math.ceil((Date.parse(r.sb) - Date.parse(c.agora)) / 1000) }); };
  if (!r || r.fora) return chkNao('token', { motivo: 'cancelado' });   // cancelado entre a entrada do pedido e a trava
  if (r.sb && r.sb > c.agora) return preso();
  const certa = igualSeguro(acResumo(c.seg, 'senha', id, atual), String(r.senha)), par = troca ? acResumo(c.seg, 'troca', id, atual + c.p.nova).slice(0, 16) : '';
  g[id] = r;
  if (!certa && !(troca && igualSeguro(par, String(r.st || '')))) {   // troca repetida, com a resposta perdida: só vale o mesmo par, antiga e nova. Um palpite por pedido
    r.se = (r.se || 0) + 1; r.sb = '';
    if (r.se >= AC_ERROS) { r.se = 0; r.sb = acMais(c.agora, AC_ESPERA_MIN * 6e4); }
    acGrava(c.S, c.T, g);
    return r.sb ? preso() : chkNao('senha', { restam: AC_ERROS - r.se });
  }
  const mudou = troca && certa, antes = r.se || r.sb;
  if (mudou) Object.assign(r, { senha: acResumo(c.seg, 'senha', id, c.p.nova), st: par });
  Object.assign(r, { se: 0, sb: '' });
  if (mudou || antes) acGrava(c.S, c.T, g);
  return troca && !certa ? { repetido: true } : {};
}

// com a trava: cria o convite, cancela o que a pessoa tinha pendente e tira da lista o que saiu há mais de AC_GUARDA dias. O código só existe na resposta
function acCria(S, T, seg, agora, porId, papel, por) {
  const regs = {}, tira = function (x, lim) { return (x.r.fora && x.r.fora < lim) || (!x.r.ativo && acVence(x.r) < lim); };
  let L = acTudo(T), trocou = 0;
  const limpa = function (dias) { const lim = acMais(agora, -dias * 864e5); L = L.filter(function (x) { if (tira(x, lim)) regs[x.id] = null; return !tira(x, lim); }); };
  limpa(AC_GUARDA);
  L.forEach(function (x) { const r = x.r; if (r.porId === porId && !r.ativo && !r.fora) { regs[x.id] = Object.assign(r, { fora: agora, foraPor: por }); if (acVence(r) > agora) trocou++; } });
  const reg = { porId: porId, papel: papel, em: agora, por: por, cod: '0'.repeat(32), tl: 0, tp: 0 };
  // o começo do id escolhe a gaveta mais vazia em que o celular ainda cabe depois de ativado; os outros 124 bits são sorteados
  const vaga = function () {
    const peso = {}; AC_GAVETAS.forEach(function (g) { peso[g] = acGaveta(T, g) ? 10 : Infinity; }); L.forEach(function (x) { peso[x.id[0]] += acPeso(x.id, x.r); });
    const g = AC_GAVETAS.slice().sort(function (a, b) { return peso[a] - peso[b]; })[0];
    return L.length < AC_MAX && peso[g] + acPeso('0'.repeat(32), reg) <= AC_BYTES ? g : '';
  };
  const gaveta = vaga() || (limpa(AC_DIAS), vaga());   // cheio: sai antes o cancelado ou vencido há mais de 7 dias
  if (!gaveta) return null;
  const sorte = acSorteio(), id = gaveta + sorte.slice(1, 32), codigo = ('00000' + parseInt(sorte.slice(32, 44), 16) % 1000000).slice(-6);
  regs[id] = Object.assign(reg, { cod: acResumo(seg, 'codigo', id, codigo) });
  acGrava(S, T, regs);
  acUsado(T, Object.keys(regs));
  if (Object.keys(regs).some(function (i) { return !regs[i]; })) {   // tira o último uso de quem saiu da lista
    const usos = acUsos(T), ficam = acTudo(T).map(function (x) { return x.id.slice(0, 12); });
    Object.keys(usos).forEach(function (k) { if (ficam.indexOf(k) < 0) delete usos[k]; });
    avProp('ACESSO_USO', JSON.stringify(usos));
  }
  return { convite: { id: id, porId: porId, papel: papel, venceEm: acVence(reg), codigo: codigo }, trocou: trocou };
}
// ac: { porId, papel: 'pessoa' | 'adm' }
function acConvidar(c) {
  const porId = chkTxt(c.p.porId), papel = c.p.papel == null ? 'pessoa' : c.p.papel;
  if (typeof c.p.porId !== 'string' || !avPessoa(porId)) return chkNao('invalido', { campo: 'porId' });
  if (['pessoa', 'adm'].indexOf(papel) < 0) return chkNao('invalido', { campo: 'papel' });
  acTrava(c);
  return acCria(c.S, c.T, c.seg, c.agora, porId, papel, c.quem.porId) || chkNao('grande', { max: AC_MAX });
}
function acSituacao(r, agora) { return r.fora ? 'cancelado' : r.ativo ? 'ativo' : r.tl >= AC_ERROS || r.tp >= AC_ERROS ? 'bloqueado' : acVence(r) <= agora ? 'vencido' : 'convidado'; }
// ac: {}. Nunca leva código, chave, senha nem resumo
function acListar(c) {
  const L = acTudo(c.T).map(function (x) {
    const r = x.r, id = x.id;
    return { id: id, porId: r.porId, papel: r.papel, sit: acSituacao(r, c.agora), criadoEm: r.em, venceEm: acVence(r), ativadoEm: r.ativo || '', canceladoEm: r.fora || '', ultimoUso: acUso(c.T, id), aparelho: r.aparelho || '', rotulo: r.rotulo || '', este: id === c.quem.id };
  });
  const ruins = AC_GAVETAS.filter(function (g) { return !acGaveta(c.T, g); }).map(function (g) { return 'ACESSO_' + g; });
  return Object.assign({ aparelhos: L.sort(function (a, b) { return String(a.criadoEm) < String(b.criadoEm) ? 1 : -1; }) }, ruins.length ? { ilegiveis: ruins } : {});   // propriedade estragada: a lista está incompleta
}
// ac: { id }: convite pendente ou celular. Os outros não mudam
function acCancelar(c) {
  const id = c.p.id;
  if (typeof id !== 'string' || !AC_ID.test(id)) return chkNao('invalido', { campo: 'id' });
  acTrava(c);
  const r = acLe(c.T, id), g = {}, repetido = !!(r && r.fora);
  if (!r) return chkNao('ausente', { id: id });
  if (!repetido) {
    const outro = acTudo(c.T).some(function (y) { return y.id !== id && y.r.papel === 'adm' && !!y.r.ativo && !y.r.fora; });
    if (r.ativo && r.papel === 'adm' && !outro) return chkNao('ultimo-adm');   // ninguém mais convidaria; só prepararAcesso no editor
    g[id] = Object.assign(r, { fora: c.agora, foraPor: c.quem.porId });
    ['cod', 'senha', 'st', 'se', 'sb'].forEach(function (k) { delete r[k]; });
    try { acGrava(c.S, c.T, g); } catch (x) { if (!x.grande) throw x; g[id] = null; acGrava(c.S, c.T, g); }   // cancelar nunca para por falta de espaço: sai da lista
  }
  acUsado(c.T, [id]);
  let avisos = true;                    // o celular cancelado também para de receber avisos; se falhar, cancelar de novo tenta outra vez
  try {
    c.raiz = raizViva(c.pastaId);
    const I = c.raiz && r.ativo ? avInscricoes(c) : null, M = I && I.doc ? I.doc.itens : {}, sai = Object.keys(M).filter(function (k) { return M[k].ac === id; });
    if (I && I.erro) avisos = false;
    sai.forEach(function (k) { delete M[k]; });
    if (sai.length) gravaJson(avPasta(c, true), AV_INSCRICOES, I.doc);
  } catch (x) { avisos = false; }
  return Object.assign({ id: id, avisos: avisos }, repetido ? { repetido: true } : {});
}

// rodar no editor depois de apagar a propriedade TOKEN: sorteia um novo e grava. Com TOKEN preenchido não faz nada, porque trocar para todos os celulares
// até lerem o QR novo. O valor não vai para o registro: copia-se das propriedades
function criarToken() {
  avComTrava(function (S) {
    const t = S.getProperty('TOKEN');
    if (t && t.trim()) throw new Error('Já existe um TOKEN e ele continua valendo. Para trocar, apague a propriedade TOKEN, salve e rode de novo.');
    S.setProperties({ TOKEN: acSorteio().slice(0, 40) }, false);
  });
  console.log('TOKEN novo criado. Recarregue a página e copie o valor em Configurações do projeto › Propriedades do script.');
}

// rodar no editor antes de publicar: convite de ADM; rodar de novo só faz outro convite de ADM (celular perdido). O convite não vai para o registro de execução: copia-se da propriedade ACESSO_CONVITE.
// Apagar ACESSO_SEGREDO e rodar cancela todos os celulares de uma vez
function prepararAcesso() {
  if (typeof ScriptApp.requireAllScopes !== 'function') throw new Error('Não deu para conferir as permissões neste Apps Script: não publique.');
  ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);   // como em prepararAvisos: o Google pede aqui o que falta
  const r = avComTrava(function (S) {
    const T = S.getProperties(), porId = String(T.ACESSO_ADM || '').trim(), agora = new Date().toISOString();
    if (!avPessoa(porId)) throw new Error('Falta ACESSO_ADM nas propriedades do script: o ID da pessoa ADM no cadastro.');
    let seg = acSegredo(T), cancelados = 0;
    if (!seg && String(T.ACESSO_SEGREDO || '').trim()) throw new Error('ACESSO_SEGREDO foi alterado à mão. Volte o valor antigo. Se ele se perdeu, apague a propriedade e rode de novo: todos os celulares vão precisar de convite novo.');
    if (!seg) {                         // sem o segredo antigo nenhuma chave confere: a lista diz isso
      const g = {};
      acTudo(T).forEach(function (x) { if (!x.r.fora) { g[x.id] = Object.assign(x.r, { fora: agora, foraPor: porId }); cancelados++; } });
      acGrava(S, T, g);
      seg = acSorteio();
      S.setProperties({ ACESSO_SEGREDO: seg }, false);
    }
    const x = acCria(S, T, seg, agora, porId, 'adm', porId);
    if (!x) throw new Error('Há convites demais guardados.');
    const v = x.convite, site = String(T.AVISO_SITE || '').trim();
    S.setProperties({ ACESSO_CONVITE: 'Código: ' + v.codigo + ' · ' + (avSite(site) ? 'Link: ' + site.replace(/#.*$/, '') + '#convite=' + v.id : 'Convite: ' + v.id) }, false);
    return { porId: v.porId, venceEm: v.venceEm, cancelados: cancelados };
  });
  if (r.cancelados) console.warn('Atenção: ' + r.cancelados + ' convite(s) e celular(es) antigos foram cancelados.');
  console.log('Acesso pronto. Convite de ADM para ' + r.porId + ', até ' + r.venceEm.slice(0, 10) + '. Recarregue a página e copie o convite inteiro na propriedade ACESSO_CONVITE. Ela some quando o convite é usado.');
}

/* ---- v9 · registros do celular: parada do operador, decisão do líder, tempo por atividade e pedido do NOK ----
 * Registros/<AAAA-MM-DD>.json, pelo dia que está no id, que nunca muda. Um registro por id, vale o editadoEm mais novo. Arquivo ilegível nunca é recriado. */
const ADM_PASTA = 'ADM', REG_PASTA = 'Registros', REG_MAX = 50;
const REG_ID = /^(par|dec|tmp|ped)-(\d{4})(\d\d)(\d\d)-[a-z0-9]{6,20}$/, REG_TIPOS = { parada: 'par', decisao: 'dec', tempo: 'tmp', pedido: 'ped' };

function regDia(s) { return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && isFinite(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s; }
// { reg, arq } só com os campos conhecidos, ou { erro: campo }
function regLe(x, agora) {
  const r = { v: 1 }, lim = Date.parse(agora) + 864e5;   // relógio mais de um dia adiantado travaria as correções seguintes
  const falta = {}, ruim = function (campo) { falta.campo = falta.campo || campo; };
  const texto = function (k, max, obriga) { const v = x[k] == null ? '' : x[k]; if (typeof v !== 'string' || v.trim().length > max || (obriga && !v.trim())) return ruim(k); r[k] = v.trim(); };
  const hora = function (k, obriga) { const v = x[k] == null ? '' : x[k]; if (v === '' ? obriga : typeof v !== 'string' || !chkInstante(v) || Date.parse(v) > lim) return ruim(k); r[k] = v; };
  const um = function (k, L) { if (L.indexOf(x[k]) < 0) return ruim(k); r[k] = x[k]; };
  const numero = function (k, min, max, inteiro) { const v = x[k] == null ? null : x[k]; if (v !== null && (typeof v !== 'number' || !isFinite(v) || v < min || v > max || (inteiro && !Number.isInteger(v)))) return ruim(k); r[k] = v; };
  const ordem = function (a, b) { if (r[a] && r[b] && Date.parse(r[b]) < Date.parse(r[a])) ruim(b); };
  const logico = function (k) { if (x[k] != null && typeof x[k] !== 'boolean') return ruim(k); if (x[k] === true) r[k] = true; };
  if (+x.v !== 1) ruim('v');
  um('tipo', Object.keys(REG_TIPOS));
  const m = typeof x.id === 'string' ? REG_ID.exec(x.id) : null, arq = m ? m[2] + '-' + m[3] + '-' + m[4] : '';
  if (!m || REG_TIPOS[r.tipo] !== m[1] || !regDia(arq) || Date.parse(arq + 'T00:00:00Z') > lim) ruim('id'); else r.id = x.id;
  if (!regDia(x.dia)) ruim('dia'); else r.dia = x.dia;
  texto('turno', 20, true); texto('porId', 40, true); texto('aparelho', 60, true); hora('criadoEm', true); hora('editadoEm', true); logico('apagado');
  if (r.porId && !avPessoa(r.porId)) ruim('porId');
  if (r.tipo === 'parada') {
    texto('maq', 80, true); um('botao', ['parada', 'manutencao', 'insumo', 'outro']); texto('cod', 40); hora('inicioEm', true); hora('fimEm'); ordem('inicioEm', 'fimEm'); texto('motivo', 120); texto('obs', 300); logico('corrigida');
  } else if (r.tipo === 'decisao') {
    texto('parada', 40, true); um('escolha', ['linha', 'maquina', 'juntar']); texto('causaMaq', 80, r.escolha === 'linha'); texto('juntarA', 80, r.escolha === 'juntar'); texto('obs', 300);
    if (r.parada && (!REG_ID.test(r.parada) || r.id !== 'dec-' + r.parada.slice(4) || r.parada.indexOf('par-') !== 0)) ruim('parada');   // uma decisão por parada
    hora('inicioEm', !!x.fimEm); hora('fimEm', !!x.inicioEm); ordem('inicioEm', 'fimEm');   // hora corrigida pelo líder: as duas ou nenhuma
  } else if (r.tipo === 'tempo' || r.tipo === 'pedido') {
    if (!chkId(x.chk)) ruim('chk'); else r.chk = x.chk;
    texto('item', 70, true);
    if (r.tipo === 'pedido') { um('pede', ['acao', 'os']); texto('equip', 80); texto('texto', 300); } else {
      numero('previstoMin', 0, 1440); numero('realS', 1, 86400, true); hora('inicioEm'); hora('fimEm'); ordem('inicioEm', 'fimEm');   // não medido = null, nunca 0
      const P = x.pausas == null ? [] : x.pausas, certa = function (p) { return chkObj(p) && chkInstante(p.de) && (p.ate == null || p.ate === '' || (chkInstante(p.ate) && Date.parse(p.ate) >= Date.parse(p.de))) && (p.motivo == null || (typeof p.motivo === 'string' && p.motivo.length <= 120)); };
      if (!Array.isArray(P) || P.length > 20 || !P.every(certa)) ruim('pausas'); else r.pausas = P.map(function (p) { return { de: p.de, ate: p.ate || '', motivo: chkTxt(p.motivo) }; });
    }
  }
  return falta.campo ? { erro: falta.campo } : { reg: r, arq: arq };
}

// regEnviar · { token, acao, aparelho, porId, enviadoEm, reg: { registros: [ … ] } }: um resultado por registro; recusado não segura os outros
function registros(d, pastaId, trava, grava, le, quem) {
  const agora = new Date().toISOString(), fim = function (o) { return Object.assign({ ok: true }, o, { agora: agora, v: VERSAO }); };
  if (!grava) return fim(chkNao(le ? 'leitura-apenas' : 'token'));
  if (d.acao === 'regLer') return fim(regLer(d.reg, pastaId));
  if (d.acao !== 'regEnviar') return fim(chkNao('invalido', { campo: 'acao' }));
  const L = chkObj(d.reg) ? d.reg.registros : null, c = { agora: agora, trava: trava }, dif = typeof d.enviadoEm === 'string' && chkInstante(d.enviadoEm) ? Math.round((Date.parse(d.enviadoEm) - Date.parse(agora)) / 6e4) : 0;
  if (!Array.isArray(L) || !L.length || L.length > REG_MAX) return fim(chkNao('invalido', { campo: 'registros', max: REG_MAX }));
  const R = L.map(function (x) {
    const o = { id: chkObj(x) && typeof x.id === 'string' ? x.id.slice(0, 60) : '' }, l = chkObj(x) ? regLe(x, agora) : { erro: 'registro' };
    if (l.erro) o.r = chkNao('invalido', { campo: l.erro }); else if (quem && l.reg.porId !== quem.porId) o.r = chkNao('outra-pessoa'); else { o.reg = l.reg; o.arq = l.arq; if (Math.abs(dif) > 5) o.reg.relogioMin = dif; }   // minutos que o relógio do celular está adiantado (+) ou atrasado (-)
    return o;
  }), dias = Array.from(new Set(R.filter(function (o) { return o.reg; }).map(function (o) { return o.arq; })));
  try {
    if (dias.length) {
      const raiz = raizDrive(pastaId);
      chkTrava(c);
      const pasta = subpasta(raiz, REG_PASTA);
      dias.forEach(function (dia) { regJunta(pasta, dia, R.filter(function (o) { return o.arq === dia; }), agora); });
    }
  } catch (err) {                       // o que já entrou volta como repetido no reenvio
    return fim(err && err.config ? chkNao('config') : chkNao(err && err.ocupado ? 'ocupado' : 'falha', { tentar: true }));
  }
  const de = chkAntes(agora, ADM_DIAS);
  return fim({ resultados: R.map(function (o) { return Object.assign({ id: o.id, ok: true }, o.r, o.arq && o.arq < de && (!o.r || o.r.ok !== false) ? { aviso: 'fora-da-janela' } : {}); }) });   // guardado, mas velho demais para entrar no ADM/tudo.json
}
// regLer · reg: { dia, rev }: só o que entrou depois da rev que o celular tem. Sem trava. rev maior que a do arquivo (recriado) = tudo
function regLer(p, pastaId) {
  const rev = chkObj(p) && p.rev != null ? p.rev : 0;
  if (!chkObj(p)) return chkNao('invalido', { campo: 'reg' });
  if (!regDia(p.dia)) return chkNao('invalido', { campo: 'dia' });
  if (!Number.isInteger(rev) || rev < 0) return chkNao('invalido', { campo: 'rev' });
  try {
    const a = chkAbre(pastaSe(raizDrive(pastaId), REG_PASTA), p.dia + '.json', function (o) { return regArqOk(o, p.dia); });
    if (a.erro === 'ilegivel') return chkNao('ilegivel', { arquivo: REG_PASTA + '/' + p.dia + '.json' });
    const D = a.doc || { rev: 0, itens: {} };
    if (rev && rev === D.rev) return { dia: p.dia, rev: rev, semMudanca: true };
    return { dia: p.dia, rev: D.rev, itens: Object.keys(D.itens).map(function (id) { return D.itens[id]; }).filter(function (x) { return chkObj(x) && (rev > D.rev || x.r > rev); }) };
  } catch (err) { return err && err.config ? chkNao('config') : chkNao('falha', { tentar: true }); }
}
function regArqOk(o, dia) { return chkObj(o) && o.a === 'linha-registros' && o.dia === dia && chkObj(o.itens) && Number.isInteger(o.rev); }
// a hora da edição pelo relógio do servidor: desconta o erro do relógio do celular e nunca passa de quando o Drive recebeu
function regOrdem(x) { return Math.min(Date.parse(x.editadoEm) - (x.relogioMin || 0) * 6e4, Date.parse(x.recebidoEm) || Infinity); }
// a mesma pessoa no mesmo celular: vale só o editadoEm, que sempre cresce (contrato 5.2), mesmo que o relógio tenha sido acertado entre dois envios
function regAntes(a, b) { return a.porId === b.porId && a.aparelho === b.aparelho ? Date.parse(a.editadoEm) < Date.parse(b.editadoEm) : regOrdem(a) < regOrdem(b); }
function regJunta(pasta, dia, L, agora) {
  const nome = dia + '.json', a = chkAbre(pasta, nome, function (o) { return regArqOk(o, dia); });
  if (a.erro === 'ilegivel') { L.forEach(function (o) { o.r = chkNao('ilegivel', { arquivo: REG_PASTA + '/' + nome, tentar: true }); }); return; }
  const D = a.doc || { a: 'linha-registros', v: 1, dia: dia, rev: 0, em: '', itens: {} }, puro = function (x) { return canon(Object.assign({}, x, { recebidoEm: 0, r: 0, relogioMin: 0, outras: 0 })); };
  let mudou = false;
  // versão de outra pessoa ou de outro aparelho que não valeu: fica guardada no registro que valeu
  const guarda = function (reg, x) { const y = Object.assign({}, x); delete y.outras; delete y.r; reg.outras = (reg.outras || []).filter(function (z) { return puro(z) !== puro(y); }).concat(y).slice(-5); };
  L.forEach(function (o) {
    const tem = avTem(D.itens, o.reg.id) ? D.itens[o.reg.id] : null, novo = Object.assign(o.reg, { recebidoEm: agora }), outro = !!tem && (tem.porId !== novo.porId || tem.aparelho !== novo.aparelho);
    if (tem && tem.porId !== novo.porId && novo.tipo !== 'decisao') o.r = chkNao('outra-pessoa');   // a decisão pode ser corrigida por outro líder
    else if (tem && puro(tem) === puro(novo)) o.r = { repetido: true };
    else if (tem && Date.parse(novo.editadoEm) === Date.parse(tem.editadoEm)) o.r = chkNao('conflito');
    else if (tem && (regAntes(novo, tem) || (tem.outras || []).some(function (z) { return puro(z) === puro(novo); }))) {   // já trocada: o reenvio não a faz valer de novo
      o.r = { antigo: true, vale: { porId: tem.porId, editadoEm: tem.editadoEm, recebidoEm: tem.recebidoEm } };
      if (outro && !(tem.outras || []).some(function (z) { return puro(z) === puro(novo); })) { guarda(tem, novo); tem.r = D.rev + 1; mudou = true; }
    } else {
      if (tem && tem.outras) novo.outras = tem.outras;
      if (outro) guarda(novo, tem);
      D.itens[novo.id] = Object.assign(novo, { r: D.rev + 1 }); mudou = true; o.r = {};
    }
  });
  if (mudou) { D.rev++; D.em = agora; gravaJson(pasta, nome, D); }
}

/* ---- v9 · juntar tudo em ADM/tudo.json ----
 * Anda por dia de produção. Cada dia vira ADM/partes/<dia>.json, guardado por arquivo de origem: só o que mudou é lido de novo, e o que ficou ilegível
 * mantém a última leitura boa e aparece em faltou. ADM/partes/indice.json diz de qual versão de cada origem saiu cada dia.
 * ADM_JUNTA (propriedade) = a rodada em andamento e de quem é a vez. Só uma execução junta por vez; se o Google a interromper, a vez vence sozinha e a
 * próxima continua. A trava só fica presa para pegar a vez e para trocar o arquivo final: os celulares continuam enviando. */
const ADM_TUDO = 'tudo.json', ADM_PARCIAL = 'tudo.parcial.json', ADM_PARTES = ADM_PASTA + '/partes', ADM_INDICE = 'indice.json';
const ADM_DIAS = 30, ADM_MAX = 45 * 1024 * 1024;   // dias no arquivo; bytes (o Drive aceita 50 MB por este caminho)
const ADM_FALHAS = 3, ADM_PARTE_MAX = 9.5 * 1024 * 1024;   // falhas seguidas que encerram a rodada; acima disso a parte é gravada inteira, como arquivo novo
const ADM_VEZ_MS = 390000, ADM_VALE_MS = 30 * 6e4;  // a vez passa do limite de 6 min do Google; rodada parada há mais de 30 min recomeça, sem perder os dias prontos
const ADM_PEDIDO = { dias: 20000, monta: 5000 }, ADM_RODADA = { dias: 200000, monta: 240000 };   // até quando começa outro dia e até quando ainda monta o arquivo. O celular desiste aos 40 s

function admProp(T, k) { try { const o = JSON.parse(T[k] || '{}'); return chkObj(o) ? o : {}; } catch (x) { return {}; } }
function admGravaProp(S, k, o) { const g = {}; g[k] = JSON.stringify(o); S.setProperties(g, false); }
function admMarca(f) { return f.getLastUpdated().getTime() + '/' + f.getSize(); }   // muda quando o arquivo muda
// ADM_JUNTA conferida campo a campo: hora impossível (relógio, edição à mão) vale como vazia e não prende a junção
function admLeJunta(T, inicio) {
  const J = admProp(T, 'ADM_JUNTA'), ateQuando = function (v, ms) { return typeof v === 'string' && chkInstante(v) && Date.parse(v) <= inicio + ms ? v : ''; }, n = function (v) { return Number.isInteger(v) && v >= 0 ? v : 0; };
  return { rodada: ateQuando(J.rodada, 6e4), vez: typeof J.vez === 'string' ? J.vez : '', ate: ateQuando(J.ate, ADM_VEZ_MS + 6e4), fim: ateQuando(J.fim, 6e4), feitos: n(J.feitos), total: n(J.total),
    falhas: n(J.falhas), recuos: n(J.recuos), erro: J.erro === 'grande' || J.erro === 'falha' ? J.erro : '', erroEm: ateQuando(J.erroEm, 6e4), espera: ateQuando(J.espera, 25 * 36e5) };
}
// rodada que não tem como terminar: encerra, e o acionador só tenta de novo em 6, 12 e depois 24 h
function admRecua(J, agora, erro) {
  Object.assign(J, { rodada: '', feitos: 0, total: 0, falhas: 0, erro: erro, erroEm: agora, espera: acMais(agora, [6, 12, 24][Math.min(J.recuos, 2)] * 36e5 - 6e5), recuos: J.recuos + 1 });
}
function admHora(v) { return Date.parse(v) || 0; }
// a pasta do caminho, ou null; não cria
function pastaSe(raiz, sub) {
  let p = raiz;
  for (const nome of partes(sub)) { const it = vivos(p.getFoldersByName(nome)); if (!it.hasNext()) return null; p = it.next(); }
  return p;
}
function admVivos(pasta, nome) { const L = [], it = pasta ? vivos(pasta.getFilesByName(nome)) : null; while (it && it.hasNext()) L.push(it.next()); return L; }

// { token, acao, aparelho, porId, enviadoEm, adm: { … } } → { ok, agora, v, … }; só a chave do papel adm
function adm(d, pastaId, trava, conhecido, quem) {
  const inicio = Date.now(), agora = new Date(inicio).toISOString(), fim = function (o) { return Object.assign({ ok: true }, o, { agora: agora, v: VERSAO }); };
  const acoes = { admJuntar: admJuntar, admEstado: admEstado, admPublicar: pubPublica, admAtualizacao: admAtualizacao };
  if (!quem) return fim(chkNao(conhecido ? 'papel' : 'token'));
  if (quem.papel !== 'adm') return fim(chkNao('papel'));
  if (!avTem(acoes, d.acao)) return fim(chkNao('invalido', { campo: 'acao' }));
  if (!chkObj(d.adm)) return fim(chkNao('invalido', { campo: 'adm' }));
  try {
    const S = PropertiesService.getScriptProperties();
    return fim(acoes[d.acao]({ d: d, p: d.adm, agora: agora, inicio: inicio, trava: trava, S: S, T: S.getProperties(), raiz: raizDrive(pastaId) }));
  } catch (err) {
    return fim(err && err.config ? chkNao('config') : err && err.grande ? chkNao('grande') : chkNao(err && err.ocupado ? 'ocupado' : 'falha', { tentar: true }));
  }
}

// adm: { rodada }: a da resposta anterior, para saber que aquela terminou. Sem ela, começa ou continua
function admJuntar(c) {
  const r = c.p.rodada == null ? '' : c.p.rodada;
  return r === '' || (typeof r === 'string' && chkInstante(r)) ? admJunta(c, ADM_PEDIDO, r) : chkNao('invalido', { campo: 'rodada' });
}
function admJunta(c, ate, rodada, sozinho) {
  let P = pastaSe(c.raiz, ADM_PARTES);
  const vez = Utilities.getUuid(), acabou = function (J) { return !!rodada && !!J.fim && admHora(J.fim) >= admHora(rodada); };
  if (acabou(admLeJunta(c.T, c.inicio))) return admPronto(P);
  chkTrava(c);
  let J = null;
  try {
    J = admLeJunta(c.S.getProperties(), c.inicio);
    if (J.vez && admHora(J.ate) > c.inicio) return { sit: 'andando', rodada: J.rodada || c.agora, feitos: J.feitos, total: J.total };
    if (J.vez) { J.vez = ''; if (++J.falhas >= ADM_FALHAS) { admRecua(J, c.agora, 'falha'); if (sozinho) admGravaProp(c.S, 'ADM_JUNTA', J); } }   // a execução anterior foi interrompida
    if (sozinho && admHora(J.espera) > c.inicio) return { sit: 'espera', ate: J.espera };
    if (!J.rodada || c.inicio - admHora(J.rodada) > ADM_VALE_MS) Object.assign(J, { rodada: c.agora, feitos: 0, total: 0 });
    Object.assign(J, { vez: vez, ate: acMais(c.agora, ADM_VEZ_MS) });
    if (!P) P = subpasta(c.raiz, ADM_PARTES);
    admGravaProp(c.S, 'ADM_JUNTA', J);
  } finally { c.trava.releaseLock(); }
  let r = null, erro = null;
  try { r = admAnda(c, P, J, ate, vez); } catch (x) { erro = x; }
  Object.assign(J, { vez: '', ate: '' });
  if (r) Object.assign(J, { falhas: 0 }, r.sit === 'pronto' ? { fim: J.rodada, rodada: '', recuos: 0, erro: '', erroEm: '', espera: '' } : {});
  else if (erro.grande || ++J.falhas >= ADM_FALHAS) admRecua(J, c.agora, erro.grande ? 'grande' : 'falha');
  try { if (admMinha(c, vez)) admGravaProp(c.S, 'ADM_JUNTA', J); } catch (x) { /* a vez vence sozinha */ }
  if (erro) throw erro;
  return r;
}
function admMinha(c, vez) { return admProp(c.S.getProperties(), 'ADM_JUNTA').vez === vez; }
function admPronto(P) {
  const I = admIndice(P ? admVivos(P, ADM_INDICE)[0] : null), j = I.junto || {};
  return { sit: 'pronto', geradoEm: j.geradoEm || '', conferidoEm: j.conferidoEm || '', bytes: j.bytes || 0, faltou: (j.faltou || []).length };
}
// índice das partes. Leitura que falha lança: vazio, ele perderia o último envio de quem está parado há mais de 30 dias. Estragado: admAnda refaz
function admIndice(f) {
  const s = f ? f.getBlob().getDataAsString() : '';
  let I = null;
  try { I = s ? JSON.parse(s) : null; } catch (x) { I = null; }
  return chkObj(I) && I.a === 'linha-partes' && ['dias', 'chk', 'envios'].every(function (k) { return chkObj(I[k]); }) ? I : { a: 'linha-partes', v: 1, dias: {}, chk: {}, envios: {}, junto: null, novo: true };
}
function admGrava(c, nome, o) {          // c.arqs: o que já está em ADM/partes, para não procurar de novo
  const s = JSON.stringify(o), bytes = utf8(s), antes = c.arqs[nome];
  if (bytes > ADM_MAX) throw Object.assign(new Error('Parte grande demais'), { grande: true });
  if (bytes <= ADM_PARTE_MAX) { if (antes) antes.setContent(s); else c.arqs[nome] = c.P.createFile(nome, s, 'application/json'); return; }
  const novo = c.P.createFile(Utilities.newBlob(s, 'application/json', nome));
  if (!novo || novo.getSize() !== bytes) throw new Error('Parte sem confirmação de tamanho');
  c.arqs[nome] = novo;
  if (antes) antes.setTrashed(true);
}

function admAnda(c, P, J, ate, vez) {
  c.P = P; c.arqs = {}; c.falhas = 0; c.fora = [];
  const it = vivos(P.getFiles());
  while (it.hasNext()) {                // em dobro (troca que parou no meio): fica o mais novo
    const f = it.next(), n = f.getName(), a = c.arqs[n], velho = a && a.getLastUpdated() >= f.getLastUpdated() ? f : a;
    if (velho !== f) c.arqs[n] = f;
    if (velho) velho.setTrashed(true);
  }
  const I = admIndice(c.arqs[ADM_INDICE]);
  if (I.novo) {                         // o último envio de cada pessoa também está no tudo.json anterior
    delete I.novo;
    const t = chkAbre(pastaSe(c.raiz, ADM_PASTA), ADM_TUDO, function (o) { return o.a === 'linha-tudo' && Array.isArray(o.envios); });
    if (t.doc) t.doc.envios.forEach(function (x) { if (chkObj(x) && avPessoa(x.porId) && chkInstante(x.ultimoEm)) I.envios[x.porId] = x.ultimoEm; });
    else if (c.arqs[ADM_INDICE] || t.erro === 'ilegivel') I.perdeu = true;
  }
  const hoje = chkAntes(c.agora, 0), de = chkAntes(c.agora, ADM_DIAS), F = admFontes(c, I, de, hoje, ate.dias);
  if (!F) { admGrava(c, ADM_INDICE, I); return { sit: 'andando', rodada: J.rodada, feitos: J.feitos || 0, total: J.total || 0 }; }   // só o dia dos checklists já tomou o tempo deste pedido
  const dias = Object.keys(F).sort().reverse(), tentou = {};
  const ass = function (dia) { return F[dia].map(function (x) { return x.id + ' ' + x.em; }).sort().join('|'); };
  const feito = function (dia) { const x = I.dias[dia]; return !!x && !!c.arqs[dia + '.json'] && (x.ass === ass(dia) || x.rodada === J.rodada || tentou[dia] === true); };   // o que mudou depois de lido nesta rodada entra na próxima
  Object.keys(I.dias).forEach(function (dia) { if (!F[dia]) { delete I.dias[dia]; if (c.arqs[dia + '.json']) { c.arqs[dia + '.json'].setTrashed(true); delete c.arqs[dia + '.json']; } } });
  let novos = 0, falta = false;
  const salva = function () { J.feitos = dias.filter(feito).length; J.total = dias.length; admGrava(c, ADM_INDICE, I); };
  try {
    for (const dia of dias) {
      if (feito(dia)) continue;
      if (novos && Date.now() - c.inicio > ate.dias) { falta = true; break; }   // todo pedido anda pelo menos um dia
      const a = ass(dia), certo = admParte(c, dia, F[dia]).certo;
      I.dias[dia] = certo ? { ass: a, rodada: J.rodada } : { ass: '', rodada: '' };   // leitura que falhou: o próximo pedido tenta de novo
      tentou[dia] = true;
      if (++novos % 5 === 0) salva();
    }
  } catch (x) { if (novos) try { salva(); } catch (y) { /* os dias são lidos de novo */ } throw x; }
  if (novos) salva();
  if (falta || (novos && Date.now() - c.inicio > ate.monta)) return { sit: 'andando', rodada: J.rodada, feitos: J.feitos, total: J.total };
  return admMonta(c, I, F, J, de, hoje, vez);
}

// { dia: [{ id, arquivo, f, em, k }] }: o que existe para juntar. k: 'eq' (resumo da equipe), 'reg' (registros) ou 'chk' (checklist do turno)
// null = passou de max ms lendo checklists de dia desconhecido; o que já se sabe fica em I.chk
function admFontes(c, I, de, ate, max) {
  const F = {}, poe = function (dia, k, arquivo, f) { if (dia < de || dia > ate) return; if (!F[dia]) F[dia] = []; F[dia].push({ id: f.getId(), arquivo: arquivo, f: f, em: admMarca(f), k: k }); };
  [['eq', PASTA_EQUIPE], ['reg', REG_PASTA]].forEach(function (q) {
    const p = pastaSe(c.raiz, q[1]), it = p ? vivos(p.getFiles(), function (f) { const n = f.getName(), d = n.slice(0, 10); return n === d + '.json' && regDia(d) && d <= ate && (d >= de || f.getLastUpdated().getTime() > Date.parse(d) + (ADM_DIAS + 2) * 864e5); }) : null;
    while (it && it.hasNext()) { const f = it.next(); if (f.getName().slice(0, 10) < de) { if (f.getLastUpdated().getTime() >= Date.parse(de)) c.fora.push({ arquivo: q[1] + '/' + f.getName(), erro: 'fora-da-janela' }); continue; } poe(f.getName().slice(0, 10), q[0], q[1] + '/' + f.getName(), f); }
  });
  const pt = pastaSe(c.raiz, [CHK_PASTA, CHK_TURNO]);
  if (!pt) return F;
  // o checklist pode ser criado até 31 dias antes do dia dele: arquivo parado há mais tempo que isso não interessa
  const lim = Date.parse(de) - 32 * 864e5, X = chkAbre(pt, CHK_INDICE, function (o) { return chkObj(o.itens); }).doc, chk = {};
  const it = vivos(pt.getFiles(), function (f) { const n = f.getName(), id = n.replace(/\.json$/, ''); return id !== n && chkId(id) && f.getLastUpdated().getTime() >= lim; });
  while (it.hasNext()) {
    const f = it.next(), id = f.getName().replace(/\.json$/, '');
    let dia = avTem(I.chk, id) ? I.chk[id] : X && avTem(X.itens, id) && chkObj(X.itens[id]) ? X.itens[id].dia : '';   // o dia do checklist não muda
    if (!regDia(dia)) {
      if (Date.now() - c.inicio > max) { Object.assign(I.chk, chk); return null; }
      try { dia = JSON.parse(f.getBlob().getDataAsString()).dia; } catch (x) { dia = ''; }
    }
    if (regDia(dia)) chk[id] = dia; else dia = f.getLastUpdated().toISOString().slice(0, 10);   // ilegível: entra em faltou no dia em que foi gravado
    poe(dia, 'chk', CHK_PASTA + '/' + CHK_TURNO + '/' + id + '.json', f);
  }
  I.chk = chk;
  return F;
}

// lê as origens de um dia que mudaram e grava a parte. certo = false quando alguma leitura falhou (o arquivo pode estar bom)
function admParte(c, dia, L) {
  const nome = dia + '.json', velha = admLeParte(c, dia), D = { a: 'linha-parte', v: 1, dia: dia, em: c.agora, fontes: {} };
  let certo = true;
  L.forEach(function (x) {
    const antes = avTem(velha, x.id) && chkObj(velha[x.id]) ? velha[x.id] : null;
    if (antes && !antes.erro && antes.em === x.em) { D.fontes[x.id] = antes; return; }
    let s = null, o = null;
    try { s = x.f.getBlob().getDataAsString(); } catch (e) { certo = false; if (++c.falhas > 3) throw e; }   // mais que isso é o Drive fora do ar, não um arquivo
    try { o = s === null ? null : JSON.parse(s); } catch (e) { o = null; }
    const y = o ? admSepara(x, o, dia) : null;
    D.fontes[x.id] = y ? Object.assign({ arquivo: x.arquivo, em: x.em }, y) : Object.assign({ em: '' }, antes, { arquivo: x.arquivo, erro: s === null ? 'leitura' : 'ilegivel' });
  });
  admGrava(c, nome, D);
  return { D: D, certo: certo };
}
function admLeParte(c, dia) {
  const f = c.arqs[dia + '.json'];
  let o = null;
  const s = f ? f.getBlob().getDataAsString() : '';   // leitura que falha lança: tratar como vazia perderia a última leitura boa
  try { o = s ? JSON.parse(s) : null; } catch (x) { o = null; }
  return chkObj(o) && o.a === 'linha-parte' && o.dia === dia && chkObj(o.fontes) ? o.fontes : {};
}
// só o que tem o formato certo; ruins = quantos registros ficaram de fora; null = o arquivo não é o esperado
function admSepara(x, o, dia) {
  let ruins = 0;
  const so = function (L, serve) { return (Array.isArray(L) ? L : []).filter(function (y) { if (chkObj(y) && serve(y)) return true; ruins++; return false; }); };
  let r = null;
  if (x.k === 'eq' && chkObj(o) && o.a === 'linha-equipe-dia' && o.dia === dia) {
    r = { gravado: chkInstante(o.em) ? o.em : '' }; ['mt', 'mm', 'rt'].forEach(function (k) { r[k] = so(o[k], function (y) { return chkTxt(y.id) !== ''; }); r[k].forEach(function (y) { delete y._antes; }); });   // _antes só serve à trava do dia
    r.apagados = so(o.apagados, function (y) { return ['mt', 'mm', 'rt'].indexOf(y.k) >= 0 && chkTxt(y.id) !== '' && chkInstante(y.em); });
  } else if (x.k === 'reg' && regArqOk(o, dia)) {
    r = { itens: so(Object.keys(o.itens).map(function (id) { return chkObj(o.itens[id]) && o.itens[id].id === id ? o.itens[id] : null; }), function (y) { const m = REG_ID.exec(y.id); return !!m && avTem(REG_TIPOS, y.tipo) && REG_TIPOS[y.tipo] === m[1] && chkInstante(y.editadoEm); }) };
  } else if (x.k === 'chk' && chkDocOk(o, x.arquivo.slice(x.arquivo.lastIndexOf('/') + 1, -5))) r = { chk: o };
  return r && ruins ? Object.assign(r, { ruins: ruins }) : r;
}

function admMonta(c, I, F, J, de, ate, vez) {
  const M = { mt: new Map(), mm: new Map(), rt: new Map(), reg: new Map(), chk: new Map() }, faltou = c.fora.slice(), fora = new Map(), T = c.S.getProperties(), env = I.envios;
  const poe = function (m, id, n, x) { const a = m.get(id); if (!a || n >= a.n) m.set(id, { n: n, x: x }); };   // um por id: vale o mais novo
  const envio = function (porId, em, max) {   // max: quando o arquivo foi gravado, para o que não tem a hora do servidor
    const p = chkTxt(porId); if (!avPessoa(p) || !chkInstante(em)) return;
    const t = new Date(Math.min(Date.parse(em), max || Infinity, c.inicio)).toISOString(); if (!avTem(env, p) || env[p] < t) env[p] = t;
  };
  if (I.perdeu) faltou.push({ arquivo: ADM_PARTES + '/' + ADM_INDICE, erro: 'ilegivel' });
  delete I.perdeu;
  AC_GAVETAS.forEach(function (g) { if (!acGaveta(T, g)) faltou.push({ arquivo: 'ACESSO_' + g, erro: 'ilegivel' }); });   // os celulares dela não estão em envios
  Object.keys(F).sort().forEach(function (dia) {
    let P = admLeParte(c, dia);
    if (!F[dia].every(function (x) { return avTem(P, x.id); })) { const q = admParte(c, dia, F[dia]); P = q.D.fontes; if (!q.certo) I.dias[dia] = { ass: '', rodada: '' }; }   // parte estragada, ou arquivo novo no meio da rodada
    Object.keys(P).forEach(function (k) {
      const x = P[k];
      if (x.erro) faltou.push({ arquivo: x.arquivo, erro: x.erro });
      if (x.ruins) faltou.push({ arquivo: x.arquivo, erro: 'registro', quantos: x.ruins });
      ['mt', 'mm', 'rt'].forEach(function (q) { (x[q] || []).forEach(function (y) { const rec = y._recebidoEm || x.gravado; poe(M[q], chkTxt(y.id), ordemDe(y._em, rec), y); envio(q === 'mt' ? y.opId : y.tecId, y._recebidoEm || y._em, admHora(rec)); }); });
      (x.apagados || []).forEach(function (y) { poe(fora, y.k + ' ' + y.id, admHora(y.em), { id: chkTxt(y.id), tipo: y.k, editadoEm: y.em, recebidoEm: y.em }); });
      (x.itens || []).forEach(function (y) { poe(M.reg, y.id, regOrdem(y), y); [y].concat(Array.isArray(y.outras) ? y.outras : []).forEach(function (z) { if (chkObj(z)) envio(z.porId, z.recebidoEm); }); });
      if (x.chk) { poe(M.chk, x.chk.id, x.chk.rev, x.chk); envio(x.chk.criadoPorId, x.chk.criadoEm, +String(x.em).split('/')[0]); ['respostas', 'atrasadas', 'resolvidas', 'conferencias', 'passos'].forEach(function (q) { x.chk[q].forEach(function (y) { if (chkObj(y)) envio(y.porId, y.recebidoEm); }); }); }
    });
  });
  const tira = function (m) { return Array.from(m.values()).map(function (y) { return y.x; }); }, R = tira(M.reg), vivosDe = function (t) { return R.filter(function (y) { return y.tipo === t && y.apagado !== true; }); }, solto = {};
  ['tempo', 'pedido'].forEach(function (t) {
    solto[t] = vivosDe(t).filter(function (y) {
      const d = M.chk.has(y.chk) ? M.chk.get(y.chk).x : null, k = t + 's';
      if (!d) return true;
      if (!Array.isArray(d[k])) d[k] = [];
      d[k].push(t === 'tempo' ? y : { item: y.item, tipo: y.pede, porId: y.porId, em: y.criadoEm, id: y.id, equip: y.equip || '', texto: y.texto || '' });
      return false;
    });
  });
  const ativos = acTudo(T).filter(function (x) { return x.r.ativo && !x.r.fora; }), gente = {};
  ativos.forEach(function (x) { const u = acUso(T, x.id); if (!avTem(gente, x.r.porId) || gente[x.r.porId] < u) gente[x.r.porId] = u; });
  const tudo = { a: 'linha-tudo', v: 1, id: 'tudo-' + c.agora.replace(/\D/g, '').slice(0, 14), geradoEm: c.agora, de: de, ate: ate, receptor: VERSAO,
    mt: tira(M.mt), mm: tira(M.mm), rt: tira(M.rt), checklists: tira(M.chk), paradas: vivosDe('parada'), decisoes: vivosDe('decisao'), tempos: solto.tempo, pedidos: solto.pedido,
    apagados: R.filter(function (y) { return y.apagado === true; }).map(function (y) { return { id: y.id, tipo: y.tipo, editadoEm: y.editadoEm, recebidoEm: y.recebidoEm || '' }; }).concat(tira(fora).filter(function (y) { return !M[y.tipo].has(y.id); })),
    envios: Object.keys(gente).sort().map(function (p) { return { porId: p, ultimoEm: avTem(env, p) ? env[p] : '', ultimoUso: gente[p] }; }), faltou: faltou };
  const sig = avSha(JSON.stringify(Object.assign({}, tudo, { id: '', geradoEm: '' }))), A = pastaSe(c.raiz, ADM_PASTA), j = I.junto, ja = admVivos(A, ADM_TUDO), igual = !!j && j.sig === sig && ja.length === 1 && ja[0].getSize() === j.bytes;
  if (igual) j.conferidoEm = c.agora; else {
    const txt = JSON.stringify(tudo), bytes = utf8(txt);
    if (bytes > ADM_MAX) throw Object.assign(new Error('tudo.json grande demais'), { grande: true });
    admTroca(c, A, txt, bytes, vez);
    I.junto = { geradoEm: c.agora, conferidoEm: c.agora, bytes: bytes, faltou: faltou, sig: sig };
  }
  admGrava(c, ADM_INDICE, I);
  return { sit: 'pronto', rodada: J.rodada, geradoEm: I.junto.geradoEm, conferidoEm: c.agora, bytes: I.junto.bytes, faltou: faltou.length, feitos: Object.keys(F).length, total: Object.keys(F).length };
}
// o arquivo novo nasce inteiro com outro nome; com a trava, assume o nome e só depois o anterior sai. Falha em qualquer ponto deixa um tudo.json completo
function admTroca(c, A, txt, bytes, vez) {
  admVivos(A, ADM_PARCIAL).forEach(function (f) { f.setTrashed(true); });
  const novo = A.createFile(Utilities.newBlob(txt, 'application/json', ADM_PARCIAL));
  if (!novo || novo.getSize() !== bytes) throw new Error('tudo.json sem confirmação de tamanho');
  chkTrava(c);
  try {
    if (!admMinha(c, vez)) throw Object.assign(new Error('Outra execução assumiu'), { ocupado: true });
    const velhos = admVivos(A, ADM_TUDO);
    novo.setName(ADM_TUDO);
    velhos.forEach(function (f) { f.setTrashed(true); });
  } finally { c.trava.releaseLock(); }
}

// adm: {}. O que foi junto e publicado por último, e se os acionadores existem (null = sem permissão para ver)
function admEstado(c) {
  const P = pastaSe(c.raiz, ADM_PARTES), I = admIndice(P ? admVivos(P, ADM_INDICE)[0] : null), j = I.junto, J = admLeJunta(c.T, c.inicio), p = pubResumo(pastaSe(c.raiz, ADM_PASTA));
  let L = null;
  try { L = ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction(); }); } catch (x) { L = null; }
  const tem = function (n) { return L ? L.indexOf(n) >= 0 : null; };
  if (p) delete p.a;
  return { junto: j ? { geradoEm: j.geradoEm, conferidoEm: j.conferidoEm, bytes: j.bytes, faltou: j.faltou } : null, andando: J.rodada ? { rodada: J.rodada, feitos: J.feitos, total: J.total } : null, falha: J.erro ? { erro: J.erro, em: J.erroEm, proxima: J.espera } : null, publicado: p, acionadores: { juntar: tem('admRodadaJuntar'), publicar: tem('admRodadaPublicar') } };
}

/* ---- v9 · publicar em Gestao/ o que a plataforma gerou ----
 * ADM/atualizacao*.json: o navegador cria "atualizacao (1).json" ou outro arquivo com o mesmo nome, então todos são olhados e cada parte sai do mais novo.
 * Tudo é conferido antes da primeira gravação. As partes vão primeiro e Gestao/atualizacao.json, com o resumo de cada uma, por último: se parar no meio, o
 * celular vê que não bate e espera, e a próxima rodada termina. A trava solta entre uma parte e outra. ADM_PUBLICA (propriedade) = o que há em cada arquivo já
 * olhado e o retrato da última rodada: arquivo enviado, Gestao/ ou MODELOS_CHAVE diferentes do retrato fazem conferir tudo de novo. Nenhum arquivo enviado é apagado. */
const PUB_NOME = /^(c[oó]pia de |copy of )?atualizacao.*\.json$/i, PUB_INDICE = 'atualizacao.json', PUB_RESUMO = 'publicado.json', PUB_CELULAR = 'atualizacao-celular.json', PUB_MAX = 9.5 * 1024 * 1024, PUB_ARQUIVOS = 30, PUB_TOLERA = 10 * 6e4;
const PUB_PARTES = {
  cadastro: function (o) { return chkObj(o.meta) && (chkObj(o.op) || chkObj(o.man)); },
  dia: function (o) { return regDia(o.dia); },
  modelos: function (o) { return Number.isInteger(o.rev) && chkObj(o.cil) && Array.isArray(o.cil.itens); },
  mapa: function (o) { return Array.isArray(o.pontos) && Array.isArray(o.vb); },
  gestao: function (o) { return Array.isArray(o.dias) && o.dias.length > 0; }
};
function pubEm(nome, o) { return nome === 'cadastro' ? (chkObj(o.meta) ? o.meta.geradoEm : '') : o.geradoEm; }
// data no futuro venceria as correções seguintes até a hora chegar. A recusa fica guardada: o arquivo não passa a valer depois
function pubData(v, agora) { return typeof v === 'string' && chkInstante(v) && Date.parse(v) <= Date.parse(agora) + PUB_TOLERA; }
// '' ou o motivo da recusa
function pubConfere(nome, o, agora) {
  if (!chkObj(o) || o.a !== 'linha-' + nome) return 'formato';
  if (o.v !== 1) return +o.v > 1 ? 'versao' : 'formato';
  if (!PUB_PARTES[nome](o)) return 'formato';
  if ([o, o.meta].some(function (x) { return chkObj(x) && (x.bk != null || x.drivePrivado != null); })) return 'credencial';   // o cadastro do QR privado leva a chave do Drive
  return pubData(pubEm(nome, o), agora) ? '' : 'data';
}
function pubEnvelope(o, agora) {
  if (!chkObj(o) || o.a !== 'linha-atualizacao' || typeof o.id !== 'string' || !o.id.trim() || o.id.length > 60) return 'formato';
  if (o.v !== 1) return +o.v > 1 ? 'versao' : 'formato';
  if (!chkObj(o.partes) || !Object.keys(o.partes).length) return 'formato';
  return pubData(o.geradoEm, agora) ? '' : 'data';
}
function pubResumo(A) { const r = A ? chkAbre(A, PUB_RESUMO, function (o) { return o.a === 'linha-publicado'; }) : {}; return r.doc || null; }

// { nome: marca } dos arquivos de Gestao/, numa listagem só
function pubFoto(G) {
  const o = {}, it = G ? vivos(G.getFiles()) : null;
  while (it && it.hasNext()) { const f = it.next(), n = f.getName(); (o[n] = o[n] || []).push(f.getId() + ' ' + admMarca(f)); }
  Object.keys(o).forEach(function (n) { o[n] = o[n].sort().join('|'); });
  return o;
}
function pubNomes() { return Object.keys(PUB_PARTES).map(function (n) { return n + '.json'; }).concat(PUB_INDICE); }
function pubSig(L, foto, T) { return avSha(JSON.stringify([L.map(function (x) { return x.id + ' ' + x.em; }).sort(), pubNomes().map(function (n) { return foto[n] || ''; }), avSha(String(T.MODELOS_CHAVE || '').trim())])); }

// lê um arquivo enviado: { o } ou { erro }. Uma vez por pedido
function pubAbre(x) {
  if (x.lido) return x.lido;
  let s = null, o = null;
  try { s = x.f.getBlob().getDataAsString(); } catch (e) { return (x.lido = { erro: 'leitura' }); }
  try { o = JSON.parse(s); } catch (e) { o = null; }
  return (x.lido = o === null ? { erro: 'ilegivel' } : { o: o });
}
// o que há nele: { em, g: data, p: { parte: data }, r: { parte: motivo } } ou { em, erro }
function pubOlha(x, agora) {
  const l = pubAbre(x), erro = l.erro || pubEnvelope(l.o, agora), v = { em: x.em, g: '', p: {} };
  if (erro) return { em: x.em, erro: erro };
  v.g = l.o.geradoEm;
  Object.keys(l.o.partes).slice(0, 20).forEach(function (nome) {
    const o = l.o.partes[nome], e = !avTem(PUB_PARTES, nome) ? 'desconhecida' : pubConfere(nome, o, agora) || (utf8(JSON.stringify(o)) > PUB_MAX ? 'grande' : '');
    if (e) { if (!v.r) v.r = {}; v.r[nome.slice(0, 30)] = e; } else v.p[nome] = pubEm(nome, o);
  });
  return v;
}

// c.p = pedido do celular ADM; rodada = acionador, que para cedo se nada mudou
function pubPublica(c, rodada) {
  const A = pastaSe(c.raiz, ADM_PASTA), L = [], it = A ? vivos(A.getFiles(), function (f) { return PUB_NOME.test(f.getName()); }) : null;
  while (it && it.hasNext()) { const f = it.next(); L.push({ id: f.getId(), arquivo: f.getName(), f: f, em: admMarca(f), t: f.getLastUpdated().getTime() }); }
  if (!L.length) return chkNao('ausente', { arquivo: ADM_PASTA + '/' + PUB_INDICE });
  const Q = admProp(c.T, 'ADM_PUBLICA'), vistos = chkObj(Q.vistos) ? Q.vistos : {}, todos = L.sort(function (a, b) { return b.t - a.t; }).slice(), velhos = L.splice(PUB_ARQUIVOS);
  if (rodada === true && Q.sig === pubSig(todos, pubFoto(pastaSe(c.raiz, PASTA_LEITURA)), c.T)) return { nada: true };
  const recusados = [], novos = {};
  let leitura = false;
  L.forEach(function (x) {
    const v = avTem(vistos, x.id) ? vistos[x.id] : null;
    x.v = chkObj(v) && v.em === x.em && (typeof v.erro === 'string' || (chkInstante(v.g) && chkObj(v.p))) ? v : pubOlha(x, c.agora);
    if (x.v.erro === 'leitura') leitura = true; else novos[x.id] = x.v;
    if (x.v.erro) recusados.push({ arquivo: x.arquivo, erro: x.v.erro });
  });
  const guarda = function (foto) { admGravaProp(c.S, 'ADM_PUBLICA', { sig: leitura ? '' : pubSig(todos, foto, c.T), vistos: novos }); };
  const V = L.filter(function (x) { return !x.v.erro; }).sort(function (a, b) { return admHora(b.v.g) - admHora(a.v.g); });   // data igual: o enviado por último
  if (!V.length) {
    if (leitura) throw new Error('Leitura da atualização');
    const p = pubResumo(A) || { a: 'linha-publicado', v: 1, id: '', geradoEm: '', publicadoEm: '', partes: {} };
    if (canon(p.recusados || []) !== canon(recusados)) { chkTrava(c); try { gravaJson(A, PUB_RESUMO, Object.assign(p, { recusados: recusados })); } finally { c.trava.releaseLock(); } }
    guarda(pubFoto(pastaSe(c.raiz, PASTA_LEITURA)));
    return chkNao('invalido', { campo: 'atualizacao', recusados: recusados });
  }
  const plano = {}, recusa = {}, usados = {}, chave = String(c.T.MODELOS_CHAVE || '').trim(), id = pubAbre(V[0]);
  if (!id.o) throw new Error('Leitura da atualização');
  const nega = function (nome, x, erro, detalhe) { if (!avTem(recusa, nome)) recusa[nome] = Object.assign({ arquivo: x.arquivo, erro: erro }, detalhe ? { detalhe: detalhe } : {}); };
  V.forEach(function (x) { Object.keys(chkObj(x.v.r) ? x.v.r : {}).forEach(function (nome) { if (!avTem(PUB_PARTES, nome)) nega(nome, x, x.v.r[nome]); }); });
  Object.keys(PUB_PARTES).forEach(function (nome) {   // cada parte sai do arquivo mais novo em que ela serve; o que foi recusado antes dele é dito
    const C = V.filter(function (x) { return avTem(x.v.p, nome) || (chkObj(x.v.r) && avTem(x.v.r, nome)); }), em = function (x) { return admHora(avTem(x.v.p, nome) ? x.v.p[nome] : x.v.g); };
    C.sort(function (a, b) { return em(b) - em(a); });
    for (const x of C) {
      if (!avTem(x.v.p, nome)) { nega(nome, x, x.v.r[nome]); continue; }
      const l = pubAbre(x), o = l.o && chkObj(l.o.partes) ? l.o.partes[nome] : null;
      if (!chkObj(o)) { leitura = true; nega(nome, x, 'leitura'); continue; }
      const ruim = nome !== 'modelos' || !chave ? '' : chave.length < 16 ? 'MODELOS_CHAVE curta: use pelo menos 16 caracteres' : !chkTxt(o.assinatura) ? 'modelos.json sem assinatura da plataforma' : assinaturaOk(o, chave) ? '' : 'assinatura dos modelos não confere';
      if (ruim) { nega(nome, x, 'assinatura', ruim); continue; }
      plano[nome] = { s: JSON.stringify(o), g: pubEm(nome, o), arquivo: x.arquivo };
      usados[x.id] = true;
      break;
    }
  });
  const fora = V.filter(function (x) { return !usados[x.id] && Object.keys(x.v.p).length; }).map(function (x) { return { arquivo: x.arquivo, geradoEm: x.v.g }; }).concat(velhos.map(function (x) { return { arquivo: x.arquivo, geradoEm: '' }; }));
  for (let vez = 0; vez < 3; vez++) {
    const r = pubGrava(c, A, plano, recusa, { id: id.o.id, geradoEm: id.o.geradoEm }, recusados, fora);
    if (!r) continue;                    // alguém gravou em Gestao/ enquanto isso: confere de novo
    guarda(r.foto);
    return r.sai;
  }
  throw Object.assign(new Error('Gestao em uso'), { ocupado: true });
}
// o que está publicado: todos os arquivos com o nome, o texto e o objeto do primeiro
function pubMarcas(L) { return L.map(function (f) { return f.getId() + ' ' + admMarca(f); }).sort().join('|'); }
function pubLe(G, arquivo) {
  const L = admVivos(G, arquivo), a = { arquivo: arquivo, em: pubMarcas(L), n: L.length, s: L.length ? L[0].getBlob().getDataAsString() : '', o: null };
  try { a.o = a.s ? JSON.parse(a.s) : null; } catch (x) { a.o = null; }
  return a;
}
// sit[parte]: ok = a parte enviada é a que vale; geradoEm = a data do que vale em Gestao/, '' se não há nada
function pubGrava(c, A, plano, recusa, e, recusados, fora) {
  let G = pastaSe(c.raiz, PASTA_LEITURA);
  const chave = String(c.T.MODELOS_CHAVE || '').trim(), I = pubLe(G, PUB_INDICE), lidos = [I], vai = [], sit = {};
  const ind = chkObj(I.o) && I.o.a === 'linha-atualizacao-indice' && chkObj(I.o.partes) ? I.o : null, partesN = ind ? JSON.parse(JSON.stringify(ind.partes)) : {};
  let certas = 0;
  Object.keys(recusa).forEach(function (nome) { if (!avTem(PUB_PARTES, nome)) sit[nome] = Object.assign({ ok: false, geradoEm: '' }, recusa[nome]); });
  Object.keys(PUB_PARTES).forEach(function (nome) {
    const p = plano[nome], r = recusa[nome];
    if (!p && !r) return;
    const a = pubLe(G, nome + '.json'), vale = a.o !== null && !pubConfere(nome, a.o, c.agora) && !(nome === 'modelos' && chave && !assinaturaOk(a.o, chave)), g = vale ? pubEm(nome, a.o) : '';
    if (!p) { sit[nome] = Object.assign({ ok: false, geradoEm: g }, r); return; }
    lidos.push(a);
    const velha = vale && (admHora(g) > admHora(p.g) || (nome === 'modelos' && chave && JSON.parse(p.s).rev < a.o.rev)), mais = r ? { recusada: r } : {};
    if (velha) {
      sit[nome] = Object.assign({ ok: false, erro: 'antiga', geradoEm: g, arquivo: p.arquivo }, mais);
      if (partesN[nome]) partesN[nome] = { arquivo: a.arquivo, geradoEm: g, sha256: avSha(a.s) };
      return;
    }
    certas++;
    if (a.n !== 1 || a.s !== p.s) vai.push({ a: a, s: p.s });
    sit[nome] = Object.assign({ ok: true, erro: '', geradoEm: p.g, arquivo: p.arquivo }, mais);
    partesN[nome] = { arquivo: a.arquivo, geradoEm: p.g, sha256: avSha(p.s) };
  });
  const novo = certas > 0 && (!ind || admHora(e.geradoEm) >= admHora(ind.geradoEm)), base = novo ? e : ind || e;
  const N = { a: 'linha-atualizacao-indice', v: 1, id: base.id, geradoEm: base.geradoEm, publicadoEm: '', partes: partesN }, mudou = vai.length > 0 || (Object.keys(partesN).length > 0 && canon(N) !== canon(Object.assign({}, ind, { publicadoEm: '' })));
  const antes = pubResumo(A), R = { a: 'linha-publicado', v: 1, id: e.id, geradoEm: e.geradoEm, publicadoEm: mudou || !antes ? c.agora : antes.publicadoEm, partes: sit, recusados: recusados, preteridos: fora };
  for (const x of vai) {                 // uma parte por vez com a trava: os celulares gravam entre uma e outra
    chkTrava(c);
    try {
      if (!G) G = subpasta(c.raiz, PASTA_LEITURA);
      const L = admVivos(G, x.a.arquivo);
      if (pubMarcas(L) !== x.a.em) return null;
      L.forEach(function (f) { f.setContent(x.s); });   // repetido no Drive: todos ficam iguais
      if (!L.length) G.createFile(x.a.arquivo, x.s, 'application/json');
      x.a.em = pubMarcas(admVivos(G, x.a.arquivo));
    } finally { c.trava.releaseLock(); }
  }
  let foto = null;
  if (mudou || !antes || canon(R) !== canon(antes)) {
    chkTrava(c);
    try {
      if (!G) G = subpasta(c.raiz, PASTA_LEITURA);
      foto = pubFoto(G);
      if (lidos.some(function (a) { return (foto[a.arquivo] || '') !== a.em; })) return null;
      if (mudou) { gravaJson(G, PUB_INDICE, Object.assign(N, { publicadoEm: c.agora })); foto = pubFoto(G); }
      gravaJson(A, PUB_RESUMO, R);
    } finally { c.trava.releaseLock(); }
  }
  const sai = Object.assign({ id: e.id, geradoEm: e.geradoEm, partes: sit }, mudou ? {} : { repetido: true }, recusados.length ? { recusados: recusados } : {}, fora.length ? { preteridos: fora } : {});
  return { foto: foto || pubFoto(G), sai: sai };
}
// adm: { atualizacao }: o mesmo arquivo, lido por QR no celular ADM. Fica guardado em ADM/ e segue o mesmo caminho
function admAtualizacao(c) {
  const o = c.p.atualizacao, erro = pubEnvelope(o, c.agora);
  if (erro) return chkNao('invalido', { campo: 'atualizacao', causa: erro });
  if (utf8(JSON.stringify(o)) > PUB_MAX) return chkNao('grande');
  chkTrava(c);
  try { gravaJson(subpasta(c.raiz, ADM_PASTA), PUB_CELULAR, o); } finally { c.trava.releaseLock(); }
  return pubPublica(c);
}

/* ---- v9 · acionadores: juntar a cada 6 h e publicar a cada 15 min. Não lançam erro nem escrevem pessoa ou chave no registro ---- */
function admRodada(nome, faz) {
  try {
    const inicio = Date.now(), S = PropertiesService.getScriptProperties(), T = S.getProperties();
    if (!T.PASTA_ID || !T.PASTA_ID.trim()) return { motivo: 'config' };
    return faz({ p: {}, agora: new Date(inicio).toISOString(), inicio: inicio, trava: LockService.getScriptLock(), S: S, T: T, raiz: raizDrive(T.PASTA_ID) });
  } catch (err) {
    const motivo = err && err.config ? 'config' : err && err.grande ? 'grande' : err && err.ocupado ? 'ocupado' : 'falha';
    console.error(nome + ': ' + (motivo === 'grande' ? 'o arquivo passou do limite do Drive; o anterior continua valendo.' : motivo === 'config' ? 'a pasta do receptor está na lixeira do Drive.' : 'não terminou; a próxima tenta de novo.'));
    return { motivo: motivo };
  }
}
function admRodadaJuntar() {
  const r = admRodada('admRodadaJuntar', function (c) { return admJunta(c, ADM_RODADA, '', true); });
  if (r.sit === 'espera') console.warn('A junção falhou nas últimas vezes. Próxima tentativa depois de ' + r.ate + '; o celular ADM pode tentar antes.');
  else if (r.sit) console.log(r.sit === 'pronto' ? 'Tudo junto em ADM/tudo.json. Arquivos com problema: ' + r.faltou + '.' : 'Ainda juntando: ' + r.feitos + ' de ' + r.total + ' dias. Continua sozinho em até 15 min.');
  return r;
}
function admRodadaPublicar() {
  const r = admRodada('admRodadaPublicar', function (c) { return pubPublica(c, true); });
  if (r.erro === 'invalido') console.warn('A atualização da plataforma foi recusada: ' + r.recusados.map(function (x) { return x.arquivo + ' (' + x.erro + ')'; }).join(', ') + '. O que estava publicado continua valendo.');
  const J = admRodada('admRodadaPublicar', function (c) { return admLeJunta(c.T, c.inicio).rodada ? admJunta(c, ADM_RODADA, '', true) : {}; });   // termina a junção que parou no meio
  return Object.assign({}, r, J.sit ? { junta: J.sit } : {});
}
const ADM_ACIONADORES = ['admRodadaJuntar', 'admRodadaPublicar'];
function admAcionadores() {              // um de cada; rodar de novo não repete
  const L = ScriptApp.getProjectTriggers();
  ADM_ACIONADORES.forEach(function (nome) {
    const M = L.filter(function (t) { return t.getHandlerFunction() === nome; });
    M.slice(1).forEach(function (t) { ScriptApp.deleteTrigger(t); });
    if (M.length) return;
    const t = ScriptApp.newTrigger(nome).timeBased();
    (nome === 'admRodadaJuntar' ? t.everyHours(6) : t.everyMinutes(15)).create();
  });
}
// rodar no editor depois de publicar e de arquivar as implantações antigas: elas abrem a pasta ADM com o TOKEN. Rodar de novo não repete
function prepararJuncao() {
  const T = PropertiesService.getScriptProperties().getProperties();
  if (!acSegredo(T)) throw new Error('Rode prepararAcesso antes.');
  if (!T.PASTA_ID || !T.PASTA_ID.trim()) throw new Error('Falta PASTA_ID nas propriedades do script.');
  raizDrive(T.PASTA_ID);
  admAcionadores();
  console.log('Junção pronta. O Drive junta tudo a cada 6 h e procura atualização da plataforma a cada 15 min.');
}
// rodar no editor antes de voltar a uma versão anterior do código; prepararJuncao religa
function pararJuncao() {
  ScriptApp.getProjectTriggers().filter(function (t) { return ADM_ACIONADORES.indexOf(t.getHandlerFunction()) >= 0; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  console.log('Parado: o Drive não junta nem publica mais sozinho. Para religar, rode prepararJuncao.');
}

// Assinatura ES256: cópia de scripts/receptor-es256.js. Não editar aqui: node scripts/receptor-regras.mjs
/* AVISOS_ES256 */
/* Assinatura ES256 (P-256 com SHA-256) para o Web Push do receptor do Drive.
   Só JavaScript com BigInt: o Apps Script não tem crypto.subtle nem Buffer. Sem tela, rede, relógio ou sorteio: tudo entra por parâmetro.
   k determinístico (RFC 6979): o mesmo texto e a mesma chave dão sempre a mesma assinatura.
   O tempo de cálculo varia com a chave. Serve ao receptor, que assina poucas vezes por dia; não usar onde alguém possa medir o tempo.
   Prova: testes/plataforma/es256.test.mjs. Copiado para CELULAR/receptor-drive.gs por node scripts/receptor-regras.mjs. */
// eslint-disable-next-line no-unused-vars
function contratoES256() {
  const P = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn;
  const N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
  const G = [0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n, 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n];
  const mod = (a, m) => { const r = a % m; return r < 0n ? r + m : r; };
  const inverso = (a, m) => { let x = mod(a, m), y = m, u = 1n, v = 0n; while (x > 1n) { const q = y / x; [x, y] = [y - q * x, x]; [u, v] = [v - q * u, u]; } return mod(u, m); };

  // ---- textos e bytes (0 a 255) ----
  const utf8 = s => { const o = []; for (const c of String(s)) { let n = c.codePointAt(0); if (n >= 0xd800 && n <= 0xdfff) n = 0xfffd; if (n < 128) o.push(n); else if (n < 2048) o.push(192 | n >> 6, 128 | n & 63); else if (n < 65536) o.push(224 | n >> 12, 128 | n >> 6 & 63, 128 | n & 63); else o.push(240 | n >> 18, 128 | n >> 12 & 63, 128 | n >> 6 & 63, 128 | n & 63); } return o; };
  const numero = b => b.reduce((n, x) => n << 8n | BigInt(x), 0n);
  const bytes32 = n => { const o = new Array(32); for (let i = 31; i >= 0; i--) { o[i] = Number(n & 255n); n >>= 8n; } return o; };
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const b64u = b => { let s = ''; for (let i = 0; i < b.length; i += 3) { const n = b[i] << 16 | (b[i + 1] || 0) << 8 | (b[i + 2] || 0), q = Math.min(4, b.length - i + 1); for (let j = 0; j < q; j++) s += ABC[n >> 18 - 6 * j & 63]; } return s; };
  const deB64u = s => { const o = []; let n = 0, k = 0; for (const c of String(s)) { const v = ABC.indexOf(c); if (v < 0) throw new Error('base64url inválido'); n = (n << 6 | v) & 0xffff; k += 6; if (k >= 8) { k -= 8; o.push(n >> k & 255); } } return o; };

  // ---- SHA-256 e HMAC ----
  const primos = []; for (let i = 2; primos.length < 64; i++) if (primos.every(p => i % p)) primos.push(i);
  const raiz = (n, e) => { let a = 0n, b = 1n << 40n; while (b - a > 1n) { const m = (a + b) / 2n; if (m ** e <= n) a = m; else b = m; } return Number(a & 0xffffffffn) | 0; };
  const K = primos.map(p => raiz(BigInt(p) << 96n, 3n)), H0 = primos.slice(0, 8).map(p => raiz(BigInt(p) << 64n, 2n));
  function sha256(msg) {
    const m = msg.slice(), bits = msg.length * 8, H = H0.slice(), w = new Array(64), g = (x, n) => x >>> n | x << 32 - n;
    m.push(128); while (m.length % 64 !== 56) m.push(0);
    for (let i = 7; i >= 0; i--) m.push(Math.floor(bits / 2 ** (8 * i)) % 256);
    for (let p = 0; p < m.length; p += 64) {
      for (let i = 0; i < 64; i++) {
        if (i < 16) w[i] = m[p + 4 * i] << 24 | m[p + 4 * i + 1] << 16 | m[p + 4 * i + 2] << 8 | m[p + 4 * i + 3];
        else { const x = w[i - 15], y = w[i - 2]; w[i] = w[i - 16] + (g(x, 7) ^ g(x, 18) ^ x >>> 3) + w[i - 7] + (g(y, 17) ^ g(y, 19) ^ y >>> 10) | 0; }
      }
      let [a, b, c, d, e, f, q, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = h + (g(e, 6) ^ g(e, 11) ^ g(e, 25)) + (e & f ^ ~e & q) + K[i] + w[i] | 0, t2 = (g(a, 2) ^ g(a, 13) ^ g(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
        h = q; q = f; f = e; e = d + t1 | 0; d = c; c = b; b = a; a = t1 + t2 | 0;
      }
      [a, b, c, d, e, f, q, h].forEach((x, i) => { H[i] = H[i] + x | 0; });
    }
    return H.flatMap(x => [x >>> 24, x >>> 16 & 255, x >>> 8 & 255, x & 255]);
  }
  function hmac(chave, msg) {
    const k = (chave.length > 64 ? sha256(chave) : chave).slice(); while (k.length < 64) k.push(0);
    return sha256(k.map(x => x ^ 92).concat(sha256(k.map(x => x ^ 54).concat(msg))));
  }

  // ---- curva, em coordenadas jacobianas [X, Y, Z]; Z = 0 é o ponto no infinito ----
  function dobra([x, y, z]) {
    if (!z || !y) return [1n, 1n, 0n];
    const zz = z * z % P, yy = y * y % P, s = 4n * x * yy % P, m = 3n * (x - zz) * (x + zz) % P, a = mod(m * m - 2n * s, P);
    return [a, mod(m * (s - a) - 8n * yy * yy, P), 2n * y * z % P];
  }
  function soma(p, q) {
    if (!p[2]) return q; if (!q[2]) return p;
    const z1 = p[2] * p[2] % P, z2 = q[2] * q[2] % P, u1 = p[0] * z2 % P, s1 = p[1] * z2 * q[2] % P, h = mod(q[0] * z1 - u1, P), r = mod(q[1] * z1 * p[2] - s1, P);
    if (!h) return r ? [1n, 1n, 0n] : dobra(p);
    const hh = h * h % P, hhh = h * hh % P, v = u1 * hh % P, x = mod(r * r - hhh - 2n * v, P);
    return [x, mod(r * (v - x) - s1 * hhh, P), h * p[2] * q[2] % P];
  }
  function vezes(k, ponto) {
    let r = [1n, 1n, 0n], q = [ponto[0], ponto[1], 1n];
    for (; k; k >>= 1n) { if (k & 1n) r = soma(r, q); q = dobra(q); }
    const i = inverso(r[2], P), ii = i * i % P;
    return [r[0] * ii % P, r[1] * ii * i % P];
  }

  // ---- chaves: privada = 32 bytes, pública = 0x04 + X + Y, as duas em base64url (formato do Web Push) ----
  function escalar(privada) {
    const b = deB64u(privada), d = numero(b);
    if (b.length !== 32 || d < 1n || d >= N) throw new Error('chave privada inválida');
    return d;
  }
  const publica = privada => { const [x, y] = vezes(escalar(privada), G); return b64u([4].concat(bytes32(x), bytes32(y))); };
  // semente = 48 bytes ou mais de sorteio forte; os 16 a mais tiram o desvio do resto da divisão (FIPS 186-4, B.4.1)
  function chaves(semente) {
    if (!Array.isArray(semente) || semente.length < 48 || semente.some(x => !Number.isInteger(x) || x < 0 || x > 255)) throw new Error('semente curta ou inválida');
    const privada = b64u(bytes32(numero(semente) % (N - 1n) + 1n));
    return { privada, publica: publica(privada) };
  }

  // k da RFC 6979, seção 3.2; chama usa(k) até dar certo
  function comK(d, h, usa) {
    const x = bytes32(d), z = bytes32(mod(numero(h), N));
    let V = new Array(32).fill(1), C = new Array(32).fill(0);
    for (const s of [0, 1]) { C = hmac(C, V.concat(s, x, z)); V = hmac(C, V); }
    for (;;) {
      V = hmac(C, V);
      const k = numero(V), r = k >= 1n && k < N ? usa(k) : null;
      if (r) return r;
      C = hmac(C, V.concat(0)); V = hmac(C, V);
    }
  }
  // 64 bytes: r e s, como o JWT pede (sem DER)
  function assina(msg, privada) {
    const d = escalar(privada), h = sha256(msg), z = numero(h);
    return comK(d, h, k => { const r = mod(vezes(k, G)[0], N), s = r ? inverso(k, N) * (z + r * d) % N : 0n; return s ? bytes32(r).concat(bytes32(s)) : null; });
  }
  // valor do cabeçalho Authorization (RFC 8292). exp em segundos, no máximo 24 h à frente de agora; sub = https: ou mailto:
  function vapid({ aud, sub, agora, exp }, par) {
    if (!/^https:\/\/[^/?#\s]+$/.test(aud)) throw new Error('aud deve ser a origem do serviço de aviso');
    if (!/^(https:\/\/|mailto:)\S+$/.test(sub)) throw new Error('sub deve ser https: ou mailto:');
    if (!Number.isInteger(agora) || !Number.isInteger(exp) || exp <= agora || exp - agora > 86400) throw new Error('exp fora de 24 h');
    const parte = o => b64u(utf8(JSON.stringify(o))), t = parte({ typ: 'JWT', alg: 'ES256' }) + '.' + parte({ aud, exp, sub });
    return 'vapid t=' + t + '.' + b64u(assina(utf8(t), par.privada)) + ', k=' + par.publica;
  }
  return { VERSAO: 1, utf8, b64u, deB64u, sha256, hmac, chaves, publica, assina, vapid };
}
/* /AVISOS_ES256 */

// Regras do checklist: cópia do bloco celular/turno-regras da Plataforma.html. Não editar aqui: node scripts/receptor-regras.mjs
/* TURNO_REGRAS */
/* Checklist por turno · regras puras, iguais no celular e no receptor do Drive (Apps Script V8).
   Sem tela, rede, relógio ou sorteio: hora e códigos entram por parâmetro. Quem chama recebe um documento novo; o recebido não muda.
   A montagem repete cilMtOpc, cilMtPor e cilDividir do motor/linha; o teste chk-montar prende as duas. */
function contratoTurno() {
  const VERSAO = 1;
  const ABERTURA = ['SEG-01', 'SEG-02', 'SEG-03', 'SEG-04'], FECHAMENTO = ['GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'];
  const BASE = ['SEG-01', 'SEG-02', 'SEG-03'].concat(FECHAMENTO), VERIFICACAO = 'GMP-05';   // GMP-05 é a própria conferência
  const TIPOS = ['oknok', 'numero', 'texto', 'foto'], FECHADO = ['concluido', 'encerrado-falta', 'cancelado'];
  // listas com registro carimbado: r = revisão em que entrou ou mudou
  const LISTAS = ['lista', 'cl', 'avulsas', 'tiradas', 'grupos', 'respostas', 'resolvidas', 'conferencias', 'atrasadas', 'faltas', 'passos'];
  const COD = /^[A-Za-z0-9][\w.-]{0,59}$/, INSTANTE = /^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/;

  const txt = v => v == null || typeof v === 'object' ? '' : String(v).trim(), lst = v => Array.isArray(v) ? v : [], unicos = L => Array.from(new Set(L));
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : null, tem = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const copia = x => JSON.parse(JSON.stringify(x)), fixa = id => BASE.includes(id);
  const norm = s => txt(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ');
  const instante = v => INSTANTE.test(txt(v)) && Number.isFinite(Date.parse(v));
  const diaReal = v => { if (!/^\d{4}-\d\d-\d\d$/.test(txt(v))) return false; const d = new Date(v + 'T00:00:00Z'); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v; };
  const nu = v => typeof v === 'number' || typeof v === 'string' ? +v || 0 : 0, texto = v => typeof v === 'string' ? v : '';
  const mesmos = (a, b) => a.length === b.length && a.every(x => b.includes(x));
  /* número digitado: "6,5", "6.5" e "1.250,5"; o que não é número volta null */
  function num(v) {
    let s = txt(v).replace(/\u2212/g, '-').replace(/\s/g, ''); const c = s.lastIndexOf(','), p = s.lastIndexOf('.');
    if (c >= 0 && p >= 0) { const dec = c > p ? ',' : '.', mil = dec === ',' ? '.' : ',', q = s.split(dec); if (q.length !== 2 || !/^[+-]?\d{1,3}([.,]\d{3})+$/.test(q[0]) || q[1].includes(mil)) return null; s = q[0].split(mil).join('') + '.' + q[1]; }
    else s = s.replace(',', '.');
    return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
  }

  /* ---- montagem ---- */
  const grupoEq = i => norm(i.eqg) || norm(i.equip) || 'geral', equip = i => texto(i.equip) || 'GERAL', mn = i => Number.isFinite(nu(i.min)) ? nu(i.min) : 0;
  const fase = i => { const g = grupoEq(i); return ABERTURA.includes(i.id) ? { k: '0', o: 0, n: '' } : FECHAMENTO.includes(i.id) ? { k: '3', o: 3, n: '' } : g === 'geral' ? { k: '2', o: 2, n: '' } : { k: 'e|' + g, o: 1, n: g }; };
  /* põe cada item no lugar dele (abertura, equipamentos, gerais, fechamento) sem desfazer a ordem que já existe em L */
  function por(L, novos) {
    const cmp = (a, b) => a.o - b.o || a.n.localeCompare(b.n);
    const N = novos.filter(i => !L.some(x => x.id === i.id)).map((i, k) => ({ i, k, f: fase(i) })).sort((a, b) => cmp(a.f, b.f) || a.i.nivel - b.i.nivel || a.k - b.k);
    for (const x of N) {
      const F = L.map(fase); let p = -1; F.forEach((f, k) => { if (f.k === x.f.k) p = k; });
      if (p >= 0) p++; else { p = F.findIndex(f => cmp(f, x.f) > 0); if (p < 0) p = L.length; }
      L.splice(p, 0, x.i);
    }
    return L;
  }
  const ordenar = lista => por([], lst(lista));
  /* soma das durações, esforço (minutos × pessoas) e tempo da equipe, nunca menor que a atividade mais longa */
  function minutos(lista, pessoas) {
    const L = lst(lista), soma = L.reduce((s, i) => s + mn(i), 0), esforco = L.reduce((s, i) => s + mn(i) * Math.max(1, nu(i.pessoas)), 0), maior = L.reduce((s, i) => Math.max(s, mn(i)), 0);
    return { soma, esforco, maior, equipe: Math.max(maior, esforco / Math.max(1, +pessoas || 1)) };
  }
  /* o texto e o critério vão junto: mudança posterior no catálogo não altera o enviado */
  function congelar(i) {
    const n = { id: txt(i.id), cat: txt(i.cat), o: txt(i.o), como: texto(i.como), crit: texto(i.crit), resp: texto(i.resp), min: mn(i), nivel: nu(i.nivel) || 1, gmp: !!i.gmp, equip: equip(i), pessoas: nu(i.pessoas) || 1 };
    if (i.criado) n.criado = true;
    for (const k of ['equipCod', 'chave', 'eqg']) if (texto(i[k])) n[k] = i[k];
    n.req = { bloqueio: lst((obj(i.req) || {}).bloqueio).map(txt) }; return n;
  }
  const congelarCl = c => { const n = { nivel: nu(c.nivel) || 1 }; for (const k of ['id', 'parametro', 'unidade', 'nominal', 'min', 'max']) n[k] = txt(c[k]); return n; };
  const nivelCl = lista => Math.max(0, ...lista.filter(i => i.cat === 'CL').map(i => +i.nivel || 1));
  /* parâmetros até o maior nível das atividades de Center Line; sem atividade, nenhum */
  const centerline = (lista, todos) => { const n = nivelCl(lst(lista)); return lst(todos).filter(c => c && c.id && c.ativo !== false && (+c.nivel || 1) <= n).map(congelarCl); };
  const lerAvulsas = L => lst(L).map(a => ({ id: txt((a || {}).id), texto: txt((a || {}).texto).slice(0, 300), tipo: txt((a || {}).tipo) }));
  /* celulas: na ordem em que a pessoa escolheu; eq '*' é a linha toda e nivel 0 são todos. A base fixa entra com a 1ª escolha e não sai;
     a desativada no catálogo fica fora, como na plataforma, e vai declarada em baseFora */
  function montar(op) {
    const itens = lst(op.itens).filter(i => i && i.id && i.o != null && i.ativo !== false), tirar = lst(op.tirar), avulsas = lerAvulsas(op.avulsas), L = [];
    const opcoes = c => itens.filter(i => !fixa(i.id) && !tirar.includes(i.id) && (c.eq === '*' || grupoEq(i) === norm(c.eq)) && (!+c.nivel || +i.nivel === +c.nivel));
    const blocos = lst(op.celulas).filter(obj).map(opcoes), base = itens.filter(i => fixa(i.id)), vale = new Map(base.concat(...blocos).map(i => [i.id, i]));
    for (const id of unicos(lst(op.ordem))) if (vale.has(id)) L.push(vale.get(id));
    for (const b of blocos) por(L, b);
    const lista = L.some(i => !fixa(i.id)) || avulsas.length ? por(L, base).map(congelar) : [];
    return { lista, cl: centerline(lista, op.centerline), avulsas, minutos: minutos(lista), baseFora: BASE.filter(id => !base.some(i => i.id === id)) };
  }
  /* mesma conta de cilDividir por equipamento; sem pessoas, um grupo por equipamento sem dono */
  function dividir(lista, pessoas) {
    const T = lst(lista), Q = lst(pessoas), n = Math.max(1, Math.min(10, Q.length)), P = Array.from({ length: n }, (_, k) => ({ k, carga: 0, L: [] }));
    if (Q.length) {
      const menos = () => P.slice().sort((a, b) => a.carga - b.carga || a.k - b.k), soma = B => B.reduce((x, t) => x + mn(t), 0), pes = t => Math.min(n, Math.max(1, nu(t.pessoas)));
      for (const t of T.filter(t => pes(t) > 1).sort((a, b) => mn(b) - mn(a))) for (const p of menos().slice(0, pes(t))) { p.L.push(t); p.carga += mn(t); }
      const justo = T.reduce((x, t) => x + mn(t) * pes(t), 0) / n / 2, blocos = [], G = new Map();
      for (const t of T.filter(t => pes(t) === 1)) { if (!G.has(equip(t))) G.set(equip(t), []); G.get(equip(t)).push(t); }
      for (const L of G.values()) { let B = []; for (const t of L) { if (B.length && soma(B) + mn(t) > justo) { blocos.push(B); B = []; } B.push(t); } if (B.length) blocos.push(B); }
      blocos.sort((a, b) => soma(b) - soma(a)); for (const B of blocos) { const p = menos()[0]; p.L.push(...B); p.carga += soma(B); }
      // acerto: passa atividade de 1 pessoa da lista mais carregada para a mais leve enquanto isso diminui a diferença
      for (let v = 0; v < 400 && n > 1; v++) {
        const o = menos(), leve = o[0], cheia = o[o.length - 1], d = cheia.carga - leve.carga, C = cheia.L.filter(t => pes(t) === 1 && mn(t) > 0 && mn(t) < d); if (!C.length) break;
        const tenho = new Set(leve.L.map(equip)), junto = g => cheia.L.filter(t => equip(t) === g).length;
        C.sort((x, y) => tenho.has(equip(y)) - tenho.has(equip(x)) || junto(equip(x)) - junto(equip(y)) || mn(y) - mn(x));
        const t = C[0]; cheia.L.splice(cheia.L.indexOf(t), 1); leve.L.push(t); cheia.carga -= mn(t); leve.carga += mn(t);
      }
    }
    const R = new Map();
    for (const t of T) { const quem = Q.length ? P.filter(p => p.L.includes(t)).map(p => Q[p.k]) : [], k = JSON.stringify([equip(t), quem]); if (!R.has(k)) R.set(k, { id: 'g' + (R.size + 1), eq: equip(t), itens: [], porIds: quem }); R.get(k).itens.push(t.id); }
    return Array.from(R.values());
  }

  /* ---- cronômetro ---- */
  /* campo opcional do documento: pedir (true). Com ele, o NOK pode levar pede: 'acao' ou 'os', e pedidos traz os que valem */
  /* campo opcional do documento: crono {por, ordem}. Sem ele, ou com valor desconhecido, o checklist é sem tempo */
  const lerCrono = c => obj(c) && ['total', 'atividade'].includes(c.por) ? { por: c.por, ordem: c.ordem === 'livre' ? 'livre' : 'seq' } : null;
  /* campo opcional da resposta: med {s, de, ate, pausas, conferir}, medido no celular. s = segundos trabalhados, sem as pausas, de 1 a 86400.
     Medida que não fecha com as próprias horas é descartada e a resposta vale sem ela: sem tempo é ausência, nunca zero */
  function lerMedida(m) {
    if (!obj(m) || !Number.isSafeInteger(m.s) || m.s < 1 || m.s > 86400 || !instante(m.de) || !instante(m.ate) || (Date.parse(m.ate) - Date.parse(m.de)) / 1000 < m.s - 1) return null;
    const pausas = lst(m.pausas).filter(p => obj(p) && instante(p.de) && instante(p.ate) && Date.parse(p.ate) >= Date.parse(p.de)).slice(-60).map(p => ({ de: txt(p.de), ate: txt(p.ate), motivo: txt(p.motivo).slice(0, 120) }));
    return Object.assign({ s: m.s, de: txt(m.de), ate: txt(m.ate), pausas }, ['relogio', 'alto'].includes(m.conferir) ? { conferir: m.conferir } : {});
  }
  /* tempo suspeito: acima de 3 vezes o previsto e de 15 minutos a mais. Sem previsto, acima de 15 minutos */
  const tempoAlto = (min, s) => { const p = (nu(min) || 0) * 60; return s > 3 * p && s > p + 900; };
  /* o celular só diz 'relogio' (a hora mudou durante a medida); 'alto' sai desta conta, igual em qualquer caminho de resposta */
  const marcaTempo = (med, min) => { const { conferir, ...m } = med, c = conferir === 'relogio' ? conferir : tempoAlto(min, m.s) ? 'alto' : ''; return c ? Object.assign(m, { conferir: c }) : m; };
  /* alguém confirmou o tempo desta resposta: passo {acao: 'tempo', item, resposta} */
  const conferido = (doc, id) => doc.passos.some(x => x.acao === 'tempo' && x.resposta === id);
  /* horas de trabalho de uma medida, sem as pausas, em pares [de, ate] de milissegundos; unir junta as que se encostam */
  const partes = m => { let de = Date.parse(m.de); const fim = Date.parse(m.ate), L = []; for (const p of lst(m.pausas).slice().sort((a, b) => a.de < b.de ? -1 : 1)) { const a = Math.min(Date.parse(p.de), fim); if (a > de) L.push([de, a]); de = Math.max(de, Date.parse(p.ate)); } if (fim > de) L.push([de, fim]); return L; };
  const unir = L => L.slice().sort((a, b) => a[0] - b[0]).reduce((U, [a, b]) => { const u = U[U.length - 1]; if (u && a <= u[1]) u[1] = Math.max(u[1], b); else U.push([a, b]); return U; }, []);
  const duracao = L => L.reduce((t, [a, b]) => t + b - a, 0) / 1000;
  /* L: [{porId, aparelho, s, de, ate, pausas}]. s = soma das pessoas; em cada pessoa, o intervalo medido em dois celulares conta uma vez só.
     corrido = do primeiro início ao último fim, em segundos. Sem medida, os dois são null, nunca zero */
  function somaTempo(L) {
    if (!L.length) return { pessoas: [], s: null, corrido: null };
    const pessoas = unicos(L.map(x => x.porId)).map(porId => {
      const A = new Map(); for (const x of L) if (x.porId === porId) { const k = txt(x.aparelho); if (!A.has(k)) A.set(k, { s: 0, I: [] }); const a = A.get(k); a.s += x.s; a.I.push(...partes(x)); }
      const V = Array.from(A.values()), U = V.map(a => unir(a.I)), duas = U.reduce((t, I) => t + duracao(I), 0) - duracao(unir(U.flat().map(p => p.slice())));
      return { porId, s: Math.max(...V.map(a => a.s), V.reduce((t, a) => t + a.s, 0) - Math.round(duas)) };
    });
    return { pessoas, s: pessoas.reduce((t, p) => t + p.s, 0), corrido: Math.round((Math.max(...L.map(x => Date.parse(x.ate))) - Math.min(...L.map(x => Date.parse(x.de)))) / 1000) };
  }

  /* ---- documento ---- */
  const cadastro = gente => Array.isArray(gente) ? gente.filter(g => obj(g) && txt(g.id)) : null;
  /* o mínimo para as contas não quebrarem: revisão, pessoas e listas de registros */
  const docRuim = d => !obj(d) || !Number.isSafeInteger(d.rev) || d.rev < 1 || !Array.isArray(d.pessoas) || LISTAS.some(k => !Array.isArray(d[k]) || d[k].some(x => !obj(x)))
    || d.grupos.some(g => !Array.isArray(g.itens) || !Array.isArray(g.porIds)) || d.resolvidas.some(x => !Array.isArray(x.vistos)) || d.conferencias.some(c => !obj(c.vistos) || Object.keys(c.vistos).some(i => !Array.isArray(c.vistos[i]))) || d.tiradas.some(t => !obj(t.q));
  const nega = (erro, x) => Object.assign({ ok: false, erro }, x);
  const avulsaRuim = a => !COD.test(a.id) || !a.texto || !TIPOS.includes(a.tipo), itemRuim = i => !COD.test(i.id) || !i.o || i.min < 0 || ![1, 2, 3].includes(i.nivel);
  /* pergunta pelo código: atividade, 'cl|<parâmetro>' ou avulsa; volta {tipo, q} ou null */
  function pergunta(doc, id) {
    const i = doc.lista.find(x => x.id === id); if (i) return { tipo: i.cat === 'QUA' ? 'qua' : 'item', q: i };
    const a = doc.avulsas.find(x => x.id === id); if (a) return { tipo: a.tipo, q: a };
    const c = doc.cl.find(x => 'cl|' + x.id === id); return c ? { tipo: 'cl', q: c } : null;
  }
  const chaves = doc => doc.lista.map(i => i.id).concat(doc.cl.map(c => 'cl|' + c.id), doc.avulsas.map(a => a.id));
  const confere = i => i.id !== VERIFICACAO && (!!i.gmp || i.cat === 'QUA');
  /* confere e congela o que a liderança enviou; volta {ok, doc} na revisão 1 ou {ok:false, erro} */
  function validarEnvio(d, op) {
    const { agora } = op || {}, gente = cadastro((op || {}).gente); if (!obj(d) || d.a !== 'linha-checklist' || +d.v !== 1 || !instante(agora)) return nega('invalido', { campo: 'documento' });
    if (nu(d.regras) > VERSAO) return nega('versao'); if (!gente) return nega('sem-cadastro'); if (!gente.some(g => g.id === d.criadoPorId && g.enviar === true)) return nega('sem-permissao');
    const nome = txt(d.nome), ruim = campo => nega('invalido', { campo });
    if (!/^[A-Za-z0-9][\w.-]{2,39}$/.test(txt(d.id))) return ruim('id'); if (nome.length < 3 || nome.length > 60) return ruim('nome'); if (!diaReal(d.dia)) return ruim('dia');
    if (!txt(d.turno) || txt(d.turno).length > 20) return ruim('turno'); if (!instante(d.prazo)) return ruim('prazo'); if (!['livre', 'dividido'].includes(d.modo)) return ruim('modo');
    const pessoas = unicos(lst(d.pessoas).map(txt)); if (!pessoas.length) return ruim('pessoas'); const fora = pessoas.filter(p => !gente.some(g => g.id === p)); if (fora.length) return nega('pessoa', { pessoas: fora });
    if ([d.lista, d.cl, d.avulsas].some(L => L != null && (!Array.isArray(L) || L.length > 400 || L.some(x => !obj(x))))) return ruim('lista');
    const lista = lst(d.lista).map(congelar), cl = lst(d.cl).map(congelarCl), avulsas = lerAvulsas(d.avulsas), ids = lista.map(i => i.id);
    const baseFora = BASE.filter(b => !ids.includes(b)), falta = baseFora.filter(b => !lst(d.baseFora).includes(b)); if (falta.length) return nega('base-fixa', { itens: falta }); if (ids.every(fixa) && !avulsas.length) return nega('vazio');
    if (lista.some(itemRuim)) return ruim('lista'); if (cl.some(c => !COD.test(c.id))) return ruim('cl'); if (avulsas.some(avulsaRuim)) return ruim('avulsas');
    const todas = chaves({ lista, cl, avulsas }); if (new Set(todas).size < todas.length) return ruim('lista');
    const grupos = d.grupos == null ? dividir(lista, d.modo === 'dividido' ? pessoas : []) : lst(d.grupos).map(g => ({ id: txt((g || {}).id), eq: txt((g || {}).eq), itens: lst((g || {}).itens).map(txt), porIds: unicos(lst((g || {}).porIds).map(txt)) }));
    const nosGrupos = grupos.reduce((L, g) => L.concat(g.itens), []);
    if (grupos.some(g => !COD.test(g.id) || g.porIds.some(p => !pessoas.includes(p))) || new Set(grupos.map(g => g.id)).size < grupos.length || nosGrupos.length !== ids.length || !ids.every(i => nosGrupos.includes(i))) return ruim('grupos');
    const r1 = L => L.map(x => Object.assign(x, { r: 1 })), crono = lerCrono(d.crono);
    return { ok: true, doc: { a: 'linha-checklist', v: 1, regras: VERSAO, id: txt(d.id), rev: 1, nome, dia: d.dia, turno: txt(d.turno), prazo: txt(d.prazo), modo: d.modo, status: 'aberto', criadoPorId: d.criadoPorId, criadoEm: instante(d.criadoEm) ? d.criadoEm : agora, recebidoEm: agora, pessoas, baseFora,
      linhaToda: null, preenchidaPorId: '', preenchidaEm: '', concluidaPorId: '', concluidaEm: '', lista: r1(lista), cl: r1(cl), avulsas: r1(avulsas), tiradas: [], grupos: r1(grupos), respostas: [], resolvidas: [], conferencias: [], atrasadas: [], faltas: [], passos: [], ...(crono ? { crono } : {}), ...(d.pedir === true ? { pedir: true } : {}) } };
  }

  /* divergem: OK, NOK e NA diferentes, ou medidas diferentes com o mesmo OK. Observação, texto e foto diferentes não divergem */
  const medida = (x, tipo) => { const n = num(x.valor); return ['texto', 'foto'].includes(tipo) ? '' : n != null ? String(n) : tipo === 'item' ? '' : norm(x.valor); };
  const divergem = (L, tipo) => new Set(L.map(x => x.v)).size > 1 || (L.length > 1 && L[0].v === 'ok' && new Set(L.map(x => medida(x, tipo)).filter(Boolean)).size > 1);
  /* por pergunta: a resposta que vale de cada pessoa, a resolução, os ids que a tela deve mandar de volta como vistos e a situação.
     No mesmo aparelho vale o maior seq; entre aparelhos, a última que chegou. A hora do celular nunca decide */
  function vigentes(doc) {
    const V = {}, porPergunta = new Map(); for (const r of doc.respostas) { if (!porPergunta.has(r.item)) porPergunta.set(r.item, []); porPergunta.get(r.item).push(r); }
    for (const id of chaves(doc)) {
      const tipo = pergunta(doc, id).tipo, todas = porPergunta.get(id) || [], pessoas = new Map();
      for (const r of todas) { if (!pessoas.has(r.porId)) pessoas.set(r.porId, new Map()); const A = pessoas.get(r.porId), a = A.get(r.aparelho); if (!a || r.seq > a.seq || (r.seq === a.seq && r.r > a.r)) A.set(r.aparelho, r); }
      const respostas = Array.from(pessoas.values()).map(A => Array.from(A.values()).reduce((a, b) => b.r > a.r ? b : a)).sort((a, b) => a.r - b.r);
      const resolucoes = doc.resolvidas.filter(x => x.item === id), resolucao = resolucoes.reduce((a, b) => !a || b.r > a.r ? b : a, null);
      // resposta que quem resolveu não viu, e que difere da resolução, reabre
      const reabriu = !!resolucao && respostas.some(x => !resolucao.vistos.includes(x.id) && divergem([x, resolucao], tipo));
      const sit = !respostas.length ? 'falta' : resolucao ? reabriu ? 'divergente' : resolucao.v : divergem(respostas, tipo) ? 'divergente' : respostas[0].v;
      const vozes = resolucao ? respostas.concat(resolucao) : respostas;
      V[id] = { sit, respostas, resolucao, vistos: vozes.map(x => x.id), temNok: vozes.some(x => x.v === 'nok'), jaNok: todas.concat(resolucoes).some(x => x.v === 'nok') };
    }
    return V;
  }
  /* autores: quem respondeu. fizeram: eles e quem resolveu, que também é autor do que vale; nenhum deles confere o item, nem de outro celular */
  const autores = v => v.respostas.map(r => r.porId), fizeram = v => autores(v).concat(v.resolucao ? v.resolucao.porId : []);
  /* conferência que vale: feita por quem não é autor e sobre exatamente o que está valendo */
  const conferencia = (doc, v, id) => doc.conferencias.filter(c => tem(c.vistos, id) && mesmos(c.vistos[id], v.vistos) && !fizeram(v).includes(c.porId)).pop() || null;
  /* respondeu sem estar no cadastro: a resposta vale, mas a pessoa não conta como conferente */
  const deFora = (doc, porId) => doc.respostas.some(r => r.porId === porId && r.foraCadastro);
  /* o que ainda depende de conferência entre o que já foi respondido */
  const aConferir = (doc, V) => doc.lista.filter(i => confere(i) && ['ok', 'nok', 'na'].includes(V[i.id].sit) && !conferencia(doc, V[i.id], i.id)).map(i => i.id);

  /* totais exclusivos: a soma, sem abertas, é o número de perguntas, sem contar a verificação (GMP-05), que não é resposta de ninguém: ela fica em porItem e em
     verificado (true, false ou 'parcial') e verificadoPor (quem conferiu). Divergente com NOK conta só em nok; Center Line e avulsa de número, texto ou foto,
     em valor, não em ok. abertas = divergências a resolver, com ou sem NOK */
  function situacao(doc) {
    const V = vigentes(doc), porItem = {}, conferidas = {}, totais = { ok: 0, nok: 0, na: 0, falta: 0, divergente: 0, valor: 0, abertas: 0 }, eraNok = [];
    for (const i of doc.lista) if (confere(i)) { const c = conferencia(doc, V[i.id], i.id); if (c && V[i.id].sit !== 'divergente') conferidas[i.id] = { porId: c.porId, em: c.em, recebidoEm: c.recebidoEm }; }
    const motivada = id => doc.faltas.some(f => f.item === id), C = doc.lista.filter(confere);
    const completa = C.some(i => tem(conferidas, i.id)) && C.every(i => tem(conferidas, i.id) || (V[i.id].sit === 'falta' && motivada(i.id)));
    for (const id of chaves(doc)) {
      const v = V[id], s = porItem[id] = id === VERIFICACAO ? completa ? 'ok' : 'falta' : v.sit, t = pergunta(doc, id).tipo; if (id === VERIFICACAO) continue;
      if (s === 'ok' && ['cl', 'numero', 'texto', 'foto'].includes(t)) totais.valor++; else totais[s === 'divergente' && v.temNok ? 'nok' : s]++;
      if (s === 'divergente') totais.abertas++;
      if (v.jaNok && s !== 'nok' && !(s === 'divergente' && v.temNok)) eraNok.push(id);   // houve NOK e ele não aparece na situação
    }
    const chegouDepois = doc.atrasadas.map(a => Object.assign({}, a, { difere: !tem(porItem, a.item) || porItem[a.item] !== a.v || divergem(V[a.item].respostas.slice(-1).concat(a), pergunta(doc, a.item).tipo) }));
    // relógio errado é a diferença entre mandar e receber; tempo parado na fila não conta
    const relogio = []; for (const k of ['respostas', 'atrasadas', 'resolvidas', 'conferencias', 'passos']) for (const x of doc[k]) if (x.enviadoEm) { const min = Math.round((Date.parse(x.recebidoEm) - Date.parse(x.enviadoEm)) / 60000); if (Math.abs(min) > 10) relogio.push({ id: x.id, porId: x.porId, aparelho: x.aparelho, min }); }
    const verificadoPor = unicos(Object.values(conferidas).map(c => c.porId)).sort();
    return { porItem, totais, verificado: completa || (verificadoPor.length ? 'parcial' : false), verificadoPor, chegouDepois, eraNok, conferidas, relogio };
  }
  /* tempo medido: {por, ordem, porItem: {<pergunta>: [{porId, s, v, id, aparelho, de, ate, pausas, conferir}]}, pessoas: [{porId, s, n, previstoMin}], s, corrido, n, de, conferir}
     ou null no checklist sem cronômetro. Tempo a conferir aparece em porItem e fica fora dos totais até alguém confirmar; conferir = quantos são.
     Vale a resposta que vale de cada pessoa; corrigida sem cronômetro, fica a última medida dela. n = atividades medidas de um total de "de".
     previstoMin soma o previsto só das atividades medidas que não são N/A. Sem medida nenhuma, s é null */
  function tempos(doc) {
    const crono = lerCrono(doc.crono); if (!crono) return null;
    const V = vigentes(doc), porItem = {}, P = new Map(), ids = chaves(doc).filter(id => id !== VERIFICACAO), medidas = new Map(), bons = []; let n = 0, conferir = 0;
    for (const r of doc.respostas) { const med = lerMedida(r.med), k = r.item + '|' + r.porId; if (med && !(medidas.has(k) && medidas.get(k).r > r.r)) medidas.set(k, { r: r.r, id: r.id, aparelho: r.aparelho, med }); }
    for (const id of ids) {
      const min = nu((pergunta(doc, id).q || {}).min) || 0, L = V[id].respostas.map(x => { const m = medidas.get(id + '|' + x.porId); return m && Object.assign({ porId: x.porId, v: x.v, id: m.id, aparelho: m.aparelho }, m.med, { conferir: m.med.conferir && !conferido(doc, m.id) ? m.med.conferir : '' }); }).filter(Boolean); if (!L.length) continue;
      porItem[id] = L; const B = L.filter(x => !x.conferir); conferir += L.length - B.length; if (B.length) n++; bons.push(...B);
      for (const x of B) { const p = P.get(x.porId) || { n: 0, previstoMin: 0 }; p.n++; if (x.v !== 'na') p.previstoMin += min; P.set(x.porId, p); }
    }
    const t = somaTempo(bons); return Object.assign(crono, { porItem, pessoas: t.pessoas.map(p => Object.assign(p, P.get(p.porId))), s: t.s, corrido: t.corrido, n, de: ids.length, conferir });
  }
  /* o que esta pessoa pode conferir, agrupado por quem fez; vistos volta igual no evento conferir */
  function podeConferir(doc, porId) {
    const V = vigentes(doc), pendentes = aConferir(doc, V), G = new Map();
    if (!FECHADO.includes(doc.status) && !deFora(doc, porId)) for (const id of pendentes) { const A = autores(V[id]); if (fizeram(V[id]).includes(porId)) continue; if (!G.has(A[0])) G.set(A[0], { deId: A[0], itens: [], vistos: {} }); const g = G.get(A[0]); g.itens.push(id); g.vistos[id] = V[id].vistos; }
    return { pode: G.size > 0, pessoas: Array.from(G.values()), pendentes };
  }
  const motivoDe = (doc, e, id) => txt(obj(e.motivos) && tem(e.motivos, id) ? e.motivos[id] : '') || txt(e.motivo) || ((doc.faltas.find(f => f.item === id) || {}).motivo || '');
  /* e: {motivo, motivos:{[id]:texto}, linhaToda}. Se ninguém do turno pode conferir o que falta, o preenchimento fecha e espera outra pessoa */
  function podeConcluir(doc, e) {
    e = obj(e) || {}; const V = vigentes(doc), L = chaves(doc).filter(id => id !== VERIFICACAO), faltam = L.filter(id => V[id].sit === 'falta'), divergentes = L.filter(id => V[id].sit === 'divergente'), conferir = aConferir(doc, V);
    const turno = unicos(doc.pessoas.concat(doc.respostas.map(r => r.porId))).filter(p => !deFora(doc, p)), linhaToda = typeof e.linhaToda === 'boolean' ? e.linhaToda : doc.linhaToda;
    const espera = conferir.length > 0 && doc.status === 'aberto' && conferir.every(id => turno.every(p => fizeram(V[id]).includes(p)));
    const erro = doc.status === 'cancelado' ? 'cancelado' : FECHADO.includes(doc.status) ? 'ja-concluido' : faltam.some(id => !motivoDe(doc, e, id)) ? 'falta-motivo' : divergentes.length ? 'divergente' : conferir.length && !espera ? 'falta-conferir' : typeof linhaToda !== 'boolean' ? 'linha-toda' : '';
    return { ok: !erro, erro, faltam, divergentes, conferir, linhaToda, status: erro ? doc.status : espera ? 'aguardando-conferencia' : faltam.length ? 'encerrado-falta' : 'concluido' };
  }

  /* ---- eventos ---- */
  /* valor, peça, tempo e fotos conforme o tipo da pergunta; volta {erro} ou {campos} */
  function lerResposta(p, e, resolve) {
    const c = { v: e.v, obs: txt(e.obs), valor: txt(e.valor), foto: unicos(lst(e.foto).map(txt)), semFoto: txt(e.semFoto) }; if (!['ok', 'nok', 'na'].includes(c.v)) return { erro: 'invalido' };
    if (c.obs.length > 300) return { erro: 'obs-longa' }; if (c.v === 'nok' && !c.obs) return { erro: 'obs' }; if (c.valor.length > 300) return { erro: 'valor' };
    if (c.foto.length > 3 || c.foto.some(f => !COD.test(f)) || c.semFoto.length > 300) return { erro: 'foto' };
    if (!resolve && ((c.v === 'nok' && !c.foto.length && !c.semFoto) || (c.v === 'ok' && p.tipo === 'foto' && !c.foto.length))) return { erro: 'foto' };
    if (p.tipo === 'cl') {
      const n = num(c.valor), a = num(p.q.min), b = num(p.q.max), faixa = a != null && b != null; if ((c.v === 'ok' && !c.valor) || (c.valor && faixa && n == null)) return { erro: 'valor' };
      c.fora = faixa && n != null ? n < a || n > b : null;   // null = sem faixa ou sem valor, nunca "fora"
    }
    if ((p.tipo === 'numero' && (c.v === 'ok' || c.valor) && num(c.valor) == null) || (p.tipo === 'texto' && c.v === 'ok' && !c.valor)) return { erro: 'valor' };
    if (p.tipo === 'qua') { const t = txt(e.tempo), n = num(t); if (t && (n == null || n < 0 || n > 600)) return { erro: 'tempo' }; c.peca = txt(e.peca).slice(0, 300); c.tempo = t; }
    return { campos: c };
  }
  const LISTA_DE = { responder: ['respostas', 'atrasadas', 'passos'], resolver: ['resolvidas'], conferir: ['conferencias'], grupo: ['passos'], concluir: ['passos'], editar: ['passos'] };
  /* o reenvio traz a mesma resposta: resultado, observação, valor, fotos e medidas */
  const mesmaResposta = (r, e) => r.item === txt(e.item) && r.v === e.v && ['obs', 'valor', 'semFoto'].every(k => r[k] === txt(e[k])) && JSON.stringify(r.foto) === JSON.stringify(unicos(lst(e.foto).map(txt))) && (r.pede == null || r.pede === txt(e.pede)) && (r.peca == null || (r.peca === txt(e.peca).slice(0, 300) && r.tempo === txt(e.tempo)));
  /* evento já recebido: {reg, lista, igual}. O mesmo id com outro conteúdo é conflito */
  function jaVeio(doc, e) {
    for (const k of ['respostas', 'atrasadas', 'resolvidas', 'conferencias', 'passos']) { const reg = doc[k].find(x => x.id === e.id); if (reg) return { reg, lista: k, igual: LISTA_DE[e.acao].includes(k) && reg.porId === e.porId && (reg.acao === 'tempo' ? reg.resposta === txt(e.confirma) : (k !== 'passos' || reg.acao === e.acao) && (reg.item == null || mesmaResposta(reg, e))) }; }
    return null;
  }

  /* pedidos de ação e OS que valem agora: os dos NOK em vigor e, no checklist já fechado, os dos NOK que chegaram depois. Um por pergunta e tipo, do primeiro que pediu.
     NOK corrigido ou resolvido como OK ou N/A tira o pedido. Sem pedir, o documento fica como sempre */
  function contaPedidos(d) {
    if (d.pedir !== true) return;
    const V = vigentes(d), L = []; for (const id of Object.keys(V)) if (!V[id].resolucao || V[id].sit === 'nok' || V[id].sit === 'divergente') L.push(...V[id].respostas);
    const P = []; for (const r of L.concat(d.atrasadas.filter(x => x.porque === 'concluido' && tem(V, x.item)))) if (r.v === 'nok' && r.pede && !P.some(p => p.item === r.item && p.tipo === r.pede)) P.push({ item: r.item, tipo: r.pede, porId: r.porId, em: r.em || r.recebidoEm });
    if (P.length || d.pedidos) d.pedidos = P;
  }

  /* cada ação mexe na cópia d e volta o resultado; m traz {reg: registro comum, rev, gente, conhece} */
  const ACOES = {
    responder(d, e, m) {
      // confirma: id da resposta cujo tempo estava a conferir. Não é resposta: não muda o que vale nem a conferência dos itens, e vale também no checklist já concluído
      if (e.confirma != null) {
        const r = d.respostas.find(x => x.id === txt(e.confirma)); if (!r || r.item !== txt(e.item)) return nega('item'); if (d.status === 'cancelado') return nega('cancelado');
        if (!r.med || !r.med.conferir || conferido(d, r.id)) return { ok: true, semEfeito: true };
        d.passos.push(Object.assign(m.reg, { acao: 'tempo', item: r.item, resposta: r.id })); return { ok: true };
      }
      const id = txt(e.item), p = pergunta(d, id), tirada = !p && d.tiradas.find(t => t.item === id && !t.voltou); if (!p && !tirada) return nega('item'); if (id === VERIFICACAO) return nega('conferencia');
      const x = lerResposta(p || { tipo: tirada.tipo, q: tirada.q }, e); if (x.erro) return nega(x.erro);
      // chegou atrasada: o mesmo aparelho já mandou uma mais nova, então só entra no histórico
      const velha = d.respostas.some(r => r.item === id && r.porId === m.reg.porId && r.aparelho === m.reg.aparelho && r.seq > m.reg.seq);
      const antes = p && !velha && vigentes(d)[id].respostas.find(r => r.porId === m.reg.porId); if (antes && antes.v === 'nok' && x.campos.v !== 'nok' && !x.campos.obs) return nega('obs');
      const med = lerMedida(e.med), reg = Object.assign(m.reg, { item: id }, x.campos, med ? { med: marcaTempo(med, ((p || tirada).q || {}).min) } : {}); if (antes && x.campos.v !== 'nok' && (antes.v === 'nok' || antes.eraNok)) reg.eraNok = true;
      if (d.pedir === true && x.campos.v === 'nok' && ['acao', 'os'].includes(e.pede)) reg.pede = e.pede;
      const porque = FECHADO.includes(d.status) ? d.status === 'cancelado' ? 'cancelado' : 'concluido' : tirada ? 'retirada' : '';
      if (porque) { d.atrasadas.push(Object.assign(reg, { porque })); return { ok: true, atrasada: true, porque }; }
      d.respostas.push(reg); return { ok: true };
    },
    grupo(d, e, m) {
      const g = d.grupos.find(x => x.id === e.grupo); if (!g) return nega('item'); const porIds = e.porIds == null ? [m.reg.porId] : unicos(lst(e.porIds).map(txt)); if (porIds.some(p => p !== m.reg.porId && !m.conhece(p))) return nega('pessoa');
      const superado = d.passos.some(x => x.acao === 'grupo' && x.grupo === g.id && x.aparelho === m.reg.aparelho && x.seq > m.reg.seq);
      if (!superado) Object.assign(g, { porIds, r: m.rev }); d.passos.push(Object.assign(m.reg, { acao: 'grupo', grupo: g.id, porIds })); return superado ? { ok: true, superado } : { ok: true };
    },
    resolver(d, e, m) {
      const id = txt(e.item), p = pergunta(d, id); if (!p) return nega('item'); const v = vigentes(d)[id]; if (v.sit !== 'divergente') return nega('sem-divergencia', { situacao: v.sit });
      if (!Array.isArray(e.vistos)) return nega('invalido'); if (!mesmos(unicos(e.vistos), v.vistos)) return nega('desatualizado', { itens: [id] });
      const x = lerResposta(p, e, true); if (x.erro) return nega(x.erro); if (v.temNok && x.campos.v !== 'nok' && !x.campos.obs) return nega('obs');
      d.resolvidas.push(Object.assign(m.reg, { item: id }, x.campos, { vistos: v.vistos })); return { ok: true };
    },
    conferir(d, e, m) {
      const itens = unicos(lst(e.itens).map(txt)), deId = txt(e.deId), vistos = obj(e.vistos), V = vigentes(d); if (!itens.length || !deId || !vistos || itens.some(i => !tem(vistos, i) || !Array.isArray(vistos[i]))) return nega('invalido');
      if (lst(m.gente).length && !m.conhece(m.reg.porId)) return nega('sem-permissao'); const quais = f => itens.filter(f), velho = i => !mesmos(unicos(vistos[i]), V[i].vistos), ruim = quais(i => !d.lista.some(x => x.id === i && confere(x))); if (ruim.length) return nega('item', { itens: ruim });
      for (const [erro, f] of [['sem-resposta', i => V[i].sit === 'falta'], ['propria-resposta', i => fizeram(V[i]).includes(m.reg.porId)], ['divergente', i => V[i].sit === 'divergente' && !velho(i)], ['invalido', i => !autores(V[i]).includes(deId)]]) { const L = quais(f); if (L.length) return nega(erro, { itens: L }); }
      const velhos = quais(velho), bons = quais(i => !velho(i)); if (!bons.length) return nega('desatualizado', { itens: velhos });
      d.conferencias.push(Object.assign(m.reg, { deId, itens: bons, vistos: Object.fromEntries(bons.map(i => [i, V[i].vistos])) })); return velhos.length ? { ok: true, desatualizados: velhos } : { ok: true };
    },
    concluir(d, e, m) {
      const quem = m.reg.porId; if (d.status === 'aguardando-conferencia' && quem === d.preenchidaPorId && aConferir(d, vigentes(d)).length) return { ok: true, semEfeito: true };
      const p = podeConcluir(d, e); if (p.erro) return nega(p.erro, { faltam: p.faltam, divergentes: p.divergentes, conferir: p.conferir });
      for (const id of p.faltam) { const motivo = motivoDe(d, e, id).slice(0, 300), f = d.faltas.find(x => x.item === id); if (!f) d.faltas.push({ id, item: id, motivo, porId: quem, r: m.rev }); else if (f.motivo !== motivo) Object.assign(f, { motivo, porId: quem, r: m.rev }); }
      for (const f of d.faltas) if (!f.respondida && !p.faltam.includes(f.item) && pergunta(d, f.item)) Object.assign(f, { respondida: true, r: m.rev });
      d.status = p.status; d.linhaToda = p.linhaToda; const espera = p.status === 'aguardando-conferencia'; if (!d.preenchidaPorId) { d.preenchidaPorId = quem; d.preenchidaEm = m.reg.recebidoEm; } if (!espera) { d.concluidaPorId = quem; d.concluidaEm = m.reg.recebidoEm; }
      d.passos.push(Object.assign(m.reg, { acao: 'concluir', status: p.status })); return { ok: true };
    },
    editar(d, e, m) {
      if (!m.gente) return nega('sem-cadastro'); if (!m.gente.some(g => g.id === m.reg.porId && g.enviar === true)) return nega('sem-permissao');
      const base = nu(e.base); if (!Number.isInteger(base) || base < 1 || base > d.rev) return nega('invalido', { campo: 'base' }); if (d.passos.some(x => x.acao === 'editar' && x.r > base)) return nega('conflito');
      const reg = Object.assign(m.reg, { acao: 'editar' }), r = m.rev;
      if (e.cancelar === true) { d.status = 'cancelado'; d.passos.push(Object.assign(reg, { cancelar: true, motivo: txt(e.motivo).slice(0, 300) })); return { ok: true }; }
      const inc = obj(e.incluir) || {}, itens = lst(inc.itens).filter(obj).map(congelar), cl = lst(inc.cl).filter(obj).map(congelarCl).filter(c => !d.cl.some(x => x.id === c.id)), avulsas = lerAvulsas(inc.avulsas), tirar = unicos(lst(e.tirar).map(txt));
      if (!itens.length && !cl.length && !avulsas.length && !tirar.length && e.prazo == null && e.pessoas == null && e.nome == null) return nega('invalido', { campo: 'mudança' });
      const fixas = tirar.filter(fixa); if (fixas.length) return nega('base-fixa', { itens: fixas }); const respondida = id => d.respostas.some(x => x.item === id), com = tirar.filter(respondida); if (com.length) return nega('respondida', { itens: com });
      const sai = tirar.filter(id => !d.tiradas.some(t => t.item === id && !t.voltou)), nada = sai.filter(id => !pergunta(d, id)); if (nada.length) return nega('item', { itens: nada });
      if (itens.some(itemRuim) || cl.some(c => !COD.test(c.id)) || avulsas.some(avulsaRuim)) return nega('invalido', { campo: 'incluir' });
      const tira = id => { const p = pergunta(d, id), t = d.tiradas.find(x => x.item === id), n = { id, item: id, tipo: p.tipo, q: p.q, porId: reg.porId, voltou: false, r }; if (t) Object.assign(t, n); else d.tiradas.push(n);
        d.lista = d.lista.filter(x => x.id !== id); d.avulsas = d.avulsas.filter(x => x.id !== id); d.cl = d.cl.filter(x => 'cl|' + x.id !== id); for (const g of d.grupos) if (g.itens.includes(id)) Object.assign(g, { itens: g.itens.filter(i => i !== id), r }); };
      sai.forEach(tira); const r_ = x => Object.assign(x, { r }), voltam = chaves({ lista: itens, cl, avulsas });
      d.lista.push(...itens.map(r_)); d.cl.push(...cl.map(r_)); d.avulsas.push(...avulsas.map(r_)); const todas = chaves(d); if (new Set(todas).size < todas.length) return nega('invalido', { campo: 'incluir' });
      for (const t of d.tiradas) if (voltam.includes(t.item)) Object.assign(t, { voltou: true, r });
      for (const i of itens) { let g = d.grupos.find(x => x.eq === i.equip); if (!g) d.grupos.push(g = { id: 'g' + (d.grupos.length + 1) + '-' + r, eq: i.equip, itens: [], porIds: [] }); Object.assign(g, { itens: g.itens.concat(i.id), r }); }
      // sem atividade de Center Line desse nível, o parâmetro sem resposta sai junto
      const n = nivelCl(d.lista); d.cl.filter(c => c.nivel > n && !respondida('cl|' + c.id)).forEach(c => tira('cl|' + c.id));
      if (d.lista.every(i => fixa(i.id)) && !d.avulsas.length) return nega('vazio');
      if (e.nome != null) { const nome = txt(e.nome); if (nome.length < 3 || nome.length > 60) return nega('invalido', { campo: 'nome' }); d.nome = nome; }
      if (e.prazo != null) { if (!instante(e.prazo)) return nega('invalido', { campo: 'prazo' }); d.prazo = txt(e.prazo); }
      if (e.pessoas != null) { const P = unicos(lst(e.pessoas).map(txt)); if (!P.length) return nega('invalido', { campo: 'pessoas' }); const fora = P.filter(p => !m.conhece(p)); if (fora.length) return nega('pessoa', { pessoas: fora });
        const saem = d.pessoas.filter(p => !P.includes(p)); d.pessoas = P; for (const g of d.grupos) if (g.porIds.some(p => saem.includes(p))) Object.assign(g, { porIds: g.porIds.filter(p => !saem.includes(p)), r }); }
      if (d.status === 'aguardando-conferencia' && voltam.length) Object.assign(d, { status: 'aberto', linhaToda: null, preenchidaPorId: '', preenchidaEm: '' });   // pergunta nova reabre o preenchimento
      d.passos.push(Object.assign(reg, { tirar: sai, incluir: voltam })); return { ok: true };
    }
  };
  /* um evento por vez, na ordem de chegada. Recusado ou repetido: devolve o mesmo doc, com mudou:false. Nunca lança */
  function aplicar(doc, evento, op) {
    try { return aplicarUm(doc, evento, obj(op) || {}); } catch (x) { return { doc, mudou: false, resultado: nega('invalido', { campo: 'interno', detalhe: String(x && x.message) }) }; }
  }
  function aplicarUm(doc, evento, op) {
    const { agora, enviadoEm } = op, gente = cadastro(op.gente), fica = resultado => ({ doc, mudou: false, resultado }), e = obj(evento), limpo = v => typeof v === 'string' && v === v.trim();
    if (obj(doc) && nu(doc.regras) > VERSAO) return fica(nega('versao')); if (docRuim(doc)) return fica(nega('invalido', { campo: 'documento' }));
    if (!e || !limpo(e.id) || !COD.test(e.id) || !limpo(e.acao) || !tem(ACOES, e.acao) || !instante(agora) || !limpo(e.porId)) return fica(nega('invalido')); const porId = e.porId; if (!porId || porId.length > 40) return fica(nega('pessoa'));
    if (!Number.isSafeInteger(e.seq) || e.seq < 0) return fica(nega('invalido', { campo: 'seq' }));
    const veio = jaVeio(doc, e); if (veio) return fica(veio.igual ? Object.assign({ ok: true, repetido: true, rev: doc.rev, status: doc.status }, veio.lista === 'atrasadas' ? { atrasada: true } : {}) : nega('conflito'));
    if (FECHADO.includes(doc.status) && e.acao !== 'responder') {
      if (doc.status === 'cancelado') return fica(nega('cancelado')); if (e.acao === 'concluir' && porId === doc.concluidaPorId) return fica({ ok: true, semEfeito: true, rev: doc.rev, status: doc.status });
      return fica(nega('ja-concluido', { porId: doc.concluidaPorId, em: doc.concluidaEm }));
    }
    const d = copia(doc), rev = doc.rev + 1, env = e.enviadoEm || enviadoEm, noCadastro = p => !gente || gente.some(g => g.id === p);
    const reg = { id: e.id, porId, em: instante(e.em) ? e.em : '', recebidoEm: agora, aparelho: txt(e.aparelho).slice(0, 60), seq: e.seq, r: rev }; if (instante(env)) reg.enviadoEm = env; if (!noCadastro(porId)) reg.foraCadastro = true;
    const res = ACOES[e.acao](d, e, { reg, rev, gente, conhece: p => noCadastro(p) || doc.pessoas.includes(p) });
    if (!res.ok) return fica(res); if (res.semEfeito) return fica(Object.assign(res, { rev: doc.rev, status: doc.status }));
    contaPedidos(d); d.rev = rev; return { doc: d, mudou: true, resultado: Object.assign(res, { rev, status: d.status }) };
  }
  /* o que entrou ou mudou depois de rev: o cabeçalho inteiro e, das listas, só os registros novos. rev 0, inválida ou maior que a atual traz tudo.
     Para juntar, use juntar(): primeiro sai de lista, cl e avulsas tudo o que veio em tiradas, com ou sem voltou; depois entram os registros */
  function mudancas(doc, rev) {
    const m = {}, de = nu(rev) >= 0 && nu(rev) <= doc.rev ? nu(rev) : 0; for (const k of Object.keys(doc)) m[k] = LISTAS.includes(k) ? doc[k].filter(x => x.r > de) : doc[k]; return m;
  }
  /* cópia local + mudancas(doc, rev da cópia) = doc, na mesma ordem. Resposta mais velha que a cópia não muda nada. Não altera o recebido */
  function juntar(local, m) {
    if (!obj(m) || (obj(local) && local.rev > m.rev)) return obj(local) ? copia(local) : null; const n = obj(local) ? copia(local) : {}, novo = copia(m), sai = lst(novo.tiradas).map(t => t.item);
    for (const k of Object.keys(novo)) {
      if (!LISTAS.includes(k)) { n[k] = novo[k]; continue; }
      const L = lst(n[k]).filter(x => !(k === 'cl' ? sai.includes('cl|' + x.id) : ['lista', 'avulsas'].includes(k) && sai.includes(x.id)));
      for (const x of novo[k]) { const p = L.findIndex(y => y.id === x.id); if (p < 0) L.push(x); else L[p] = x; } n[k] = L;
    }
    return n;
  }
  return { VERSAO, num, montar, ordenar, minutos, dividir, centerline, validarEnvio, aplicar, vigentes, situacao, podeConferir, podeConcluir, mudancas, juntar, lerCrono, lerMedida, tempoAlto, conferido, partes, unir, somaTempo, tempos };
}
/* /TURNO_REGRAS */

// Regras dos avisos: cópia do bloco celular/avisos-regras da Plataforma.html. Não editar aqui: node scripts/receptor-regras.mjs
/* AVISOS_REGRAS */
/* Avisos do Linha · regras puras, iguais no celular e no receptor do Drive (Apps Script V8).
   Sem tela, rede ou relógio: a hora entra por parâmetro, sempre local, em texto AAAA-MM-DDTHH:MM. Pessoa sempre pelo ID.
   Lembrete ao técnico (man): o que ficou aberto no turno dele, antes do fim e depois do fim. */
function contratoAvisos() {
  const VERSAO = 1, FOLGA = 120, DURA = 30;   // FOLGA: o turno já conta 2 h antes de começar; DURA: tempo em que o lembrete de depois ainda sai
  const PADRAO = { man: { on: true, antes: true, depois: true, antesMin: 30, depoisMin: 60 }, chkEnviado: { on: true }, chkConcluido: { on: true }, chkPrazo: { on: true }, turnoFechado: { on: true }, aberto12h: { on: false }, versao: { on: false }, desafioNok: { on: false } };
  /* "Continua no próximo turno" (mm.continua) e o motivo que o atendimento pendente já guarda (motivoPend, os mesmos códigos de MM.faltas) */
  const MOTIVOS = [['peca', 'Aguardando peça'], ['parada', 'Parada da linha'], ['terceiro', 'Terceiro'], ['turno', 'Passado ao próximo turno'], ['outro', 'Outro']];
  const PEND = { peca: 'Aguardando peça', parada: 'Aguardando parada', terceiro: 'Aguardando terceiro', outro: 'Outro' }, MOTIVOS_PEND = Object.keys(PEND);

  const txt = v => v == null || typeof v === 'object' ? '' : String(v).trim(), lst = v => Array.isArray(v) ? v : [];
  const p2 = n => String(n).padStart(2, '0');
  const ms = t => { const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d):(\d\d))?/.exec(txt(t)); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : NaN; };
  const jlo = n => { const d = new Date(n); return d.getUTCFullYear() + '-' + p2(d.getUTCMonth() + 1) + '-' + p2(d.getUTCDate()) + 'T' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()); };
  const mais = (t, min) => jlo(ms(t) + min * 60000), dia = t => txt(t).slice(0, 10);
  const hm = s => { const m = /^(\d{1,2}):(\d\d)/.exec(txt(s)); return m ? +m[1] * 60 + +m[2] : null; };

  /* inícios do turno na data, pela vigência e pelo dia da semana; fim menor ou igual ao início termina no dia seguinte */
  function turnosDe(jornadas, turno, d) {
    const sem = new Date(ms(d)).getUTCDay();
    return lst(jornadas).filter(j => j && txt(j.c) === turno && (!j.de || j.de <= d) && (!j.ate || d <= j.ate) && (!lst(j.dias).length || lst(j.dias).map(Number).includes(sem)))
      .map(j => { const a = hm(j.i), b = hm(j.f); return a == null || b == null ? null : { dia: d, turno, ini: mais(d, a), fim: mais(d, b + (b <= a ? 1440 : 0)) }; }).filter(Boolean);
  }
  /* o turno mais recente da pessoa que já começou (ou começa em até 2 h), até 7 dias para trás */
  function janela(o) {
    const turno = txt(o && o.turno), agora = txt(o && o.agora); if (!turno || !Number.isFinite(ms(agora))) return null;
    const hoje = dia(agora), em = n => turnosDe(o.jornadas, turno, dia(mais(hoje, n * 1440))); let w = null;
    for (let n = 1; n >= -7 && !w; n--) for (const t of em(n)) if (mais(t.ini, -FOLGA) <= agora && (!w || t.ini > w.ini)) w = t;
    if (!w) return null;
    let prox = ''; for (let n = -7; n <= 14 && !prox; n++) for (const t of em(n)) if (t.ini > w.ini && (!prox || t.ini < prox)) prox = t.ini;
    return { dia: w.dia, turno: w.turno, ini: w.ini, fim: w.fim, prox };
  }

  const motivoPend = x => { const m = txt(x && x.motivoPend); return x && x.sit === 'pendente' && MOTIVOS_PEND.includes(m) ? m : ''; };
  /* continua, com motivo em texto: da marca (c) ou do próprio atendimento pendente (x) */
  const motivoTxt = c => { const k = txt(c && c.motivo), n = (MOTIVOS.find(m => m[0] === k) || [])[1] || '', t = txt(c && c.txt); return n && t ? n + ' · ' + t : n || t; };
  const motivoPendTxt = x => PEND[motivoPend(x)] || '';

  /* o que a pessoa tem aberto, por grupo. Item sem ID de técnico ou de outra pessoa fica fora.
     motivo = pendente que já diz por que ficou pendente: vale como "continua" e não entra no aviso. antes = de turnos anteriores. */
  function abertos(o) {
    const r = { fechar: [], falta: [], rotina: [], continua: [], motivo: [], antes: [] }, eu = txt(o && o.porId), w = (o && o.janela) || null; if (!eu) return r;
    /* o turno começa 2 h antes, ou de manhã no mesmo dia (quem trocou de turno no meio do dia leva o que abriu); na noite, só depois do fim da noite anterior */
    const manha = w && w.dia + 'T' + (dia(w.fim) === w.dia ? '00:00' : w.fim.slice(11)), folga = w && mais(w.ini, -FOLGA), desde = w && (manha < folga ? manha : folga);
    for (const x of lst(o.itens)) {
      if (!x || !txt(x.id) || txt(x.tecId) !== eu) continue;
      const c = x.continua, marcado = !!c && (!w || (c.dia === w.dia && txt(c.turno) === w.turno));   // sem horário do turno no celular, a marca vale enquanto existir
      if (x.k === 'rt') {
        if (x.fechada) continue;
        if (marcado) r.continua.push(x.id);
        else if (!w || x.d === w.dia) r.rotina.push(x.id);
        else if (x.d < w.dia) r.antes.push(x.id);
        else if (x.d === dia(w.fim) && txt(x.criadaEm) && x.criadaEm < w.fim) r.rotina.push(x.id);   // turno que cruza a meia-noite: o app abre outra rotina na data nova
        continue;
      }
      const g = x.sit === 'pendente' || (x.ini && !x.fim) ? 'fechar' : x.fim && x.falta ? 'falta' : ''; if (!g) continue;
      const quando = txt(x.ini) || txt(x.criadaEm);
      r[marcado ? 'continua' : motivoPend(x) ? 'motivo' : w && quando && quando < desde ? 'antes' : g].push(x.id);
    }
    return r;
  }

  const minutos = (v, padrao) => v != null && v !== '' && Number.isFinite(+v) && +v > 0 ? +v : padrao;
  const faixas = (w, man) => { const m = man || {}; return !w ? [] : [
    { h: 'antes', de: mais(w.fim, -minutos(m.antesMin, PADRAO.man.antesMin)), ate: w.fim, on: m.antes !== false },
    { h: 'depois', de: mais(w.fim, minutos(m.depoisMin, PADRAO.man.depoisMin)), ate: mais(w.fim, minutos(m.depoisMin, PADRAO.man.depoisMin) + DURA), on: m.depois !== false }]; };
  /* só os horários ligados */
  const horarios = (w, man) => man && man.on === false ? [] : faixas(w, man).filter(f => f.on).map(f => ({ h: f.h, de: f.de, ate: f.ate }));

  function decide(o) {
    const nao = (motivo, h) => ({ h: h || '', enviar: false, generico: false, motivo }), w = o.janela, man = o.man || PADRAO.man, a = o.abertos || {};
    if (man.on === false) return nao('desligado');
    if (!w) return nao('sem-turno');
    const f = faixas(w, man).find(x => o.agora >= x.de && o.agora <= x.ate);
    if (!f) return nao('fora-de-hora');
    if (!f.on) return nao('desligado', f.h);
    if (lst(o.enviados).includes(f.h)) return nao('ja-enviado', f.h);
    if (['fechar', 'falta', 'rotina'].some(k => lst(a[k]).length)) return { h: f.h, enviar: true, generico: false, motivo: 'aberto' };
    const c = o.contato, sabe = c && txt(c.em) >= mais(w.ini, -FOLGA) && typeof c.fila === 'number';   // fila ausente é não saber, não é zero
    if (!sabe) return nao('sem-contato', f.h);
    return c.fila > 0 ? { h: f.h, enviar: true, generico: true, motivo: 'fila' } : nao('nada-aberto', f.h);
  }

  /* partes do texto: grupo zerado ou sem número não aparece */
  function partes(d) {
    const n = k => { const v = d && d[k]; return typeof v === 'number' && v > 0 ? v : 0; }, r = [];
    if (n('fechar')) r.push(n('fechar') + ' para fechar');
    if (n('falta')) r.push(n('falta') + ' com dado faltando');
    if (n('rotina')) r.push(n('rotina') > 1 ? n('rotina') + ' rotinas abertas' : 'rotina aberta');
    return r;
  }
  /* o texto aparece na tela bloqueada: números, nome do checklist, turno e prazo; nunca pessoa. O que não veio, ou é zero, não aparece.
     d.turnoNome é o nome do turno neste celular; sem ele vale o código */
  const RESULTADO = [['feitos', 'feito', 'feitos'], ['nok', 'NOK', 'NOK'], ['na', 'N/A', 'N/A'], ['faltas', 'sem resposta', 'sem resposta']];
  const SITUACAO = { concluido: 'Checklist concluído', 'encerrado-falta': 'Checklist encerrado com falta', 'aguardando-conferencia': 'Checklist aguardando conferência' };
  const ddmm = t => /^\d{4}-\d\d-\d\d/.test(txt(t)) ? txt(t).slice(8, 10) + '/' + txt(t).slice(5, 7) : '';
  const hora = t => /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(txt(t)) ? txt(t).slice(11, 16) + ' de ' + ddmm(t) : '';
  function texto(ev, d) {
    const x = d || {}, nome = txt(x.nome), turno = txt(x.turnoNome) || (txt(x.turno) ? 'turno ' + txt(x.turno) : ''), veja = 'Abra o Linha para ver.';
    const res = RESULTADO.filter(r => typeof x[r[0]] === 'number' && x[r[0]] > 0).map(r => x[r[0]] + ' ' + (x[r[0]] === 1 ? r[1] : r[2])).join(', '), dito = [nome, res].filter(Boolean).join(': ');
    if (ev === 'man') { const p = partes(d); return { titulo: 'Atendimentos do turno', corpo: p.length ? (d.h === 'depois' ? 'Turno terminou: ' : 'Turno terminando: ') + p.join(', ') + '.' : 'Confira os atendimentos do turno no Linha.' }; }
    if (ev === 'chkEnviado') { const p = [nome, turno, hora(x.prazo) && 'até ' + hora(x.prazo)].filter(Boolean).join(', '); return { titulo: 'Novo checklist', corpo: p ? p + '.' : veja }; }
    if (ev === 'chkConcluido') return { titulo: SITUACAO[txt(x.sit)] || 'Checklist do turno', corpo: dito ? dito + '.' : veja };
    if (ev === 'chkPrazo') return { titulo: 'Checklist com prazo vencido', corpo: [dito, txt(x.sit) === 'aguardando-conferencia' ? 'Falta conferir' : '', hora(x.prazo) && 'Prazo era ' + hora(x.prazo)].filter(Boolean).map(t => t + '.').join(' ') || veja };
    if (ev === 'desafioNok') return { titulo: 'Desafio reprovado', corpo: [txt(x.desafio), nome && 'no ' + nome].filter(Boolean).join(', ') + (txt(x.desafio) || nome ? '. ' : '') + 'Siga o procedimento oficial.' };
    if (ev === 'turnoFechado') return { titulo: 'Turno fechado', corpo: turno ? 'Operação: ' + turno + (ddmm(x.dia) ? ' de ' + ddmm(x.dia) : '') + '.' : veja };
    if (ev === 'aberto12h') {
      const q = v => typeof v === 'number' && v > 0 ? v : 0, n = q(x.abertos), s = q(x.seus), fim = n === 1 ? ' atendimento aberto há mais de 12 h' : ' atendimentos abertos há mais de 12 h';
      return { titulo: 'Atendimento aberto', corpo: !n ? 'Há atendimento aberto há mais de 12 h.' : s >= n ? 'Você tem ' + n + fim + '.' : n + fim + (s ? ', ' + s + (s === 1 ? ' seu' : ' seus') : ' na equipe') + '.' };
    }
    if (ev === 'versao') return { titulo: 'Versão nova do Linha', corpo: (txt(x.versao) ? 'Versão ' + txt(x.versao) + ' publicada. ' : '') + 'Abra o app e toque em Atualizar agora.' };
    return { titulo: 'Linha', corpo: 'Há novidade no Linha.' };
  }
  return { VERSAO, PADRAO, MOTIVOS, MOTIVOS_PEND, motivoPend, motivoTxt, motivoPendTxt, janela, abertos, horarios, decide, partes, texto };
}
/* /AVISOS_REGRAS */
