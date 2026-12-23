import {execFileSync} from 'node:child_process';
import {readdirSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import helpers from './html.cjs';
// Uso: node scripts/testar-plataforma.mjs [--unit] [--fatia N/M] [--listar]
// Sem --fatia roda tudo. Com --fatia N/M roda só os passos de índice i com i%M===N-1 (CI em paralelo).
// Roda todos os passos e falha no fim, listando as falhas (REP-17).
const root=helpers.ROOT;
const args=process.argv.slice(2);
const opt=(n)=>{const i=args.indexOf(n);return i<0?null:(args[i+1]||'');};
// Limite por passo: trava vira FALHOU visível, com o nome. SIGKILL porque um passo travado pode ignorar o SIGTERM.
export const LIMITE_MS=10*60*1000;
export const node=(args,{limite=LIMITE_MS,...o}={})=>execFileSync(process.execPath,args,{cwd:root,stdio:'inherit',timeout:limite,killSignal:'SIGKILL',...o});
const run=(file,args=[],env=process.env)=>node([file,...args],{env});
const unit=args.includes('--unit');
export function passos(){
 const tests=readdirSync(path.join(root,'testes/plataforma')).filter(f=>f.endsWith('.test.mjs')).map(f=>'testes/plataforma/'+f);
 const P=[{nome:'unitarios (.test.mjs)',exec:()=>node(['--test',...tests])}];
 if(unit)return P;
 for(const file of ['contrato','abas','pasta','integracao','permissoes-paridade','conta'])P.push({nome:file,exec:()=>run('testes/plataforma/'+file+'.cjs')});
 P.push({nome:'celular/meu-turno',exec:()=>run('testes/celular/meu-turno.cjs')});   // npm run test:celular, também no CI (consultoria QA, REP-04)
 for(const name of ['tlogin','tpermissoes','tsqdcp_layout'])P.push({nome:name,exec:()=>run('testes/'+name+'.js',[],{...process.env,VAC_PLATAFORMA:'1'})});
 for(const file of ['browser','gel-gravou-por-cima','gel-achados-juiz','gel-restaura','gel-confira-barril','gel-pessoa-id','gel-toque-tabelas','waste-gravou-por-cima','base-ok-cria','abre-recusa','gel-digitacao','waste-digitacao','waste-salvar','campo-preenchido','mesmo-campo','adm-digitacao','vira-digita','vira-registro','adm-pessoa','salvo-acompanha','adm-cadastro-confirmacao','adm-duas-estacoes','adm-prova-gravacao','cad-perdidas-24h','cad-prova-gravacao','gel-janelas','gel-duas-estacoes','inic-resumo-prazo','inic-virada-prazo','historico-cadastro-releitura','historico-auditoria-lotes','acao-suspensa-atrasada','fila-suspensa','login-marca','plano-sabado','plano-5x2','sim-plano','sim-plano-v2','sim-cenarios','desc-waste','waste-validacao-doc','waste-moeda-brl','waste-relatorio-rvt','modo-dia-consumidores','mb51-estorno-ambiguo','paradas-disponibilidade-uniao','gel-ordem-varios-lotes','ausencia-nao-e-zero-portal-gel','excel-scrap-turnos','oee-categorias-uniao','waste-reimportar-brl','decisoes-gel-portal','waste-kpi-config','waste-abas','waste-tipos-comp','waste-leitura-nova','waste-item-saiu','waste-comentario-excluido','waste-backup-pasta','waste-restaura-pasta','waste-retrabalho-gel','waste-cor-centavos','waste-filtros-multiplos','waste-area-linha','waste-mes-target','waste-conferir-controladoria','visao-v1','comp-abono','comp-cascata','v3-abono-vig','setup-aba','eq-ficha','eq-troca-rapida','srv-contraste','servidor-hora-a-hora','servidor-data-ambigua','tur05-fechado','tl03-acoes','rel02-formatos','cfg-adm','adm-assuntos','adm-gel','gel-perdas-formato','base-limpa-formato','base-limpa-motores','prod-numeros','prodcad-equivalencia','prodcad-casos','prodcad-memoria','prod-config-adm','carga-tabela','logo-unico','padroes-embutidos','primeiro-uso','cadastro-zero-byte','seletor-cancelado','bibliotecas-incorporadas','modal-tabulacao','ordens-backup-registro','meta-fy27-familia','anexo-equipamento','gel-graficos-legiveis','celular-hora-a-hora','auditoria-historico-ordens-cadastro','auditoria-historico-consulta','auditoria-historico-motores','h01-esc','entrada-pasta-recusada','primeiro-acesso-guia','memoria-navegacao','app-cel-whats','app-cel-linha','app-cel-qr','app-cel-foto','app-cel-dia','app-cel-site','app-cel-padrao','app-cel-transmissao','app-cel-icone','app-cel-pwa','prod-cfg-usuario','gravacao-auditoria','consolidados-auditoria','ferramentas-auditoria','iniciativas-auditoria','celular-auditoria','app-cel-oee','app-cel-meta-oee','app-cel-pdf','app-cel-vigencia','app-cel-enter','mt-rascunho','mt-avisos','imp-celular','imp-celular-maquina','ordem-chave','minha-area','status-prioridade','meu-espaco-f1','meu-espaco-f2','meu-espaco-f3','meu-espaco-f4','meu-espaco-f5','meu-espaco-f6','base-vazia','gel-base-vazia-conectar','rel-excel-waste-paradas','gel-ritmo','celular-lancamento','fuso-planta','paradas-simultaneas','dado-impossivel','rel-tabelas-corretas','persistencia-concorrencia','adm-base-recusada','adm-confirmacao-real','simulacao-linha','persistencia-restaurar','ausencia-producao','auditoria-historico','demo-ids-deslocados','cad-consulta','mt-celular','man-celular','man-fotos','man-fotos-viewer','man-marcas','man-mapa','man-resumo','man-tipos','man-pendencias','man-pontos','man-novo-cadastro','man-rotina','man-dia','man-duracao','man-conserto','man-tempos','man-lote','equip-rotina','equip-rapido','equip-mapa-import','equip-mapa-export','man-osm','man-png','bk-celular','bk-auto','app-cel-marcas','item-envio','bk-pdf-auto','bk-adm-celular','bk-migracao','gestao-pacote','gestao-base','gestao-drive','gestao-auto','gestao-tela','gestao-adm','celular-perfis-adm','celular-perfis','celular-perfis-simulacao','linha-voltar','linha-inicio','linha-inicio-perfil','linha-versao-sw','gestao-hub','gestao-consulta','man-passagem','man-equipe','gestao-ajustes','gestao-arquivo','equipe-resumo','gestao-pdf','gestao-abertas','gestao-andamento','linha-abertas','man-fluxo','man-passos','mt-etapas','linha-operacao','linha-protecao','linha-abas-turnos','linha-turno-extra','linha-visual','linha-barra-unica','linha-cor-estado','linha-toque','ini-igual','cel-legibilidade','casca-leitura-firme','casca-fuso-foco','waste-soma-so-brl','waste-cabecalho','mt-apagar','os-celular','linha-pontos','linha-mapa-unico','linha-mapa-nivel','linha-mapa-achar','linha-mapa-vincular','linha-mapa-permissao','linha-mapa-desenho','linha-mapa-desativado','linha-fotos-dono','linha-mapa-pacote','linha-atend-calculo','linha-atend','mapa-drive','linha-fotos','linha-estados','equip-saude','equip-ficha-secoes','equip-viz','equip-quadro','equip-planta','equip-mapa','equip-limpeza','equip-os-prazos','equip-linha-tempo','paradas-janela','newsletter','form-resumido','abrindo-prazo','form-campos','form-pdf-leve','filtro-lista','scrap-lado','scrap-catalogo','scrap-descartes','tela','inicializacao','marca','arquivo-unico','metadados','backup-concorrencia','executivo','contraste','outlook','ajustes-usabilidade','rolagem-graficos','timeline','favicon','total-turno','semaforo','lancamento-183','equipamentos-mes','eq-arvore','linha-ficha','importacoes-periodo','entrada','parametros-semaforo','lancamento-unificado','abas-agrupadas','turno-sabado','kkbc-competencia','gel-numeros','gel-fonte-unica','gel-producao','gel-relatorio','enviar-relatorio','equip-ordem','turno-vigente','login-fotos','servidor-dia','formularios','limpeza-3-niveis','limpeza-itens-novos','limpeza-plano-dia','limpeza-qualidade','limpeza-por-pessoa','limpeza-catalogo-csv','limpeza-cota','form-cil-hoje','menu-recolhivel','limpeza-nivel-pessoa','parada-categorias','turno-meia-noite','hora-extra','turno-virada','novidades','abas-config','grade-larguras','lancamento-topo','lancamento-cabecalho','lancamento-validacao','lancamento-modos','par-lote','par-duplicar','par-sim','par-matriz','desempenho-abas','modelos-catalogo','modelos-form','modelos-pacote','modelos-aprovar','modelos-caixa','modelos-drive','modelos-consulta','modelos-rascunho','modelos-editor','modelos-envio','modelos-ponta-a-ponta','consultoria-qa','consultoria-qa-r2','timeline-futuro','limpeza-selo-reprovada','consultoria-qa-anexos','man-pdf-aceite','os-fotos-pdf','modelos-assinatura','consultoria-qa-r3-mot','consultoria-qa-r3-cel','consultoria-qa-r3-nav','linha-ux-242','sim-linha','limpeza-por-equipamento','limpeza-montar','waste-qualidade-sev','versoes-backup-pastas','limpeza-montar-executar','limpeza-execucao-perda','casca-resgate','casca-sobre','linha-sobre','linha-sobre-colisao','casca-sobre-periodo','producao-confirmacao','producao-parada-aberta','producao-duas-estacoes','producao-oee-manual','producao-tela-antiga','casca-janela-seguida','producao-tela-edicao','producao-tela-juiz','producao-abre','producao-abre-juiz','producao-abre-juiz-2','producao-tab-marcado','producao-redesenho','producao-redesenho-outros','casca-mesma-pasta','casca-pronto-tardio','limpeza-pilulas','limpeza-pilulas-fonte2','form-digitar','limpeza-calendario','limpeza-calendario-estacoes','limpeza-ontem','limpeza-ontem-estacoes','limpeza-ontem-ajustes','nav04b-periodo-aba','nav04b-periodo-edicao','nav04b-virada-modulos','nav04b-virada-modulos2','nav04b-virada-campos','nav04b-pasta-cai','menu-rolagem'])P.push({nome:file,exec:()=>run('testes/plataforma/'+file+'.cjs')});
 return P;
}
// roda todos e devolve as falhas; diz quanto cada passo levou, para ver se algum chega perto do limite
export function rodarPassos(todos,erro=console.error,diz=console.log){
 const falhas=[];
 for(const p of todos){
  const t=Date.now();
  try{p.exec();}catch(e){const n=p.nome+(e&&e.code==='ETIMEDOUT'?' (passou de 10 min)':'');falhas.push(n);erro('FALHOU: '+n);}
  diz('passo '+p.nome+': '+Math.round((Date.now()-t)/1000)+' s');
 }
 return falhas;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 let todos=passos().map((p,i)=>({...p,i}));
 const f=opt('--fatia');
 if(f!==null){
  const m=/^(\d+)\/(\d+)$/.exec(f);
  if(!m||+m[1]<1||+m[1]>+m[2]){console.error('--fatia espera N/M, com 1<=N<=M');process.exit(2);}
  todos=todos.filter(p=>p.i%+m[2]===+m[1]-1);
 }
 if(args.includes('--listar')){process.stdout.write(todos.map(p=>p.nome).join('\n')+'\n');}   // uma escrita só, sem process.exit: saída por pipe não é cortada
 else{
 run('scripts/preparar-testes.mjs');
 const falhas=rodarPassos(todos);
 console.log('\n'+(todos.length-falhas.length)+'/'+todos.length+' passos ok'+(f?' (fatia '+f+')':''));
 if(falhas.length){console.error('Falharam '+falhas.length+':\n - '+falhas.join('\n - '));process.exit(1);}
 }
}
