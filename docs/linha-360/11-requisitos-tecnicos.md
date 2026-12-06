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

Atualização (2026-12-05): não há rascunho automático. A gravação é explícita e segue o contrato 3 do `CLAUDE.md`: releitura, backup, aplicação da fila e confirmação.


### 14.14 Sessão e concorrência

Atualização (2026-12-05): não há sessão de servidor. A identificação é o `vacLogin` e, sem sessão, a página só consulta (contrato 4). A concorrência entre abas e estações é tratada por fila durável, reservas por pasta e Web Locks, com releitura antes de gravar (contrato 3).


### 14.15 Segurança técnica

Atualização (2026-12-05): não há servidor. A permissão é controle do aplicativo (perfis e `vacLogin`; ver [MODELO-DE-ACESSO](../MODELO-DE-ACESSO.md)) e não substitui as permissões de arquivo da rede. Texto digitado é escapado com `vacEsc` antes de ir para o HTML.


### 14.16 Upload da imagem da planta

Atualização (2026-12-05): não há upload. A planta é o arquivo `IMAGENS/PLANTA_BAIXA.SVG` na pasta da linha; para atualizá-la, troque o arquivo. Ver [IMAGENS](../IMAGENS.md).


### 14.17 Upload de fotos e evidências

Atualização (2026-12-05): as fotos ficam em `IMAGENS/Linha/` (banco de imagens lido da pasta, JPG, JPEG, PNG, WebP, GIF, SVG, BMP e AVIF). A base guarda só o caminho; miniaturas de até 320 px são geradas ao abrir. Ver [IMAGENS](../IMAGENS.md).


### 14.18 Compatibilidade

A aplicação deverá ser validada, no mínimo, nas versões corporativas suportadas de:

- Microsoft Edge;
- Google Chrome;
- Tablets corporativos utilizados na operação.

Funcionalidades críticas deverão possuir comportamento equivalente nos navegadores suportados.

Diferenças conhecidas deverão ser documentadas.

### 14.19 Observabilidade

Atualização (2026-12-05): não se aplica. Não há servidor, telemetria nem contagem de usuários simultâneos. O diagnóstico está em Saúde dos dados (Verificar pasta e Comparar importação).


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
