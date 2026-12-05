# Linha 360° · Requisitos técnicos e experiência do usuário

Estado: proposta · atualizado 2026-12-05

Parte 11 de 18 da [especificação funcional](../linha-360-especificacao.md) (§14).

## 14. Requisitos técnicos, desempenho e experiência do usuário

A Linha 360° deverá manter uma experiência fluida mesmo quando o mapa apresentar grande quantidade de equipamentos, áreas, pessoas, registros e indicadores.

A solução deverá priorizar:

- Rapidez de carregamento;
- Interações responsivas;
- Clareza visual;
- Estabilidade;
- Escalabilidade;
- Segurança;
- Compatibilidade com desktop e tablet;
- Funcionamento em diferentes níveis de zoom;
- Tratamento adequado de falhas;
- Preservação do trabalho do usuário.

### 14.1 Arquitetura da página

A Linha 360° deverá separar:

- Dados operacionais;
- Dados espaciais;
- Configurações do mapa;
- Preferências do usuário;
- Histórico de versões;
- Camadas visuais;
- Estado temporário da interface.

A alteração visual do mapa não deverá modificar diretamente os registros operacionais sem utilizar os fluxos e validações correspondentes.

O carregamento da página deverá ocorrer progressivamente:

1. Estrutura principal;
2. Mapa e áreas;
3. Equipamentos;
4. Indicadores essenciais;
5. Camadas selecionadas;
6. Registros complementares;
7. Informações detalhadas sob demanda.

A página não deverá aguardar o carregamento de todas as integrações para exibir o mapa.

### 14.2 Desempenho esperado

Metas iniciais recomendadas:

- Exibir a estrutura principal em até 2 segundos;
- Exibir mapa, áreas e equipamentos em até 4 segundos;
- Responder a clique ou seleção em até 300 milissegundos;
- Aplicar filtros simples em até 2 segundos;
- Abrir o painel lateral em até 1 segundo;
- Reposicionar elementos sem travamentos perceptíveis;
- Atualizar camadas sem recarregar toda a página;
- Manter navegação fluida durante zoom e movimentação;
- Informar operações que levem mais de 2 segundos;
- Permitir cancelamento de operações longas, quando aplicável.

As metas deverão ser medidas em ambiente corporativo e com volume de dados representativo.

### 14.3 Volume inicial de referência

A solução deverá ser projetada para suportar, por linha:

- Até 100 áreas ou polígonos;
- Até 500 equipamentos e componentes;
- Até 300 pessoas disponíveis;
- Até 5.000 registros visíveis no período selecionado;
- Até 50.000 registros históricos consultados por filtro;
- Até 20 camadas configuráveis;
- Até 10 usuários simultâneos editando ou consultando;
- Histórico de versões do mapa;
- Indicadores em múltiplos períodos.

Quando o volume ultrapassar esses limites, o sistema deverá manter a usabilidade por meio de:

- Agrupamento;
- Paginação;
- Carregamento sob demanda;
- Agregação por área;
- Agregação por equipamento;
- Limitação temporal;
- Simplificação visual conforme o zoom.

Os limites definitivos deverão ser validados por testes de carga.

### 14.4 Renderização do mapa

Para preservar o desempenho:

- Somente elementos visíveis deverão ser detalhados;
- Registros próximos deverão ser agrupados;
- Elementos fora da área visível poderão ser descarregados temporariamente;
- Polígonos deverão utilizar geometria simplificada quando o zoom estiver distante;
- Imagens deverão utilizar tamanho otimizado;
- Indicadores detalhados deverão ser carregados sob demanda;
- Animações deverão ser limitadas;
- Atualizações frequentes deverão evitar recriar o mapa completo.

O sistema deverá manter precisão suficiente para seleção, posicionamento e identificação dos elementos.

### 14.5 Controle de zoom e detalhe

A quantidade de informação deverá variar conforme o zoom.

#### Zoom distante

Exibir:

- Limites das áreas;
- Cor geral da criticidade;
- Estado consolidado;
- Mapa de calor;
- Indicadores gerais.

#### Zoom intermediário

Exibir:

- Equipamentos;
- Código ou nome curto;
- Status;
- OEE resumido;
- Agrupamentos de registros;
- Cobertura de conhecimento.

#### Zoom próximo

Exibir:

- Componentes;
- Pessoas;
- Registros individuais;
- Pontos de inspeção;
- Ícones detalhados;
- Informações adicionais;
- Controles de edição, quando autorizados.

A transição entre os níveis deverá ser progressiva e não deverá alterar a posição atual do usuário.

### 14.6 Responsividade

A interface deverá possuir comportamento específico para:

- Monitor corporativo;
- Notebook;
- Tablet na horizontal;
- Tablet na vertical;
- Tela ampla de gestão.

No tablet:

- Painéis deverão ocupar espaço controlado;
- Botões deverão possuir área adequada para toque;
- Ações de botão direito deverão possuir alternativa;
- Arrastar e soltar deverá funcionar por toque;
- Zoom deverá funcionar por gesto de pinça;
- Informações essenciais deverão permanecer acessíveis;
- A edição estrutural poderá ser limitada quando a precisão não for suficiente.

O uso em celular poderá ser limitado à consulta resumida e criação de apontamentos simples, caso não seja possível manter uma boa experiência completa.

### 14.7 Acessibilidade

A Linha 360° deverá seguir práticas atuais de acessibilidade, utilizando como referência a WCAG 2.2 nível AA.

Requisitos mínimos:

- Contraste adequado;
- Navegação por teclado;
- Foco visível;
- Textos alternativos;
- Tooltips acessíveis;
- Rótulos nos campos;
- Mensagens de erro compreensíveis;
- Uso de ícones além das cores;
- Compatibilidade com leitores de tela nas funções principais;
- Escala de texto sem quebra da interface;
- Alternativa textual para informações exclusivamente espaciais.

O mapa de calor não deverá depender somente da percepção de cores.

### 14.8 Consistência visual

A Linha 360° deverá seguir o padrão visual da plataforma.

Manter consistência em:

- Cores;
- Tipografia;
- Ícones;
- Botões;
- Cards;
- Campos;
- Filtros;
- Painéis laterais;
- Estados de carregamento;
- Mensagens;
- Tabelas;
- Gráficos;
- Modais.

Novos padrões visuais deverão ser documentados antes de serem reutilizados em outros módulos.

### 14.9 Estados da interface

Todos os componentes deverão possuir estados definidos.

Exemplos:

- Carregando;
- Carregado;
- Vazio;
- Sem resultado;
- Sem permissão;
- Sem configuração;
- Sem conexão;
- Desatualizado;
- Com erro;
- Parcialmente disponível;
- Em edição;
- Com alteração não salva;
- Bloqueado;
- Inativo.

A ausência de informação não deverá resultar em área vazia sem explicação.

### 14.10 Mensagens de carregamento

Durante operações longas, informar:

- O que está sendo processado;
- Progresso, quando disponível;
- Tempo estimado, quando confiável;
- Possibilidade de cancelamento;
- Resultado da operação.

Exemplos:

- Carregando equipamentos;
- Atualizando indicadores;
- Calculando mapa de calor;
- Validando áreas;
- Publicando nova versão;
- Sincronizando ordens de serviço.

A atualização de uma camada não deverá bloquear toda a página quando não for necessário.

### 14.11 Tratamento de erros

As mensagens de erro deverão informar:

- O que não foi concluído;
- Qual dado ou funcionalidade foi afetado;
- Se o trabalho do usuário foi preservado;
- Qual ação pode ser executada;
- Se será realizada nova tentativa;
- Como registrar suporte, quando necessário.

Evitar mensagens genéricas como:

> Ocorreu um erro.

Preferir:

> Não foi possível carregar as ordens de serviço. O mapa e os demais dados permanecem disponíveis. Tente atualizar a camada de Manutenção.

### 14.12 Recuperação de falhas

Em caso de falha, o sistema deverá:

- Preservar o rascunho;
- Evitar perda de pontos desenhados;
- Manter alterações locais temporariamente;
- Permitir nova tentativa;
- Evitar duplicidade;
- Informar o que foi ou não salvo;
- Registrar o erro;
- Restaurar o último estado válido.

Durante a criação de uma área, uma falha de comunicação não deverá apagar o polígono antes de o usuário poder tentar salvar novamente.

### 14.13 Salvamento automático

No modo de edição, o sistema deverá salvar automaticamente o rascunho:

- Após alteração relevante;
- Em intervalo configurável;
- Antes de atualização da página;
- Antes de troca de modo;
- Antes de encerrar a sessão, quando possível.

A interface deverá informar:

- Salvando;
- Salvo;
- Alterações pendentes;
- Falha ao salvar;
- Último salvamento válido.

O salvamento automático não deverá publicar o mapa.

### 14.14 Sessão e concorrência

Quando a sessão estiver próxima de expirar:

- Informar o usuário;
- Preservar o rascunho;
- Permitir renovação da sessão;
- Evitar perda de trabalho;
- Bloquear publicação sem autenticação válida.

Quando outro usuário alterar o mesmo elemento:

- Informar o conflito;
- Exibir a alteração mais recente;
- Permitir comparação;
- Impedir sobrescrita silenciosa;
- Solicitar decisão do usuário autorizado.

### 14.15 Segurança técnica

A solução deverá:

- Validar permissões no servidor;
- Não depender apenas de ocultação visual;
- Validar todos os identificadores;
- Validar arquivos enviados;
- Limitar tamanho e tipo dos anexos;
- Proteger contra conteúdo malicioso;
- Registrar ações críticas;
- Controlar exportações;
- Aplicar expiração de sessão;
- Proteger dados em trânsito;
- Restringir informações sensíveis;
- Evitar exposição de detalhes técnicos em mensagens de erro.

Toda integração deverá utilizar autenticação e autorização compatíveis com os padrões corporativos vigentes.

### 14.16 Upload da imagem da planta

O upload deverá aceitar inicialmente:

- PNG;
- JPG;
- JPEG.

Regras recomendadas:

- Tamanho máximo inicial de 15 MB;
- Resolução máxima configurável;
- Compressão automática quando necessária;
- Validação de tipo real do arquivo;
- Bloqueio de arquivos corrompidos;
- Geração de miniatura;
- Preservação do arquivo original autorizado;
- Registro do usuário e da data do envio.

Se a planta estiver em PDF, o sistema deverá orientar a conversão ou possuir fluxo controlado para convertê-la em imagem.

### 14.17 Upload de fotos e evidências

Fotos e evidências deverão:

- Respeitar os limites do módulo de origem;
- Possuir identificação do registro;
- Registrar autor e data;
- Permitir descrição;
- Permitir visualização sem download, quando autorizado;
- Utilizar miniaturas;
- Manter o arquivo original;
- Respeitar permissões;
- Ser verificadas antes do armazenamento.

A Linha 360° não deverá criar uma biblioteca paralela de anexos quando já existir repositório oficial.

### 14.18 Compatibilidade

A aplicação deverá ser validada, no mínimo, nas versões corporativas suportadas de:

- Microsoft Edge;
- Google Chrome;
- Tablets corporativos utilizados na operação.

Funcionalidades críticas deverão possuir comportamento equivalente nos navegadores suportados.

Diferenças conhecidas deverão ser documentadas.

### 14.19 Observabilidade

A solução deverá registrar indicadores técnicos como:

- Tempo de carregamento;
- Tempo de resposta;
- Erros por operação;
- Falhas de integração;
- Usuários simultâneos;
- Quantidade de elementos renderizados;
- Tempo de cálculo do mapa de calor;
- Tempo de aplicação dos filtros;
- Publicações concluídas;
- Publicações com falha;
- Conflitos de edição;
- Uso por modo de visualização.

Esses dados deverão apoiar melhoria contínua e diagnóstico de problemas.

### 14.20 Testes técnicos

A implementação deverá possuir testes para:

- Desenho de polígonos;
- Fechamento de áreas;
- Identificação de equipamentos dentro da área;
- Arrastar e soltar;
- Cálculo das coordenadas;
- Regras de sobreposição;
- Filtros;
- Mapa de calor;
- Permissões;
- Histórico;
- Publicação;
- Restauração;
- Integrações;
- Dados ausentes;
- Falhas de comunicação;
- Conflitos de edição;
- Responsividade;
- Acessibilidade;
- Desempenho.

Os testes deverão utilizar volumes próximos do cenário real, evitando validar apenas mapas com poucos elementos.

### 14.21 Critérios técnicos de conclusão

A solução somente deverá ser considerada tecnicamente pronta quando:

1. O mapa carregar dentro das metas definidas;
2. As interações principais permanecerem fluidas;
3. Os dados espaciais forem preservados corretamente;
4. As permissões forem verificadas no servidor;
5. Os erros possuírem tratamento adequado;
6. O rascunho sobreviver a falhas recuperáveis;
7. As integrações não gerarem duplicidades;
8. Os dados ausentes estiverem diferenciados de zero;
9. A experiência em tablet estiver validada;
10. Os testes de carga, segurança, acessibilidade e regressão estiverem aprovados.
    ## 15. Critérios de aceite funcional

A Linha 360° será considerada funcionalmente aprovada quando os critérios desta seção forem atendidos e validados pelos usuários responsáveis.

Os critérios deverão ser utilizados para:

- Refinamento técnico;
- Planejamento da implementação;
- Criação dos testes;
- Homologação;
- Aceite da entrega;
- Prevenção de interpretações diferentes sobre o escopo.

### 15.1 Acesso e carregamento inicial

A funcionalidade será aceita quando:

1. O usuário autorizado conseguir acessar a Linha 360°;
2. A linha padrão for carregada corretamente;
3. O mapa publicado for apresentado;
4. As áreas e os equipamentos forem carregados;
5. O sistema informar a última atualização dos dados;
6. Os modos de visualização permitidos estiverem disponíveis;
7. Os filtros padrão forem aplicados;
8. As camadas respeitarem o modo selecionado;
9. O usuário sem permissão receber uma mensagem adequada;
10. Uma falha em uma integração não impedir a abertura completa do mapa.

### 15.2 Criação do mapa

A funcionalidade será aceita quando o usuário autorizado conseguir:

1. Criar um mapa em branco;
2. Carregar uma imagem da planta;
3. Ajustar posição e escala da imagem;
4. Substituir a imagem sem excluir automaticamente os elementos posicionados;
5. Salvar a configuração como rascunho;
6. Visualizar alterações antes da publicação;
7. Descartar alterações ainda não publicadas;
8. Publicar uma nova versão;
9. Consultar a versão publicada;
10. Restaurar uma versão anterior por meio de um novo rascunho.

### 15.3 Desenho de áreas por pontos

A criação de áreas será aceita quando:

1. O usuário selecionar a opção **Criar área**;
2. Cada clique criar um novo ponto;
3. Os pontos forem conectados visualmente;
4. O usuário conseguir fechar a área clicando no primeiro ponto;
5. O usuário também conseguir utilizar o comando **Fechar área**;
6. O sistema impedir o fechamento de um polígono inválido;
7. O usuário conseguir desfazer o último ponto;
8. O usuário conseguir cancelar o desenho;
9. O desenho permanecer disponível durante o zoom e a movimentação do mapa;
10. O formulário da área abrir após o fechamento do polígono.

### 15.4 Cadastro e edição de áreas

A área será considerada corretamente cadastrada quando:

1. Possuir nome;
2. Possuir código, quando obrigatório;
3. Possuir categoria ou tipo;
4. Estiver vinculada à linha;
5. Possuir cor definida;
6. Possuir polígono válido;
7. Possuir status;
8. Registrar o usuário responsável pela criação;
9. Registrar data e hora;
10. Ficar disponível no rascunho do mapa.

A edição será aceita quando o usuário autorizado conseguir:

- Mover um ponto;
- Adicionar um ponto;
- Remover um ponto;
- Mover a área completa;
- Alterar nome;
- Alterar cor;
- Alterar tipo;
- Duplicar;
- Bloquear;
- Inativar.

### 15.5 Equipamentos localizados dentro da área

A associação automática será aceita quando:

1. O sistema identificar os equipamentos posicionados dentro do polígono;
2. A validação utilizar a coordenada central do equipamento;
3. O sistema apresentar a lista antes de criar os vínculos;
4. O usuário conseguir confirmar todos;
5. O usuário conseguir remover itens da seleção;
6. O usuário conseguir incluir equipamento próximo;
7. Equipamentos parcialmente sobrepostos forem identificados;
8. O sistema solicitar definição da área principal em caso de conflito;
9. A associação for registrada somente após confirmação;
10. A alteração do perímetro recalcular os equipamentos afetados.

### 15.6 Posicionamento de equipamentos

O posicionamento será aceito quando:

1. O equipamento existente aparecer na biblioteca;
2. O usuário conseguir arrastá-lo para o mapa;
3. O sistema registrar as coordenadas;
4. O sistema identificar a área de destino;
5. O usuário conseguir confirmar ou alterar a área sugerida;
6. O equipamento permanecer na posição após salvar e recarregar;
7. O usuário conseguir redimensionar;
8. O usuário conseguir girar;
9. O usuário conseguir reposicionar;
10. O equipamento puder ser removido do mapa sem exclusão do cadastro original.

### 15.7 Prevenção de conflitos espaciais

A validação será aceita quando:

1. Áreas produtivas do mesmo nível não puderem ser publicadas com sobreposição não resolvida;
2. A região sobreposta for destacada;
3. Os elementos envolvidos forem identificados;
4. Equipamentos sobrepostos forem sinalizados;
5. O sistema diferenciar erro, alerta e informação;
6. O usuário conseguir corrigir o conflito;
7. Sobreposições permitidas entre camadas diferentes forem preservadas;
8. A publicação for bloqueada somente nos conflitos definidos como impeditivos.

### 15.8 Criação de registros pelo mapa

A criação será aceita quando o usuário conseguir criar pelo mapa:

- Problema;
- Ordem de serviço ou solicitação;
- Ação;
- Checklist;
- Desvio de qualidade;
- Risco de segurança;
- Observação;
- Foto;
- Ponto de inspeção.

Ao criar um registro, o sistema deverá:

1. Identificar a linha;
2. Identificar a área;
3. Identificar o equipamento, quando aplicável;
4. Registrar a coordenada;
5. Abrir o formulário adequado;
6. Exigir os campos obrigatórios;
7. Salvar no módulo oficial;
8. Exibir o item no mapa;
9. Manter o mesmo identificador do módulo de origem;
10. Registrar a criação na auditoria.

### 15.9 Arrastar e soltar registros

O arrastar e soltar será aceito quando:

1. O usuário conseguir arrastar um registro existente;
2. Os destinos válidos forem destacados;
3. Destinos inválidos forem bloqueados;
4. O sistema diferenciar equipamento, área e ponto livre;
5. O contexto do destino for preenchido automaticamente;
6. O vínculo for apresentado antes da confirmação;
7. O registro não for duplicado;
8. O posicionamento permanecer após recarregar;
9. A movimentação posterior manter histórico;
10. A remoção do mapa não excluir o registro original.

### 15.10 Criação por formulário

A criação convencional será aceita quando:

1. O botão **Adicionar** estiver disponível para o usuário autorizado;
2. O usuário conseguir selecionar o tipo de registro;
3. O formulário apresentar os campos de localização;
4. O usuário conseguir selecionar a localização pelo mapa;
5. O usuário conseguir selecionar linha, área e equipamento pelos campos;
6. A localização selecionada for validada;
7. O registro aparecer no ponto correto após salvar;
8. Os campos obrigatórios respeitarem as regras do módulo de origem.

### 15.11 Checklists

A funcionalidade será aceita quando:

1. Um checklist existente puder ser vinculado a área, equipamento ou ponto;
2. Um novo checklist puder ser criado;
3. Frequência, turno, prazo e responsáveis puderem ser definidos;
4. O status estiver visível no mapa;
5. Checklists atrasados possuírem destaque;
6. Itens reprovados puderem gerar problema;
7. Itens reprovados puderem gerar ação;
8. Itens reprovados puderem gerar ordem de serviço;
9. O registro criado herdar a localização;
10. O histórico de execução puder ser consultado.

### 15.12 Mapa de calor

O mapa de calor será aceito quando:

1. O usuário conseguir ativar e desativar a camada;
2. O usuário conseguir escolher o indicador;
3. O usuário conseguir selecionar quantidade;
4. O usuário conseguir selecionar impacto;
5. O usuário conseguir selecionar índice ponderado;
6. A legenda informar os intervalos;
7. Os valores responderem aos filtros;
8. O sistema diferenciar zero de ausência de dados;
9. O usuário conseguir visualizar por área;
10. O usuário conseguir visualizar por equipamento;
11. O usuário conseguir visualizar por ponto;
12. O detalhamento informar os registros que formaram o resultado.

### 15.13 Normalização do mapa de calor

A normalização será aceita quando:

1. O usuário conseguir visualizar o valor absoluto;
2. O usuário conseguir selecionar uma taxa disponível;
3. O sistema informar o denominador utilizado;
4. O período for equivalente;
5. A legenda for atualizada;
6. Rankings utilizarem o mesmo critério do mapa;
7. Comparações incompatíveis forem bloqueadas ou informadas;
8. O método escolhido aparecer no título ou na legenda.

### 15.14 OEE por equipamento

A visualização será aceita quando:

1. Equipamentos com OEE próprio exibirem o valor individual;
2. A meta estiver disponível;
3. Disponibilidade, Performance e Qualidade puderem ser consultadas;
4. A diferença para a meta estiver correta;
5. A tendência estiver disponível;
6. O valor herdado estiver claramente identificado;
7. Equipamento sem medição própria não receber automaticamente o OEE da linha como valor individual;
8. Dados ausentes não aparecerem como zero;
9. A fonte e a última atualização estiverem disponíveis;
10. O equipamento puder ser localizado pelo ranking de perda.

### 15.15 Pessoas e alocação

A alocação será aceita quando:

1. O usuário autorizado conseguir selecionar uma pessoa;
2. A pessoa puder ser arrastada para área, equipamento ou posto;
3. O sistema verificar disponibilidade;
4. O sistema verificar conflito de horário;
5. O sistema verificar competência mínima;
6. Alertas forem exibidos antes da confirmação;
7. A alocação for registrada por período e turno;
8. A pessoa aparecer no mapa;
9. Uma realocação manter histórico;
10. Dados pessoais não necessários não forem exibidos.

### 15.16 Conhecimento por equipamento

A gestão de competências será aceita quando:

1. Uma pessoa puder receber competência por equipamento;
2. A competência puder ser separada por tipo;
3. O nível puder variar de 0 a 5;
4. Avaliador e data forem registrados;
5. A validade puder ser configurada;
6. Evidências puderem ser relacionadas;
7. Competências vencidas não forem consideradas cobertura válida;
8. O histórico de avaliações for preservado;
9. O usuário conseguir consultar equipamentos por pessoa;
10. O usuário conseguir consultar pessoas por equipamento.

### 15.17 Cobertura mínima

O cálculo será aceito quando:

1. Cada equipamento puder possuir requisitos mínimos;
2. Os requisitos puderem variar por competência;
3. A quantidade mínima de pessoas puder ser definida;
4. O nível mínimo puder ser definido;
5. Pessoas disponíveis forem consideradas;
6. Pessoas alocadas forem identificadas;
7. Competências vencidas forem excluídas;
8. O sistema diferenciar cobertura adequada, parcial e insuficiente;
9. Dependência de uma única pessoa for identificada;
10. O usuário conseguir acessar o detalhamento da lacuna.

### 15.18 Pesquisa global

A pesquisa será aceita quando:

1. Localizar área;
2. Localizar equipamento por código ou nome;
3. Localizar pessoa;
4. Localizar problema;
5. Localizar ordem de serviço;
6. Localizar ação;
7. Localizar checklist;
8. Agrupar resultados por tipo;
9. Centralizar o resultado no mapa;
10. Abrir o painel de detalhes;
11. Informar quando o item ainda não possuir localização;
12. Permitir vinculação quando o usuário possuir autorização.

### 15.19 Filtros

Os filtros serão aceitos quando:

1. Linha, período e turno puderem ser selecionados;
2. Área e equipamento puderem ser selecionados;
3. Status, criticidade e responsável puderem ser aplicados;
4. Filtros ativos estiverem visíveis;
5. Um filtro individual puder ser removido;
6. Todos os filtros puderem ser limpos;
7. Mapa, cards e rankings forem atualizados em conjunto;
8. O painel de detalhes respeitar os filtros;
9. O usuário conseguir salvar uma combinação de filtros;
10. O sistema conseguir restaurar o padrão.

### 15.20 Modos e camadas

A funcionalidade será aceita quando:

1. Os modos definidos estiverem disponíveis conforme a permissão;
2. Cada modo ativar suas camadas padrão;
3. O usuário conseguir ativar ou desativar camadas;
4. A troca de modo preservar o contexto aplicável;
5. O mapa evitar a exibição simultânea excessiva de elementos;
6. Registros próximos forem agrupados;
7. O detalhamento aumentar conforme o zoom;
8. A legenda acompanhar as camadas ativas;
9. A indisponibilidade de uma camada for informada;
10. As preferências puderem ser salvas.

### 15.21 Painel de gestão

O painel será aceito quando:

1. Os cards mínimos estiverem disponíveis;
2. Os valores responderem aos filtros;
3. Cada card apresentar atualização e tendência;
4. A seleção de um card filtrar o mapa;
5. Rankings permitirem localizar os itens;
6. Alertas prioritários apresentarem origem;
7. Pendências puderem ser abertas;
8. O usuário conseguir retornar à visão anterior;
9. Dados desatualizados estiverem identificados;
10. A configuração do painel puder ser personalizada conforme a permissão.

### 15.22 Histórico e versões

O controle de versões será aceito quando:

1. Alterações estruturais forem salvas como rascunho;
2. A versão publicada permanecer disponível durante a edição;
3. O sistema registrar editor;
4. O sistema registrar publicador;
5. O sistema registrar motivo;
6. Duas versões puderem ser comparadas;
7. Diferenças forem exibidas no mapa;
8. Uma versão anterior puder ser utilizada para criar novo rascunho;
9. Nenhum histórico for apagado na restauração;
10. A publicação executar validações.

### 15.23 Permissões

As permissões serão aceitas quando:

1. Um visualizador não conseguir editar o mapa;
2. Um operador conseguir criar apenas registros autorizados;
3. Um editor conseguir alterar o rascunho;
4. Um editor sem permissão de publicação não conseguir publicar;
5. Um publicador conseguir revisar e publicar;
6. Dados de competências respeitarem permissão específica;
7. Exportações respeitarem o perfil;
8. O servidor validar todas as permissões;
9. Tentativas bloqueadas forem auditadas;
10. A interface não apresentar ações indisponíveis sem necessidade.

### 15.24 Rastreabilidade

A auditoria será aceita quando registrar:

- Usuário;
- Data e hora;
- Ação;
- Registro afetado;
- Linha;
- Área;
- Equipamento;
- Valor anterior;
- Novo valor;
- Origem;
- Justificativa, quando necessária;
- Resultado da operação.

O histórico deverá ser pesquisável pelos usuários autorizados.

### 15.25 Integrações e qualidade dos dados

As integrações serão aceitas quando:

1. Cada informação possuir fonte definida;
2. Identificadores forem estáveis;
3. Registros não forem duplicados;
4. Alterações do módulo oficial forem refletidas;
5. Dados espaciais permanecerem sob responsabilidade da Linha 360°;
6. Falhas de integração não apagarem o último dado válido;
7. Dados desatualizados forem marcados;
8. Dados ausentes forem diferenciados de zero;
9. O usuário conseguir consultar a última atualização;
10. Operações de contingência forem sincronizadas sem duplicidade.

### 15.26 Desktop e tablet

A experiência será aceita quando:

1. As funções principais operarem em desktop;
2. Consulta, zoom e seleção operarem em tablet;
3. Arrastar e soltar funcionar por toque;
4. Botões possuírem tamanho adequado;
5. O menu de contexto possuir alternativa para toque;
6. Os painéis se adaptarem à tela;
7. A interface não exigir rolagem horizontal desnecessária;
8. O mapa puder ser usado em tela cheia;
9. Funções não suportadas no tablet forem claramente informadas;
10. A criação rápida de registros permanecer disponível.

### 15.27 Desempenho

O desempenho será aceito quando:

1. A estrutura inicial carregar dentro da meta definida;
2. Áreas e equipamentos forem apresentados dentro da meta;
3. Clique e seleção não apresentarem atraso perceptível;
4. Zoom e movimentação permanecerem fluidos;
5. Filtros não recarregarem toda a página sem necessidade;
6. Registros forem agrupados em grandes volumes;
7. Operações longas apresentarem andamento;
8. O usuário puder continuar utilizando partes não afetadas;
9. Os testes de carga forem executados com volume representativo;
10. Os resultados forem registrados e aprovados.

### 15.28 Acessibilidade

A acessibilidade será aceita quando:

1. As funções essenciais puderem ser acessadas por teclado;
2. O foco estiver visível;
3. As cores possuírem contraste suficiente;
4. Informações críticas não dependerem somente da cor;
5. Campos possuírem rótulos;
6. Mensagens de erro forem compreensíveis;
7. O mapa possuir alternativa textual para informações essenciais;
8. Ícones possuírem descrição;
9. A ampliação do texto não quebrar as funções principais;
10. Os testes de acessibilidade forem executados.

### 15.29 Recuperação de falhas

A recuperação será aceita quando:

1. Falhas de rede não apagarem o rascunho;
2. Pontos desenhados puderem ser recuperados;
3. O sistema informar o que foi salvo;
4. O usuário conseguir tentar novamente;
5. A nova tentativa não duplicar registros;
6. O último estado válido permanecer disponível;
7. Conflitos de edição forem informados;
8. Sobrescritas silenciosas não ocorrerem;
9. Erros técnicos forem registrados;
10. O usuário receber orientação objetiva.

### 15.30 Homologação final

A homologação deverá envolver representantes de:

- Operação;
- Supervisão;
- Manutenção;
- Qualidade;
- Segurança;
- Engenharia;
- Gestão de pessoas ou treinamento;
- Tecnologia da informação;
- Administração da plataforma.

A entrega será considerada aprovada quando:

1. Os cenários prioritários forem executados;
2. Os critérios obrigatórios forem atendidos;
3. Erros impeditivos estiverem resolvidos;
4. Riscos residuais estiverem documentados;
5. Responsáveis pelas informações estiverem definidos;
6. Permissões estiverem validadas;
7. Integrações críticas estiverem funcionando;
8. Usuários-chave estiverem treinados;
9. O plano de suporte estiver definido;
10. O aceite funcional estiver registrado.
    ## 16. Fases de implementação e priorização

A implementação da Linha 360° deverá ser realizada em fases para reduzir risco, permitir validações intermediárias e evitar que funcionalidades avançadas sejam construídas antes da estabilização da base espacial.

Cada fase deverá ser validada antes do início da fase seguinte.

---

### 16.1 Fase 1 — Mapa e estrutura espacial

#### Objetivo

Criar a base visual e estrutural necessária para representar a linha, suas áreas e seus equipamentos.

#### Escopo

- Abrir a aba Linha 360°;
- Carregar uma imagem da planta;
- Criar mapa em branco;
- Navegar pelo mapa;
- Aplicar zoom;
- Utilizar modo tela cheia;
- Criar áreas por pontos;
- Fechar o polígono clicando no primeiro ponto;
- Criar áreas por comando de fechamento;
- Editar os pontos do polígono;
- Nomear e classificar áreas;
- Definir cores;
- Identificar equipamentos dentro da área;
- Posicionar equipamentos por arrastar e soltar;
- Posicionar equipamentos por formulário;
- Mover, redimensionar e girar equipamentos;
- Salvar alterações como rascunho;
- Publicar uma versão;
- Consultar histórico básico de versões.

#### Resultado esperado

Ao final da Fase 1, deverá existir um mapa navegável contendo:

- Imagem ou fundo da linha;
- Áreas produtivas;
- Equipamentos posicionados;
- Vínculos entre equipamentos e áreas;
- Separação entre consulta e edição;
- Rascunho e versão publicada.

#### Fora do escopo desta fase

- Mapa de calor avançado;
- Competências;
- Alocação de pessoas;
- Cálculo de cobertura;
- Comparações avançadas;
- Recomendações automáticas;
- Inteligência preditiva.

---

### 16.2 Fase 2 — Registros operacionais no mapa

#### Objetivo

Transformar o mapa em uma interface ativa para lançamento e consulta de informações operacionais.

#### Escopo

- Criar problema pelo mapa;
- Vincular problema existente;
- Criar ordem de serviço ou solicitação;
- Vincular ordem de serviço existente;
- Criar ação;
- Vincular ação existente;
- Criar e posicionar checklist;
- Vincular checklist existente;
- Criar observação;
- Adicionar foto;
- Criar ponto de inspeção;
- Criar desvio de qualidade;
- Criar risco de segurança;
- Posicionar registros por arrastar e soltar;
- Posicionar registros por formulário;
- Agrupar registros próximos;
- Exibir painel lateral de detalhes;
- Criar menu de contexto;
- Implementar pesquisa global;
- Aplicar filtros básicos.

#### Resultado esperado

Ao final da Fase 2, o usuário deverá conseguir:

- Selecionar um equipamento;
- Consultar registros relacionados;
- Criar um registro no local selecionado;
- Arrastar um registro existente para o mapa;
- Localizar problemas, ordens de serviço e checklists;
- Navegar até o ponto correspondente;
- Consultar informações sem sair da Linha 360°.

#### Dependências

- Cadastros oficiais disponíveis;
- Identificadores únicos;
- Formulários dos módulos de origem;
- Regras de permissão;
- Estrutura básica de auditoria.

---

### 16.3 Fase 3 — OEE, indicadores e mapa de calor

#### Objetivo

Transformar os registros e indicadores em uma visão visual de desempenho e criticidade.

#### Escopo

- Exibir OEE por equipamento;
- Exibir meta;
- Exibir Disponibilidade, Performance e Qualidade;
- Diferenciar OEE próprio de OEE herdado;
- Mostrar tendência;
- Mostrar status operacional;
- Criar mapa de calor por quantidade;
- Criar mapa de calor por impacto;
- Criar índice ponderado de criticidade;
- Exibir mapa de calor por área;
- Exibir mapa de calor por equipamento;
- Exibir mapa de calor por ponto;
- Criar rankings;
- Criar cards;
- Criar resumo por área;
- Criar resumo por equipamento;
- Comparar períodos;
- Salvar visualizações.

#### Resultado esperado

Ao final da Fase 3, o usuário deverá conseguir responder:

- Qual área está mais crítica;
- Qual equipamento está gerando maior impacto;
- Onde estão concentradas as perdas;
- Qual equipamento está abaixo da meta;
- Qual componente do OEE está provocando a perda;
- Quais registros formaram o resultado;
- Como o período atual se compara ao anterior.

#### Dependências

- Fonte oficial de OEE;
- Metas cadastradas;
- Paradas vinculadas aos equipamentos;
- Dados de produção;
- Critérios de criticidade;
- Regras de normalização;
- Qualidade mínima dos dados.

---

### 16.4 Fase 4 — Pessoas, alocação e competências

#### Objetivo

Incorporar a força de trabalho e o conhecimento técnico à gestão espacial da linha.

#### Escopo

- Visualizar pessoas disponíveis;
- Alocar pessoa em linha, área, equipamento ou posto;
- Realocar pessoa;
- Registrar vigência da alocação;
- Cadastrar competência por equipamento;
- Cadastrar competência por tipo;
- Utilizar níveis de 0 a 5;
- Registrar avaliação e validade;
- Exibir competências vencidas;
- Definir requisitos mínimos por equipamento;
- Calcular cobertura;
- Identificar lacunas;
- Identificar dependência crítica;
- Criar matriz de conhecimento;
- Consultar equipamentos por pessoa;
- Consultar pessoas por equipamento;
- Criar necessidade de treinamento;
- Criar plano de desenvolvimento.

#### Resultado esperado

Ao final da Fase 4, o sistema deverá permitir identificar:

- Quem está em cada equipamento;
- Quem pode operar cada máquina;
- Quem pode realizar setup;
- Onde falta cobertura;
- Onde existe dependência de uma única pessoa;
- Quais pessoas estão em treinamento;
- Quais competências estão vencidas;
- Quais treinamentos devem ser priorizados.

#### Dependências

- Cadastro oficial de pessoas;
- Estrutura de turnos;
- Regras de competência;
- Avaliadores definidos;
- Requisitos mínimos por equipamento;
- Permissões para dados de pessoas.

---

### 16.5 Fase 5 — Gestão avançada e inteligência operacional

#### Objetivo

Utilizar os dados integrados para priorização, comparação e suporte à tomada de decisão.

#### Escopo

- Comparar áreas;
- Comparar equipamentos semelhantes;
- Comparar turnos;
- Comparar antes e depois de uma intervenção;
- Correlacionar problemas, ordens de serviço, OEE e competências;
- Identificar recorrências;
- Identificar concentração anormal de eventos;
- Criar alertas avançados;
- Criar recomendações de priorização;
- Criar visualização histórica;
- Reproduzir evolução no tempo;
- Criar indicadores de efetividade das ações;
- Criar análises de risco operacional;
- Criar visão executiva;
- Gerar relatórios programados.

#### Resultado esperado

Ao final da Fase 5, a Linha 360° deverá apoiar decisões como:

- Qual equipamento deve ser tratado primeiro;
- Qual perda apresenta maior impacto;
- Qual ação produziu resultado;
- Qual área está aumentando sua criticidade;
- Qual turno precisa de reforço;
- Qual treinamento reduz maior risco operacional;
- Onde existe recorrência sem solução definitiva.

#### Condição para iniciar

A Fase 5 somente deverá começar após:

- Estabilização das integrações;
- Validação da qualidade dos dados;
- Uso consistente das fases anteriores;
- Definição dos responsáveis;
- Validação das regras de cálculo;
- Existência de histórico suficiente.

---

### 16.6 Produto mínimo viável

O produto mínimo viável deverá incluir as Fases 1 e 2.

O MVP deverá permitir:

1. Carregar ou criar o mapa;
2. Criar áreas por pontos;
3. Fechar e editar polígonos;
4. Identificar equipamentos dentro das áreas;
5. Posicionar equipamentos;
6. Salvar rascunho;
7. Publicar uma versão;
8. Selecionar equipamentos;
9. Criar problemas;
10. Vincular ordens de serviço;
11. Posicionar checklists;
12. Criar ações;
13. Criar registros por formulário;
14. Posicionar registros por arrastar e soltar;
15. Pesquisar equipamentos e registros;
16. Aplicar filtros básicos;
17. Consultar detalhes pelo painel lateral;
18. Manter histórico das alterações.

O MVP deverá ser validado com usuários reais antes da implementação das funcionalidades avançadas.

---

### 16.7 Protótipo inicial

Antes do desenvolvimento definitivo, criar um protótipo contendo:

- Uma linha produtiva;
- Uma imagem de fundo;
- Duas áreas desenhadas por pontos;
- Cinco equipamentos;
- Um equipamento parcialmente sobre duas áreas;
- Um problema;
- Uma ordem de serviço;
- Uma ação;
- Um checklist;
- Um ponto de inspeção;
- Um painel lateral;
- Pesquisa;
- Filtros;
- Um exemplo simplificado de mapa de calor;
- Uma pessoa alocada;
- Uma competência cadastrada.

O protótipo deverá testar principalmente:

- Clareza visual;
- Facilidade para desenhar áreas;
- Facilidade para posicionar equipamentos;
- Compreensão do arrastar e soltar;
- Quantidade de informações exibidas;
- Organização dos painéis;
- Leitura do mapa;
- Navegação em desktop e tablet.

---

### 16.8 Ordem técnica recomendada

Utilizar a seguinte ordem de construção:

1. Modelo de coordenadas;
2. Imagem de fundo;
3. Navegação, zoom e enquadramento;
4. Polígonos;
5. Cadastro de áreas;
6. Posicionamento de equipamentos;
7. Vinculação automática entre equipamento e área;
8. Rascunho;
9. Publicação e versões;
10. Painel de detalhes;
11. Biblioteca de elementos;
12. Arrastar e soltar;
13. Registros no mapa;
14. Pesquisa;
15. Filtros;
16. Camadas;
17. OEE;
18. Mapa de calor;
19. Pessoas;
20. Competências;
21. Cobertura;
22. Comparações;
23. Alertas;
24. Inteligência operacional.

Essa ordem deverá ser ajustada somente quando houver dependência técnica ou operacional documentada.

---

### 16.9 Validação por fase

Cada fase deverá possuir:

- Escopo aprovado;
- Protótipo ou demonstração;
- Critérios de aceite;
- Casos de teste;
- Responsáveis pela validação;
- Registro dos problemas encontrados;
- Correção dos erros impeditivos;
- Aprovação formal;
- Documentação atualizada;
- Treinamento necessário.

Não avançar para a fase seguinte com erros estruturais não resolvidos.

---

### 16.10 Prioridades

Utilizar a seguinte classificação:

#### Prioridade P0 — Obrigatória para funcionamento

- Abrir o mapa;
- Criar áreas;
- Posicionar equipamentos;
- Salvar e publicar;
- Manter os vínculos;
- Garantir permissões;
- Evitar perda de dados.

#### Prioridade P1 — Obrigatória para o MVP

- Criar registros pelo mapa;
- Arrastar e soltar;
- Pesquisa;
- Filtros;
- Painel lateral;
- Histórico;
- Integração com módulos de origem.

#### Prioridade P2 — Gestão de desempenho

- OEE por equipamento;
- Mapa de calor;
- Cards;
- Rankings;
- Comparações;
- Indicadores por área.

#### Prioridade P3 — Pessoas e competências

- Alocação;
- Níveis de conhecimento;
- Requisitos mínimos;
- Cobertura;
- Matriz;
- Treinamentos.

#### Prioridade P4 — Inteligência avançada

- Correlações;
- Recomendações;
- Alertas avançados;
- Análises preditivas;
- Reprodução histórica;
- Relatórios programados.

---

### 16.11 Itens que não deverão bloquear o MVP

Não deverão bloquear a entrega inicial:

- Inteligência artificial;
- Recomendações automáticas;
- Análise preditiva;
- Simulação avançada;
- Reprodução completa da linha do tempo;
- Relatórios executivos avançados;
- Comparação entre várias plantas;
- Aplicativo móvel dedicado;
- Representação tridimensional;
- Realidade aumentada.

Esses itens poderão ser avaliados após a comprovação de uso e valor das funcionalidades principais.

---

### 16.12 Indicadores de sucesso da implantação

Após a implantação, acompanhar:

- Percentual de equipamentos posicionados;
- Percentual de áreas cadastradas;
- Percentual de registros com localização;
- Usuários ativos;
- Frequência de uso;
- Tempo médio para localizar um problema;
- Tempo médio para criar um registro;
- Quantidade de problemas criados pelo mapa;
- Quantidade de ordens vinculadas;
- Redução de registros sem localização;
- Uso do mapa de calor;
- Uso da visão de OEE;
- Cobertura da matriz de conhecimento;
- Redução de equipamentos sem cobertura;
- Satisfação dos usuários.

As metas deverão ser definidas após a medição da situação inicial.
