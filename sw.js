const C='linha-4.0.30',A=['./','index.html','manifest.webmanifest','icone-192.png','icone-512.png','icone-maskable-512.png','icone-apple-180.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>/^linha-/.test(x)&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('/versao.json'))return;
 const guardada=()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('index.html'):Response.error()));
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&r.type==='basic'){if(u.searchParams.has('av'))return r;const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}else if(!r.ok)return guardada().then(g=>g.type==='error'?r:g);return r}).catch(guardada))});

/* ---- avisos com o app fechado ---- */
const AV=(()=>{try{
/* Avisos do Linha · regras puras, iguais no celular e no receptor do Drive (Apps Script V8).
   Sem tela, rede ou relógio: a hora entra por parâmetro, sempre local, em texto AAAA-MM-DDTHH:MM. Pessoa sempre pelo ID.
   Lembrete ao técnico (man): o que ficou aberto no turno dele, antes do fim e depois do fim. */
function contratoAvisos() {
  const VERSAO = 1, FOLGA = 120, DURA = 30;   // FOLGA: o turno já conta 2 h antes de começar; DURA: tempo em que o lembrete de depois ainda sai
  const PADRAO = { man: { on: true, antes: true, depois: true, antesMin: 30, depoisMin: 60 }, chkEnviado: { on: true }, chkConcluido: { on: true }, chkPrazo: { on: true }, turnoFechado: { on: true }, aberto12h: { on: false }, versao: { on: false } };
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
/* avisos com o app fechado (24/12/2026): decisões puras, as mesmas no app e no service worker (sw.js da página publicada). Sem tela, rede ou relógio.
    REGRA DE NÃO RECEBER EM DOBRO. Um evento tem uma chave só (k, a do receptor), e os vistos ficam no aparelho (IndexedDB linha-avisos).
    1. App à vista e respondendo: quem avisa é a faixa dentro dele. A notificação que o navegador exige sai calada e é tirada na hora.
    2. App fechado, oculto ou sem responder: sai a notificação, uma por evento.
    3. Ao abrir o app, a faixa mostra o que ainda não foi visto; quando ela aparece inteira, a notificação do mesmo evento sai da bandeja.
    4. Tocar na notificação ou ver a faixa conta como visto: não volta em nenhum dos dois. Outro push sem nada novo reaproveita a última notificação, calada. */
 function contratoPush(R) {
   const txt = v => v == null || typeof v === 'object' ? '' : String(v).trim(), lst = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
   const MODS = ['man', 'chk', 'ges'], COD = /^[A-Za-z0-9][\w.-]{0,59}$/, ABERTO = ['aberto', 'aguardando-conferencia'], VELHO_MAN = 2 * 36e5, DIA = 864e5;
   const MOTIVO = {
     site: 'Avisos com o app fechado só funcionam no app aberto pela página publicada do Linha. Aqui eles aparecem dentro do app.',
     iphone: 'No iPhone, os avisos só funcionam com o app na Tela de Início. No Safari, toque em Compartilhar e em Adicionar à Tela de Início. Depois abra o Linha por ela.',
     navegador: 'Este navegador não recebe avisos. No Android, use o Chrome. No iPhone, é preciso iOS 16.4 ou mais novo.',
     drive: 'Este celular não está ligado ao Drive. Receba o QR privado da plataforma.',
     pessoa: 'Informe acima quem usa este celular para receber avisos.',
     perfil: 'Seu perfil não tem no celular nenhum módulo com avisos.',
     'negado-android': 'As notificações do Linha estão bloqueadas neste celular. Segure o ícone do Linha, toque em Informações do app, depois em Notificações, e permita. Se o Linha abre no navegador, toque no cadeado ao lado do endereço, em Permissões. Depois volte aqui.',
     'negado-iphone': 'As notificações do Linha estão bloqueadas neste iPhone. Abra Ajustes, Notificações, Linha, e ligue Permitir Notificações. Depois volte aqui.',
     rede: 'Sem resposta do Drive. Com sinal, abra Dados e envio de novo.',
     receptor: 'O receptor do Drive ainda não envia avisos. Ele precisa ser atualizado para a versão 8. Avise a Administração.',
     chave: 'O receptor do Drive está sem a chave dos avisos. Avise a Administração.' };
   /* por que não dá para ligar, na ordem em que a pessoa resolve; cod vazio = dá.
      e: { site, ios, tela (instalado), suporta, drive, eu, mods, permissao, v (versão do receptor; null = não respondeu), pub } */
   function motivo(e) {
     const cod = !e.site ? 'site' : e.ios && !e.tela ? 'iphone' : !e.suporta ? 'navegador' : !e.drive ? 'drive' : !e.eu ? 'pessoa' : !lst(e.mods).length ? 'perfil'
       : e.permissao === 'denied' ? (e.ios ? 'negado-iphone' : 'negado-android') : e.pub ? '' : e.v == null ? 'rede' : e.v < 8 ? 'receptor' : 'chave';
     return { cod, txt: MOTIVO[cod] || '' };
   }
 
   /* para onde o toque leva: man (lista do que falta), chk, chk/<id> ou ges. Outra coisa não leva a lugar nenhum */
   function rota(r) {
     const p = txt(r).split('/'); if (!MODS.includes(p[0]) || p.length > 2 || p.length === 2 && (p[0] !== 'chk' || !COD.test(p[1]))) return null;
     return { mod: p[0], id: p[1] || '', r: p.join('/') };
   }
   const rotaDe = m => { const id = txt(obj(m.dados).id), r = txt(m.rota); return r === 'chk' && COD.test(id) ? 'chk/' + id : MODS.includes(r) ? r : ''; };
   /* o lembrete do técnico tem duas chaves: a do receptor (man|dia|turno|ID|horário) e a do app (ID|dia|turno|horário) */
   const partesMan = k => { const m = /^man\|(\d{4}-\d\d-\d\d)\|([^|]+)\|([^|]+)\|(antes|depois)$/.exec(txt(k)); return m && { dia: m[1], turno: m[2], porId: m[3], h: m[4] }; };
   const chaveApp = k => { const m = partesMan(k); return m ? [m.porId, m.dia, m.turno, m.h].join('|') : txt(k); };
   const chaveMan = z => ['man', z.dia, z.turno, z.porId, z.h].join('|');
 
   /* números do celular para este turno e esta pessoa; null = não há (outra pessoa, outro turno, ou algum número que não se sabe) */
   const doCelular = (local, z) => { const l = obj(local), n = k => typeof l[k] === 'number' && l[k] >= 0; return z && txt(l.porId) === z.porId && l.dia === z.dia && txt(l.turno) === z.turno && n('fechar') && n('falta') && n('rotina') ? { h: z.h, fechar: l.fechar, falta: l.falta, rotina: l.rotina } : null; };
   /* texto de um evento neste aparelho: no lembrete valem os números do celular, que são mais novos que os do Drive; sobra zero = texto geral */
   function textoDe(m, a) {
     const d = m.ev === 'man' && doCelular(a.local, partesMan(m.k)) || obj(m.dados), n = txt(obj(a.turnos)[txt(d.turno)]);
     return R.texto(m.ev, n ? { ...d, turnoNome: n } : d);
   }
   /* sem resposta do receptor: só o que este celular sabe, e só na hora do lembrete. O acionador roda de 10 em 10 min e o "antes" sai com 20 min ou mais */
   function sozinho(a) {
     const l = obj(a.local), man = { ...R.PADRAO.man, ...obj(a.man) }; if (!l.fim || !a.hora) return null;
     const f = R.horarios({ dia: l.dia, turno: l.turno, ini: l.ini, fim: l.fim }, { ...man, antesMin: Math.max(+man.antesMin || 30, 20) }).find(x => a.hora >= x.de && a.hora <= x.ate); if (!f) return null;
     const z = { dia: l.dia, turno: txt(l.turno), porId: txt(a.ins.porId), h: f.h }, d = doCelular(l, z); return d && d.fechar + d.falta + d.rotina > 0 ? { k: chaveMan(z), ev: 'man', dados: d, rota: 'man' } : null;
   }
 
   /* o que o service worker mostra num push: sempre ao menos uma. mensagens null = o receptor não respondeu.
      a: { mensagens, ins (inscrição), eu (quem usa agora), local, man, turnos, vistos, mostrados, agora (ms), hora (local, AAAA-MM-DDTHH:MM) } */
   function escolhe(a) {
     const geral = calada => [{ k: '', tag: 'linha', ...R.texto('', null), rota: '', calada }];
     if (!a.ins || !txt(a.ins.porId)) return geral(false);
     if (txt(a.eu) !== txt(a.ins.porId)) return geral(true);   // trocou a pessoa e a inscrição ainda não acompanhou: nada é dito do outro
     const mods = lst(a.ins.mods), poe = (m, calada) => ({ k: m.k, porId: txt(a.ins.porId), tag: m.k, ...textoDe(m, a), rota: rotaDe(m), calada });
     if (!Array.isArray(a.mensagens)) { const m = mods.includes('man') && sozinho(a), V = m && (obj(a.vistos)[m.k] || obj(a.mostrados)[m.k]); return m ? [poe(m, !!V)] : geral(false); }
     const L = a.mensagens.filter(m => m && txt(m.k) && (!txt(m.rota) || mods.includes(m.rota)) && !(m.ev === 'man' && !(a.agora - Date.parse(m.em) <= VELHO_MAN))).sort((x, y) => txt(x.em) < txt(y.em) ? -1 : 1);
     const N = L.filter(m => !obj(a.vistos)[m.k] && !obj(a.mostrados)[m.k]);
     /* um som por push, no mais novo. Só avisos de módulo que o perfil não mostra (a pessoa foi escolhida num checklist, por exemplo): sai calada, porque não há nada para ela abrir */
     return N.length ? N.map((m, i) => poe(m, i < N.length - 1)) : L.length ? [poe(L[L.length - 1], true)] : geral(a.mensagens.some(m => m && txt(m.rota) && !mods.includes(m.rota)));
   }
 
   /* os mesmos eventos do checklist, tirados da lista que o app já lê do Drive: aparecem no app com ou sem push.
      o: { itens, ev (linha.avisos.ev), eu, agora (ms), local: ms => AAAA-MM-DDTHH:MM } */
   function daLista(o) {
     const V = [], liga = k => { const e = obj(obj(o.ev)[k]); return (typeof e.on === 'boolean' ? e.on : R.PADRAO[k].on) ? { para: lst(e.para).map(txt) } : null; }, meu = L => lst(L).map(txt).includes(txt(o.eu)), recente = t => o.agora >= t && o.agora - t < DIA;
     if (!txt(o.eu)) return V;
     for (const x of lst(o.itens)) {
       if (!x || !COD.test(txt(x.id))) continue;
       const id = 'chk|' + x.id + '|', p = Date.parse(x.prazo), eu = '|' + txt(o.eu), base = { id: x.id, nome: txt(x.nome) }, E = liga('chkEnviado'), C = liga('chkConcluido'), P = liga('chkPrazo');
       if (E && x.status === 'aberto' && p > o.agora && meu(x.pessoas) && txt(x.criadoPorId) !== txt(o.eu)) V.push({ k: id + 'enviado' + eu, ev: 'chkEnviado', rota: 'chk', dados: { ...base, dia: x.dia, turno: x.turno, prazo: o.local(p) } });
       const fim = ['concluido', 'encerrado-falta'].includes(x.status) && recente(Date.parse(x.concluidaEm)) && txt(x.concluidaPorId) !== txt(o.eu), espera = x.status === 'aguardando-conferencia' && o.agora - p < DIA;
       if (C && C.para.includes(txt(o.eu)) && (fim || espera)) V.push({ k: id + (fim ? 'concluido' : 'conferir') + eu, ev: 'chkConcluido', rota: 'chk', dados: { ...base, sit: x.status }, numeros: true });
       if (P && ABERTO.includes(x.status) && recente(p) && (x.status === 'aberto' && meu(x.pessoas) || P.para.includes(txt(o.eu)))) V.push({ k: id + 'prazo|' + new Date(p).toISOString() + eu, ev: 'chkPrazo', rota: 'chk', dados: { ...base, sit: x.status, prazo: o.local(p) }, numeros: true });
     }
     return V;
   }
   /* reaberto que volta a esperar conferência é outro pedido, com a mesma chave do receptor: chk|id|conferir|2|pessoa */
   const chaveConferir = (k, passos) => { const n = lst(passos).filter(x => x && x.acao === 'concluir' && x.status === 'aguardando-conferencia').length; return n > 1 ? k.replace(/^(chk\|[^|]+\|conferir)\|(?!\d+\|)/, '$1|' + n + '|') : k; };
   /* o que vira faixa no app: o que ainda não foi visto, de módulo que o perfil mostra. O lembrete do técnico tem a conta própria do app e não entra aqui */
   const dentro = o => { const S = new Set(); return lst(o.mensagens).filter(m => { const k = m && txt(m.k), q = m && txt(m.rota); if (!k || m.ev === 'man' || S.has(k) || obj(o.vistos)[k] || q && !lst(o.mods).includes(q)) return false; S.add(k); return true; }); };
   /* a configuração que o celular ADM publica no receptor, junto do cadastro. c = linha.avisos. Cadastro sem fuso ou sem jornadas é de plataforma antiga: não vai, espera o novo */
   function config(c) {
     c = obj(c); if (!c.ev || typeof c.ev !== 'object') return { falta: 'sem-avisos' }; if (!txt(c.fuso) || !Array.isArray(c.jornadas) || !Number.isFinite(Date.parse(c.geradoEm))) return { falta: 'antigo' };
     return { config: { rev: Number.isInteger(c.cadRev) && c.cadRev >= 0 ? c.cadRev : 0, geradoEm: c.geradoEm, fuso: txt(c.fuso), jornadas: c.jornadas, ev: c.ev } };
   }
   return { MODS, MOTIVO, motivo, rota, rotaDe, partesMan, chaveApp, chaveMan, textoDe, escolhe, daLista, chaveConferir, dentro, config };
 }
return contratoPush(contratoAvisos())}catch(e){return null}})();
const avGeral={k:'',tag:'linha',titulo:'Linha',corpo:'Há novidade no Linha.',rota:'',calada:false};
const avEspera=(p,ms)=>new Promise(ok=>{const t=setTimeout(()=>ok(null),ms);p.then(v=>{clearTimeout(t);ok(v)},()=>{clearTimeout(t);ok(null)})});
const avDB=()=>new Promise((ok,no)=>{const q=indexedDB.open('linha-avisos',1);q.onupgradeneeded=()=>q.result.createObjectStore('local');q.onsuccess=()=>ok(q.result);q.onerror=q.onblocked=()=>no(q.error)});
async function avTx(modo,fn){const db=await avDB();return new Promise((ok,no)=>{const r={},t=db.transaction('local',modo);t.oncomplete=()=>{db.close();ok(r)};t.onerror=t.onabort=()=>{db.close();no(t.error)};fn(t.objectStore('local'),r)})}
const avLe=()=>avTx('readonly',(s,r)=>{for(const k of['man','inscricao','eu','cfg','vistos','mostrados']){const q=s.get(k);q.onsuccess=()=>{r[k]=q.result}}});
const avMarca=(nome,ks)=>avTx('readwrite',s=>{const q=s.get(nome);q.onsuccess=()=>{const lim=Date.now()-7*864e5,o={};for(const[k,v]of Object.entries(q.result||{}))if(Date.parse(v)>=lim)o[k]=v;for(const k of ks)o[k]=new Date().toISOString();s.put(o,nome)}}).catch(()=>{});
/* null = não respondeu, recusou ou respondeu outra coisa */
async function avNovos(i){if(!i||!i.url||!i.id||!i.chave)return null;
 const r=await fetch(i.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({acao:'avisoNovos',av:{id:i.id,chave:i.chave}}),redirect:'follow',cache:'no-store',signal:AbortSignal.timeout(3000)}),j=await r.json();
 return j&&j.ok===true&&Array.isArray(j.mensagens)?j.mensagens:null}
const avJanelas=async()=>(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>c.url.startsWith(self.registration.scope));   /* no GitHub Pages a origem é a mesma para outros sites */
/* o app à vista diz se vai mostrar a faixa; sem resposta em 700 ms, quem avisa é a notificação */
const avApp=(c,L)=>avEspera(new Promise(ok=>{const m=new MessageChannel();m.port1.onmessage=e=>ok(e.data===true);c.postMessage({avisos:L},[m.port2])}),700);
const avMostra=n=>self.registration.showNotification(n.titulo,{body:n.corpo,tag:n.tag,silent:!!n.calada,lang:'pt-BR',icon:'icone-192.png',badge:'icone-192.png',data:{rota:n.rota,k:n.k,porId:n.porId||'',titulo:n.titulo,corpo:n.corpo}});
async function avPush(){
 let x=await avEspera(avLe(),1500)||{};const i=x.inscricao,dono=!!i&&i.porId===x.eu,msgs=dono?await avEspera(avNovos(i),3500):null;if(dono)x=await avEspera(avLe(),1500)||x;   /* de novo: podem ter trocado a pessoa durante a consulta */
 const d=new Date(),p=n=>String(n).padStart(2,'0'),cfg=x.cfg||{};let L=[avGeral];
 try{L=AV.escolhe({mensagens:msgs,ins:i,eu:x.eu,local:x.man,man:cfg.man,turnos:cfg.turnos,vistos:x.vistos,mostrados:x.mostrados,agora:+d,hora:d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())})}catch(e){}
 let app=false;if(L.every(n=>n.k))try{for(const c of await avJanelas())if(c.visibilityState==='visible'&&await avApp(c,L)){app=true;break}}catch(e){}
 let ok=0;for(const n of L)try{await avMostra(app?{...n,calada:true}:n);ok++}catch(e){}
 if(!ok)await avMostra(avGeral).catch(()=>{});
 if(app)for(const n of L)try{for(const v of await self.registration.getNotifications({tag:n.tag}))v.close()}catch(e){}
 else{if(ok&&L.some(n=>n.k))try{for(const v of await self.registration.getNotifications({tag:'linha'}))v.close()}catch(e){}   /* o certo toma o lugar do geral */
  const ks=L.map(n=>n.k).filter(Boolean);if(ks.length)await avEspera(avMarca('mostrados',ks),1500)}}
self.addEventListener('push',e=>{e.waitUntil(avPush().catch(()=>avMostra(avGeral)).catch(()=>{}))});
/* o texto e o destino são de quem recebeu: com outra pessoa no aparelho, ou sem saber quem usa, o toque só abre o Linha */
self.addEventListener('notificationclick',e=>{const n=e.notification,d=n.data||{};n.close();e.waitUntil((async()=>{const x=await avEspera(avLe(),1000)||{},meu=!!d.porId&&d.porId===x.eu,r=meu&&AV?AV.rota(d.rota):null,visto=d.k&&meu?avEspera(avMarca('vistos',[d.k]),1500):null; /* a janela abre sem esperar; o toque so termina com o visto gravado */
 try{const J=await avJanelas().catch(()=>[]),c=J.find(c=>c.visibilityState==='visible')||J[0];
 if(c)try{const f=await c.focus();if(r)(f||c).postMessage({av:r.r,k:d.k,porId:d.porId,titulo:d.titulo,corpo:d.corpo});return}catch(x){}
 await self.clients.openWindow('./'+(r?'?av='+r.r:''))}finally{await visto}})())});
