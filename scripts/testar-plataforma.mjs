import {execFileSync,spawn} from 'node:child_process';
import {readdirSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import helpers from './html.cjs';
import {dividir,lerTempos,segundos} from './tempos-testes.mjs';
import filaAbas from '../testes/plataforma/fila-abas-aux.cjs';
// Uso: node scripts/testar-plataforma.mjs [--unit] [--regras] [--fatia N/M] [--paralelo K] [--mudados "arq1 arq2"] [--listar]
// Sem --fatia roda tudo. Com --fatia N/M roda a parte N das M partes, equilibradas pelo tempo medido no CI (scripts/tempos-testes.json).
// --regras junta as suítes dos motores (testes/tudo.js), uma por passo. --paralelo K roda K passos ao mesmo tempo (padrão 1); os de SOZINHOS rodam depois, um de cada vez.
// --mudados roda só os testes desses arquivos: no CI, o teste novo ou alterado responde em minutos (CI-NOVOS-ANTES). Todos rodam de novo nas fatias.
// Roda todos os passos e falha no fim, listando as falhas (REP-17).
const root=helpers.ROOT,MODULOS_FILA=filaAbas.MOD;
const args=process.argv.slice(2);
const opt=(n)=>{const i=args.indexOf(n);return i<0?null:(args[i+1]||'');};
// Limite por passo: trava vira FALHOU visível, com o nome. SIGKILL no grupo inteiro: um passo travado pode ignorar o SIGTERM, e o Chromium dele não pode ficar ocupando a máquina.
export const LIMITE_MS=20*60*1000;   // o passo mais longo leva cerca de 5 min; máquina do CI já saiu 2,9 vezes mais lenta
// Medem tempo de resposta (limite em ms na própria asserção): com vizinho rodando, mediriam a máquina e não o produto
export const SOZINHOS=new Set(['casca-rota-volta','desempenho-abas','cad-celular-consulta','linha-toque-vizinho','producao-confirmacao','sim-plano']);
export const MUDADOS_S=8*60;   // teto dos testes alterados no trabalho rápido; o que passar disso roda só nas fatias
// grava: recebe a saída inteira do passo no fim, para a de passos simultâneos não se misturar; sem ele, a saída vai direto para a tela
export const node=(args,{limite=LIMITE_MS,grava,stdio='inherit',...o}={})=>new Promise((ok,falha)=>{
 const f=spawn(process.execPath,args,{cwd:root,detached:process.platform!=='win32',stdio:grava?['ignore','pipe','pipe']:stdio,...o});
 const mata=()=>{try{process.platform==='win32'?f.kill('SIGKILL'):process.kill(-f.pid,'SIGKILL');}catch{}};
 let saida='',passou=false;abertos.add(mata);
 const t=setTimeout(()=>{passou=true;mata();},limite);
 if(grava)for(const c of [f.stdout,f.stderr]){c.setEncoding('utf8');c.on('data',d=>{saida+=d;});}
 const fim=(e)=>{clearTimeout(t);abertos.delete(mata);if(grava)grava(saida);e?falha(e):ok();};
 f.on('error',fim);
 f.on(grava?'close':'exit',(codigo,sinal)=>fim(passou?Object.assign(new Error('passou do limite'),{code:'ETIMEDOUT'}):codigo===0?null:new Error(sinal?'sinal '+sinal:'código '+codigo)));
});
const abertos=new Set();
const run=(file,args=[],env=process.env)=>(grava)=>node([file,...args],{env,grava});
const unit=args.includes('--unit');
export function passos(){
 const tests=readdirSync(path.join(root,'testes/plataforma')).filter(f=>f.endsWith('.test.mjs')).map(f=>'testes/plataforma/'+f);
 const P=[{nome:'unitarios (.test.mjs)',exec:(grava)=>node(['--test',...tests],{grava})}];
 if(unit)return P;
 for(const file of ['contrato','abas','pasta','integracao','permissoes-paridade','conta'])P.push({nome:file,exec:run('testes/plataforma/'+file+'.cjs')});
 P.push({nome:'celular/meu-turno',exec:run('testes/celular/meu-turno.cjs')});   // npm run test:celular, também no CI (consultoria QA, REP-04)
 for(const name of ['tlogin','tpermissoes','tsqdcp_layout'])P.push({nome:name,exec:run('testes/'+name+'.js',[],{...process.env,VAC_PLATAFORMA:'1'})});
 for(const file of ['browser','origem-volta','prod-leitura-atrasada','prod-confere-prazo','prod-confere-gravando','prod-nota-troca','fila-de-quem','login-pedido-consulta','casca-aviso-prazo','transmissao-recusa','mt-recado','linha-autor-tardio','equipe-operacao','um-oee','oee-casos-raros','confiabilidade-perda','cor-oee','cor-celular','meta-hoje-celular','oee-hoje','oee-hoje-export','oee-hoje-consumo','oee-hoje-textos','oee-hoje-cor','oee-hoje-juntos','oee-hoje-varredura-resumo','oee-hoje-telas','oee-hoje-varredura','oee-hoje-estacoes','oee-hoje-gel-dias','fim-antes','gel-gravou-por-cima','gel-achados-juiz','gel-restaura','gel-confira-barril','gel-pessoa-id','sessao-nome','gel-toque-tabelas','waste-gravou-por-cima','base-ok-cria','abre-recusa','gel-digitacao','waste-digitacao','waste-salvar','campo-preenchido','mesmo-campo','adm-digitacao','vira-digita','vira-registro','vira-aviso','adm-pessoa','adm-desbloqueio','cad-sumiu-casca','cad-grava-janela','adm-conflito-vigencia','salvo-acompanha','adm-cadastro-confirmacao','adm-duas-estacoes','adm-prova-gravacao','cad-perdidas-24h','cad-prova-gravacao','gel-janelas','gel-duas-estacoes','gel-grava-conferida','inic-resumo-prazo','inic-virada-prazo','historico-cadastro-releitura','historico-auditoria-lotes','acao-suspensa-atrasada','fila-suspensa','login-marca','plano-sabado','plano-5x2','sim-plano','sim-plano-v2','sim-cenarios','desc-waste','waste-validacao-doc','waste-moeda-brl','waste-relatorio-rvt','modo-dia-consumidores','mb51-estorno-ambiguo','paradas-disponibilidade-uniao','gel-ordem-varios-lotes','ausencia-nao-e-zero-portal-gel','excel-scrap-turnos','oee-categorias-uniao','waste-reimportar-brl','decisoes-gel-portal','waste-kpi-config','waste-abas','waste-tipos-comp','waste-leitura-nova','waste-item-saiu','waste-comentario-excluido','waste-backup-pasta','waste-leitura-resto','waste-restaura-pasta','inic-nova-uma','waste-abre-uma','waste-nada-mudou','nova-pasta-lenta','waste-abre-escondido','producao-restaura-info','waste-retrabalho-gel','waste-cor-centavos','waste-filtros-multiplos','waste-area-linha','waste-mes-target','waste-conferir-controladoria','visao-v1','menu-funcao','tela-piloto','comp-abono','comp-cascata','v3-abono-vig','setup-aba','eq-ficha','eq-troca-rapida','srv-contraste','servidor-hora-a-hora','servidor-data-ambigua','tur05-fechado','tl03-acoes','rel02-formatos','cfg-adm','adm-assuntos','adm-gel','gel-perdas-formato','base-limpa-formato','base-limpa-motores','prod-numeros','prodcad-equivalencia','prodcad-casos','prodcad-memoria','prod-config-adm','carga-tabela','logo-unico','padroes-embutidos','primeiro-uso','cadastro-zero-byte','seletor-cancelado','bibliotecas-incorporadas','modal-tabulacao','ordens-backup-registro','meta-fy27-familia','anexo-equipamento','gel-graficos-legiveis','celular-hora-a-hora','auditoria-historico-ordens-cadastro','auditoria-historico-consulta','auditoria-historico-motores','h01-esc','entrada-pasta-recusada','primeiro-acesso-guia','memoria-navegacao','app-cel-whats','app-cel-linha','app-cel-qr','app-cel-foto','app-cel-dia','app-cel-site','app-cel-padrao','app-cel-transmissao','app-cel-icone','app-cel-pwa','prod-cfg-usuario','gravacao-auditoria','consolidados-auditoria','ferramentas-auditoria','iniciativas-auditoria','celular-auditoria','app-cel-oee','app-cel-meta-oee','app-cel-pdf','app-cel-vigencia','app-cel-enter','mt-rascunho','mt-avisos','imp-celular','imp-celular-maquina','ordem-chave','minha-area','status-prioridade','meu-espaco-f1','meu-espaco-f2','meu-espaco-f3','meu-espaco-f4','meu-espaco-f5','meu-espaco-f6','base-vazia','gel-base-vazia-conectar','rel-excel-waste-paradas','gel-ritmo','celular-lancamento','fuso-planta','paradas-simultaneas','dado-impossivel','rel-tabelas-corretas','persistencia-concorrencia','adm-base-recusada','adm-confirmacao-real','simulacao-linha','persistencia-restaurar','ausencia-producao','auditoria-historico','demo-ids-deslocados','cad-consulta','mt-celular','man-celular','man-fotos','man-fotos-viewer','man-marcas','man-mapa','man-resumo','man-tipos','man-pendencias','man-pontos','man-novo-cadastro','man-rotina','man-dia','man-duracao','man-conserto','man-tempos','man-lote','equip-rotina','equip-rapido','equip-mapa-import','equip-mapa-export','man-osm','man-png','bk-celular','bk-auto','app-cel-marcas','item-envio','bk-pdf-auto','bk-adm-celular','bk-migracao','gestao-pacote','gestao-base','gestao-drive','gestao-auto','gestao-tela','gestao-adm','par-painel','par-painel-adm','par-lider','par-corrige','par-pasta','par-oee','caixa-nucleo','caixa-unica','caixa-revisao','par-painel-falhas','celular-perfis-adm','adm-conflito-celular','celular-perfis','celular-perfis-concluir','celular-perfis-dono','celular-perfis-simulacao','linha-voltar','linha-inicio','linha-inicio-perfil','linha-versao-sw','gestao-hub','gestao-consulta','man-passagem','man-equipe','gestao-ajustes','gestao-arquivo','equipe-resumo','gestao-pdf','gestao-abertas','gestao-andamento','linha-abertas','avisos-man-lista','avisos-man-app','avisos-man-juiz','avisos-adm','linha-posicao','man-fluxo','man-passos','mt-etapas','linha-operacao','linha-protecao','linha-quadro-abas','linha-abas-turnos','linha-turno-extra','linha-visual','linha-barra-unica','linha-cor-estado','linha-toque','ini-igual','cel-legibilidade','casca-leitura-firme','casca-versao-firme','casca-rota-pendente','gel-dia-aberto','export-leitura-firme','waste-ops-paridade','waste-fila','waste-fila-r4','waste-reabre-mes','waste-fechado-id','adm-versoes-sessao','casca-fuso-foco','waste-soma-so-brl','waste-cabecalho','mt-apagar','os-celular','linha-pontos','linha-mapa-unico','linha-mapa-nivel','linha-mapa-achar','linha-mapa-vincular','linha-mapa-permissao','linha-mapa-desenho','linha-mapa-desativado','linha-fotos-dono','linha-mapa-pacote','linha-atend-calculo','linha-atend','mapa-drive','linha-fotos','linha-estados','equip-saude','equip-ficha-secoes','equip-viz','equip-quadro','equip-area','linha-area','paradas-area','newsletter-area','timeline-area','equip-planta','equip-mapa','equip-limpeza','equip-os-prazos','equip-linha-tempo','equip-acoes-sem-dado','equip-alvos-24','equip-tl-vizinhas','linha-ausencia-sem-dado','linha-sessao-guardada','paradas-janela','paradas-aba-lenta','newsletter','form-resumido','abrindo-prazo','form-campos','form-pdf-leve','form-360','filtro-lista','scrap-lado','scrap-catalogo','scrap-descartes','tela','inicializacao','marca','arquivo-unico','metadados','backup-concorrencia','executivo','contraste','outlook','ajustes-usabilidade','rolagem-graficos','timeline','favicon','total-turno','semaforo','lancamento-183','equipamentos-mes','eq-arvore','linha-ficha','importacoes-periodo','entrada','parametros-semaforo','lancamento-unificado','abas-agrupadas','turno-sabado','kkbc-competencia','gel-numeros','gel-sem-peso','gel-sem-scrap-dia','gel-soma-bate','gel-resposta-scrap','gel-fonte-unica','gel-producao','gel-relatorio','enviar-relatorio','equip-ordem','turno-vigente','login-fotos','servidor-dia','formularios','limpeza-3-niveis','limpeza-itens-novos','limpeza-plano-dia','limpeza-qualidade','limpeza-por-pessoa','limpeza-catalogo-csv','limpeza-cota','form-cil-hoje','menu-recolhivel','limpeza-nivel-pessoa','parada-categorias','turno-meia-noite','hora-extra','turno-virada','novidades','abas-config','grade-larguras','lancamento-topo','lancamento-setas-dia','lancamento-cabecalho','lancamento-validacao','lancamento-modos','par-lote','par-duplicar','par-sim','par-matriz','desempenho-abas','modelos-catalogo','modelos-form','modelos-pacote','modelos-fila','modelos-aprovar','modelos-caixa','modelos-drive','modelos-consulta','modelos-rascunho','modelos-editor','modelos-envio','modelos-ponta-a-ponta','consultoria-qa','consultoria-qa-r2','timeline-futuro','limpeza-selo-reprovada','consultoria-qa-anexos','man-pdf-aceite','os-fotos-pdf','modelos-assinatura','consultoria-qa-r3-mot','consultoria-qa-r3-cel','consultoria-qa-r3-nav','linha-ux-242','sim-linha','limpeza-por-equipamento','limpeza-montar','limpeza-montar-papel-fontes','pasta-ficticia-sessao','waste-qualidade-sev','versoes-backup-pastas','limpeza-montar-executar','limpeza-execucao-perda','casca-resgate','casca-sobre','linha-sobre','linha-sobre-colisao','linha-descartar-espera','casca-sobre-periodo','producao-confirmacao','producao-parada-aberta','producao-duas-estacoes','producao-oee-manual','producao-tela-antiga','casca-janela-seguida','producao-tela-edicao','producao-tela-juiz','producao-abre','producao-abre-juiz','producao-abre-juiz-2','producao-abre-dois-dialogos','casca-relato-quadro-antigo','producao-tab-marcado','producao-redesenho','producao-redesenho-outros','producao-redesenho-formularios','producao-redesenho-virada','producao-rascunho-registro','producao-rascunho-dono','producao-fila-concluido','producao-fila-recusa','leitura-troca','leitura-troca-longa','leitura-troca-r3','casca-abre-troca','paradas-restaura-troca','producao-recusa-trava','producao-base-empilha','producao-criar-base-troca-pessoa','producao-relatorio-rascunho','producao-menores','producao-estacoes-campos','casca-mesma-pasta','casca-pronto-tardio','limpeza-pilulas','limpeza-pilulas-fonte2','form-digitar','limpeza-calendario','limpeza-calendario-estacoes','limpeza-ontem','limpeza-ontem-estacoes','limpeza-ontem-ajustes','nav04b-periodo-aba','nav04b-periodo-edicao','nav-encolhe','nav04b-virada-modulos','nav04b-virada-modulos2','nav04b-virada-campos','nav04b-pasta-cai','menu-rolagem','waste-campos','waste-campos-pasta','linha-aviso-firme','waste-dono','paradas-restaura-pasta','gel-restaura-pasta','producao-restaura-pasta','adm-restaura-pasta','casca-aba-religa','casca-segue-portal','casca-link-na-partida','copia-dia','waste-copia-dia','copia-dia-modulos','fila-init','fila-init-r2','cad-fila-reserva','linha-save-abas','paradas-5voltas','linha-toque-campo','cad-celular','cad-celular-consulta','cad-celular-mapa','cad-fila-pasta','cad-fila-pasta-abas','cad-duas-falha','troca-form-fundo','ord-pend','equip-foco-releitura','equip-clique-base','leitura-cria','leitura-erro-velho','abre-tenta-aviso','abre-foco-campo','sumiu-na-escrita','avisos-chk','linha-toque-pos','chk-montar','chk-converter','chk-importar','chk-ressalvas','chk-cadeia','chk-fila','chk-fila-falhas','modelos-sozinho','chk-enviar','chk-parecer','chk-juntos','chk-concluir','chk-parecer-t5','chk-abas-cheias','chk-simulacao','atualizacao-perdida','paradas-queda','ler-arquivo-troca','prod-pend-pasta','prod-pend-juiz','prod-pend-propriedade','producao-conf-scrap','gel-limpar-base','casca-aba-abertura','linha-toque-vizinho','avisos-inscrever','receptor-versoes','avisos-chk-app','avisos-sw','avisos-painel','avisos-painel-duas','cad-fila-fechada','casca-aba-presa','fila-aba-viva','pendente-fantasma','fila-trava-prazo','cad-caixa','cad-aprovar-adm','cad-aprovar-linha','cad-nfc','cad-retomar','cad-ponta-a-ponta','cad-juiz','cad-janela','cad-celular-devolve','cad-celular-editar','cad-celular-fotos','cad-celular-envio','cad-grava-conferida','cad-celular-toque','cad-link-abas','linha-editor-rascunho','linha-redesenho','waste-grava-conferida','linha-fila-recolhe','leitura-cria-origem','waste-f5-gravando','prod-reaplicar','prod-reaplicar-propriedade','prod-reaplicar-campos','prod-reaplicar-regras','prod-reaplicar-mao','gel-restaura-saldo','foco-virada','cad-recria-fila','cad-fila-permissao','impressao-casca','casca-resgate-gravada','foco-sem-id','casca-rota-mesma','gel-limpar-copia','waste-aviso','waste-base-sorteio','ord-grava-janela','ord-pend-velha','ord-aud-mes','prod-importa-perda','prod-importa-direto','prod-restaura-vigia','adm-restaura-f5','foco-janela-atraso','gel-config-religa','vira-limite','primeiro-uso-pergunta','abre-tenta-oculta','inic-prazo-reuniao','adm-conflito-janela','adm-paradas-ultimo-dia','adm-carga-pai','leitura-cria-motivo','leitura-cria-recusada','linha-menores','casca-sobre-endereco','equip-ficha-f5','vira-lista-gravada','prod-importa-guardada','producao-conf-instante','producao-recusado-redesenho','producao-cfg-outra-estacao','gel-religa-digitado','adm-reuniao-digitado','casca-fila-falsa','producao-corrige-rapido','waste-corrida','cena-campo','troca-pessoa','troca-pessoa-2','cad-volta','casca-rota-volta','cad-ler-troca','base-ler-troca','armazenamento-recusado'])P.push({nome:file,exec:run('testes/plataforma/'+file+'.cjs')});
 // um passo por módulo: juntos chegavam ao limite por passo. A lista vem da própria suíte, para módulo novo entrar sozinho
 for(const file of ['fila-recolhe-aberta','fila-recolhe-sorteio'])for(const [m] of MODULOS_FILA)P.push({nome:file+' '+m,exec:run('testes/plataforma/'+file+'.cjs',[m])});
 /* TROCA-BASE-ID: as dez bases em duas metades, pelo mesmo motivo */
 for(const m of ['cad,portal,oee,ordens,perdas','gel,paradas,equip,inic,linha'])P.push({nome:'base-id '+m,exec:run('testes/plataforma/base-id.cjs',[m])});
 for(const c of ['1,5,6,7','2','3','4'])P.push({nome:'base-id-copia '+c,exec:run('testes/plataforma/base-id-copia.cjs',[c])});
 /* os dois passos mais longos (mais de 5 min cada), em partes: máquina lenta chegava perto do limite por passo */
 for(const c of ['waste,semperm,prazo','fila,lento,ficha,pend'])P.push({nome:'troca-pessoa-3 '+c,exec:run('testes/plataforma/troca-pessoa-3.cjs',[c])});
 for(const m of ['producao','paradas','equip','inic','linha'])P.push({nome:'troca-base '+m,exec:run('testes/plataforma/troca-base.cjs',[m])});
 return P;
}
// as suítes dos motores (npm test), uma por passo, para entrarem na mesma divisão por tempo; a lista vem do próprio testes/tudo.js
export const regras=()=>execFileSync(process.execPath,['testes/tudo.js','--listar'],{cwd:root,encoding:'utf8'}).split('\n').filter(Boolean).map(t=>({nome:'regras '+t,exec:run('testes/tudo.js',[t])}));
// passos dos arquivos de teste alterados, do mais rápido ao mais demorado, até o teto; fora = os que ficam só para as fatias
export function mudados(todos,arquivos,tempos=lerTempos(),teto=MUDADOS_S){
 const base=new Set(arquivos.map(a=>/^testes\/(?:plataforma\/|(celular\/))?([\w-]+)\.c?js$/.exec(a)).filter(Boolean).map(m=>(m[1]||'')+m[2]));
 const L=todos.filter(p=>base.has(p.nome.replace(/^regras /,'').split(' ')[0])).map(p=>({p,s:segundos(p.nome,tempos)})).sort((a,b)=>a.s-b.s);
 let soma=0;const ficam=L.filter(x=>(soma+=x.s)<=teto);
 return {passos:ficam.map(x=>x.p),fora:L.slice(ficam.length).map(x=>x.p.nome)};
}
// roda todos e devolve as falhas, na ordem da lista; diz quanto cada passo levou, para ver se algum chega perto do limite
export async function rodarPassos(todos,erro=console.error,diz=console.log,{paralelo=1,sozinhos=SOZINHOS,reprova=!!process.env.CI}={}){
 const falhas=new Map();
 const um=async p=>{
  const t=Date.now();let saida;
  try{await p.exec(paralelo>1||reprova?x=>{saida=x;}:undefined);}catch(e){falhas.set(p,p.nome+(e&&e.code==='ETIMEDOUT'?' (passou de 20 min)':''));}
  if(saida)diz(saida.trimEnd());
  /* CI-NAO-VERIFICADO: no CI, passo que não conferiu tudo não conta como certo, mesmo saindo com 0 */
  if(reprova&&!falhas.has(p)&&/^\s*NÃO VERIFICADO/m.test(saida||''))falhas.set(p,p.nome+' (não verificado)');
  if(falhas.has(p))erro('FALHOU: '+falhas.get(p));
  diz('passo '+p.nome+': '+Math.round((Date.now()-t)/1000)+' s');
 };
 const junto=paralelo>1?todos.filter(p=>!sozinhos.has(p.nome)):[],so=todos.filter(p=>!junto.includes(p));
 /* um começa pelos mais demorados e os outros pelos mais rápidos: os pesados não rodam juntos, e no fim sobram os médios, sem um passo longo segurando a máquina parada */
 const T=junto.length?lerTempos():{},fila=junto.map(p=>({p,s:segundos(p.nome,T)})).sort((a,b)=>b.s-a.s).map(x=>x.p);
 await Promise.all(Array.from({length:paralelo},async(_,i)=>{while(fila.length)await um(i?fila.pop():fila.shift());}));
 for(const p of so)await um(p);
 return todos.filter(p=>falhas.has(p)).map(p=>falhas.get(p));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 /* grupo próprio por passo: interromper o comando leva os passos junto */
 for(const s of ['SIGINT','SIGTERM'])process.on(s,()=>{for(const mata of abertos)mata();process.exit(130);});
 const paralelo=+(opt('--paralelo')??1);
 if(!Number.isInteger(paralelo)||paralelo<1){console.error('--paralelo espera um número inteiro a partir de 1');process.exit(2);}
 let todos=[...passos(),...(args.includes('--regras')?regras():[])].map((p,i)=>({...p,i}));
 const f=opt('--fatia'),mud=opt('--mudados');
 if(f!==null){
  const m=/^(\d+)\/(\d+)$/.exec(f);
  if(!m||+m[1]<1||+m[1]>+m[2]){console.error('--fatia espera N/M, com 1<=N<=M');process.exit(2);}
  const minha=new Set(dividir(todos.map(p=>p.nome),+m[2],lerTempos(),{paralelo,sozinhos:SOZINHOS})[+m[1]-1].indices);
  todos=todos.filter(p=>minha.has(p.i));
 }
 if(mud!==null){
  const r=mudados(todos,mud.split(/\s+/).filter(Boolean));todos=r.passos;
  if(r.fora.length)console.error('Só nas fatias, para este trabalho não passar de '+MUDADOS_S/60+' min: '+r.fora.join(', '));
  if(!todos.length&&!args.includes('--listar')){console.log('Nenhum teste de navegador novo ou alterado.');process.exit(0);}
 }
 if(args.includes('--listar')){process.stdout.write(todos.map(p=>p.nome).join('\n')+'\n');}   // uma escrita só, sem process.exit: saída por pipe não é cortada
 else{
 await run('scripts/preparar-testes.mjs')();
 const falhas=await rodarPassos(todos,console.error,console.log,{paralelo});
 console.log('\n'+(todos.length-falhas.length)+'/'+todos.length+' passos ok'+(f?' (fatia '+f+')':''));
 if(falhas.length){console.error('Falharam '+falhas.length+':\n - '+falhas.join('\n - '));process.exit(1);}
 }
}
