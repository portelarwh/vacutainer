# Linha 360° · Uso desta especificação

Estado: proposta · atualizado 2026-12-05

Parte 17 de 18 da [especificação funcional](../linha-360-especificacao.md) (§22).

### 22.1 Uso desta especificação

Antes de iniciar uma alteração, o responsável deverá identificar:

1. Qual seção contém o requisito;

2. Qual fase de implementação está relacionada;

3. Qual prioridade foi definida;

4. Quais módulos serão afetados;

5. Quais fontes de dados serão utilizadas;

6. Quais permissões são necessárias;

7. Quais regras de negócio devem ser respeitadas;

8. Quais critérios de aceite precisam ser testados;

9. Quais riscos e decisões pendentes estão relacionados;

10. Quais funcionalidades não deverão ser alteradas.

Não deverá ser necessário reprocessar ou reimplementar toda a especificação para executar uma alteração pontual.

---

### 22.2 Regra para desenvolvimento por requisito

Cada solicitação de desenvolvimento deverá conter:

- Identificador ou título do requisito;
- Seção de referência;
- Objetivo;
- Escopo da alteração;
- Arquivos ou módulos afetados;
- Comportamento esperado;
- Regras de negócio;
- Critérios de aceite;
- Restrições;
- Testes necessários;
- Itens fora do escopo.

Modelo recomendado:

    Implementar: criação de área produtiva por pontos.

    Referência:
    Seção 3 — Criação e desenho das áreas produtivas.
    Seção 15.3 — Critérios de aceite do desenho de áreas.
    Seção 18.2 — Fluxo de criação da área.

    Escopo:
    - Criar pontos por clique;
    - Conectar os pontos;
    - Fechar ao clicar no primeiro ponto;
    - Disponibilizar o botão Fechar área;
    - Permitir desfazer o último ponto;
    - Validar o polígono.

    Não alterar:
    - Cadastro de equipamentos;
    - Mapa de calor;
    - OEE;
    - Competências;
    - Outras páginas da plataforma.

    Testar:
    - Polígono válido;
    - Menos de três pontos;
    - Autointerseção;
    - Cancelamento;
    - Zoom durante o desenho;
    - Fechamento pelo primeiro ponto;
    - Fechamento pelo botão.

---

### 22.3 Regra para alterações pontuais

Quando a solicitação representar uma mudança simples, o desenvolvimento deverá ser limitado ao componente diretamente afetado.

Exemplo:

    Alteração pontual na Linha 360°.

    Arquivo ou componente:
    Componente responsável pela barra superior.

    Alteração:
    Adicionar o botão Criar área.

    Referência:
    Seção 3.2.

    Regras:
    - Mostrar somente no modo de edição;
    - Exigir permissão de edição de áreas;
    - Manter o padrão visual da plataforma;
    - Não alterar outros botões;
    - Não refatorar componentes não relacionados;
    - Executar apenas os testes diretamente afetados.

Não realizar, sem necessidade comprovada:

- Refatoração geral;
- Mudança de arquitetura;
- Renomeação de componentes;
- Alteração de estilos globais;
- Mudança em outros módulos;
- Substituição de bibliotecas;
- Reestruturação do banco;
- Criação de funcionalidades não solicitadas.

---

### 22.4 Regra de não duplicação

Antes de criar uma estrutura, verificar se a plataforma já possui:

- Cadastro;
- Tabela;
- Componente;
- Serviço;
- Formulário;
- API;
- Permissão;
- Indicador;
- Regra;
- Histórico;
- Repositório de documentos;
- Mecanismo de auditoria.

Quando existir uma estrutura oficial:

- Reutilizar;
- Integrar;
- Estender somente quando necessário;
- Manter o identificador original;
- Evitar cópia dos dados;
- Documentar o vínculo.

Uma nova estrutura deverá ser criada somente quando a necessidade não puder ser atendida adequadamente pelo modelo existente.

---

### 22.5 Regra de preservação dos módulos de origem

A Linha 360° deverá funcionar como uma interface integrada.

Ela não deverá substituir silenciosamente:

- Equipamentos;
- Produção;
- Paradas;
- OEE;
- Manutenção;
- Problemas;
- Ações;
- Checklists;
- Qualidade;
- Segurança;
- Pessoas;
- Competências;
- Documentos.

Cada módulo deverá permanecer responsável pelos seus registros oficiais.

A Linha 360° deverá controlar:

- Áreas desenhadas;
- Coordenadas;
- Posicionamentos;
- Vínculos espaciais;
- Configuração do mapa;
- Camadas;
- Visualizações;
- Versões;
- Preferências;
- Histórico espacial.

---

### 22.6 Regra de alteração dos dados

Sempre que uma ação realizada na Linha 360° alterar um registro operacional:

1. Verificar a permissão;

2. Utilizar o serviço ou fluxo oficial;

3. Aplicar as validações do módulo de origem;

4. Preservar o identificador;

5. Registrar a origem da alteração;

6. Atualizar o vínculo espacial;

7. Registrar auditoria;

8. Informar o resultado ao usuário;

9. Atualizar somente as camadas afetadas;

10. Evitar duplicidade.

A Linha 360° não deverá alterar diretamente dados oficiais contornando as regras dos respectivos módulos.

---

### 22.7 Regra para formulários

Todo recurso criado por arrastar e soltar deverá possuir alternativa por formulário.

Os formulários deverão:

- Preencher automaticamente o contexto conhecido;
- Evitar solicitar novamente informações já disponíveis;
- Exibir somente campos relevantes;
- Indicar campos obrigatórios;
- Validar antes do salvamento;
- Preservar o preenchimento em falhas recuperáveis;
- Informar erros de forma objetiva;
- Permitir cancelar sem gerar registro parcial;
- Respeitar o módulo de origem;
- Funcionar em desktop e tablet, quando aplicável.

Exemplo:

Se um problema for criado sobre um equipamento, preencher automaticamente:

- Linha;
- Área;
- Equipamento;
- Coordenada;
- Data e hora;
- Usuário;
- Origem do lançamento.

---

### 22.8 Regra para arrastar e soltar

Toda interação de arrastar e soltar deverá informar:

- O elemento movimentado;
- O destino;
- A ação resultante;
- Se o destino é válido;
- Se existe alerta;
- Se existe bloqueio;
- Qual vínculo será criado;
- Se haverá impacto em registros existentes.

Nenhuma ação deverá ser concluída com significado ambíguo.

Estados recomendados:

- Verde: destino válido;
- Amarelo: exige confirmação;
- Vermelho: destino inválido;
- Cinza: sem vínculo definido.

Após soltar, o sistema deverá apresentar uma confirmação curta quando a ação gerar alteração relevante.

---

### 22.9 Regra para mapa de calor

Toda implementação do mapa de calor deverá informar:

- Indicador;
- Método de cálculo;
- Período;
- Nível espacial;
- Normalização;
- Escala;
- Intervalos;
- Filtros;
- Fonte;
- Última atualização.

O mapa de calor não deverá:

- Utilizar somente quantidade quando o usuário selecionar impacto;
- Tratar dado ausente como zero;
- Ocultar a regra de cálculo;
- Misturar períodos diferentes;
- Comparar valores não equivalentes;
- Utilizar pesos não aprovados;
- Apresentar cor sem legenda;
- Impedir o acesso aos registros de origem.

---

### 22.10 Regra para OEE

A implementação deverá respeitar:

- O cálculo oficial;
- O mesmo período dos filtros;
- A mesma fonte utilizada nos relatórios oficiais;
- A distinção entre OEE individual e consolidado;
- A identificação de valores herdados;
- A diferenciação entre zero, ausência e não aplicável;
- A meta válida no período;
- A última atualização;
- Os componentes Disponibilidade, Performance e Qualidade.

A Linha 360° não deverá criar um cálculo alternativo de OEE sem aprovação funcional.

---

### 22.11 Regra para pessoas e competências

A implementação deverá separar:

- Pessoa disponível;
- Pessoa alocada;
- Pessoa habilitada;
- Pessoa especialista;
- Pessoa instrutora;
- Pessoa em treinamento.

Uma pessoa:

- Não deverá ser considerada habilitada apenas por estar alocada;
- Não deverá ser considerada disponível apenas por possuir competência;
- Não deverá ser considerada cobertura válida com competência vencida;
- Não deverá receber nível automaticamente por tempo de alocação;
- Não deverá ter sua competência alterada sem avaliação autorizada.

As informações pessoais exibidas deverão ser limitadas ao necessário para a gestão operacional.

---

### 22.12 Regra para permissões

Toda ação deverá possuir validação no servidor.

A ocultação de um botão na interface não deverá ser considerada controle de segurança suficiente.

O sistema deverá validar:

- Usuário;
- Perfil;
- Permissão específica;
- Linha;
- Área;
- Tipo de registro;
- Ação;
- Vigência do acesso;
- Restrições.

Tentativas não autorizadas deverão:

- Ser bloqueadas;
- Apresentar mensagem objetiva;
- Ser registradas quando aplicável;
- Não expor dados restritos;
- Não revelar detalhes técnicos.

---

### 22.13 Regra para rastreabilidade

As operações relevantes deverão registrar:

- Usuário;
- Data e hora;
- Entidade;
- Ação;
- Valor anterior;
- Novo valor;
- Linha;
- Área;
- Equipamento;
- Origem;
- Justificativa;
- Resultado;
- Versão;
- Identificador da transação.

A rastreabilidade deverá ser mantida principalmente para:

- Alteração de áreas;
- Movimentação de equipamentos;
- Vínculos espaciais;
- Alocação de pessoas;
- Alteração de competências;
- Publicação;
- Restauração;
- Exceções;
- Exportações;
- Alterações administrativas.

---

### 22.14 Regra para versões

O mapa publicado deverá permanecer imutável.

Toda alteração estrutural deverá ocorrer em um rascunho.

O ciclo padrão será:

1. Criar rascunho;

2. Realizar alterações;

3. Salvar;

4. Validar;

5. Enviar para revisão;

6. Aprovar ou rejeitar;

7. Publicar;

8. Preservar a versão anterior.

A restauração deverá criar um novo rascunho e nunca apagar o histórico existente.

---

### 22.15 Regra para qualidade dos dados

Antes de utilizar um dado em indicadores, verificar:

- Identificador;
- Origem;
- Atualização;
- Vigência;
- Unidade;
- Período;
- Status;
- Consistência;
- Aplicabilidade.

O sistema deverá diferenciar:

- Zero;
- Ausente;
- Não aplicável;
- Desatualizado;
- Com erro;
- Não configurado;
- Em processamento.

Nenhum desses estados deverá ser convertido silenciosamente em outro.

---

### 22.16 Regra para desempenho

As funcionalidades deverão evitar:

- Recarregar toda a página;
- Recalcular dados não afetados;
- Renderizar detalhes fora da área visível;
- Exibir todos os registros simultaneamente;
- Carregar anexos sem solicitação;
- Executar consultas sem filtro temporal quando houver grande volume;
- Bloquear o mapa durante atualização de uma camada isolada.

Utilizar:

- Carregamento progressivo;
- Agrupamento;
- Simplificação conforme o zoom;
- Atualização parcial;
- Cache controlado;
- Processamento em segundo plano;
- Paginação;
- Consulta sob demanda.

---

### 22.17 Regra para experiência do usuário

A interface deverá manter:

- Mapa como elemento principal;
- Painéis recolhíveis;
- Legenda acessível;
- Contexto preservado;
- Mensagens curtas;
- Ações principais visíveis;
- Detalhes sob demanda;
- Padrão visual da plataforma;
- Alternativa ao uso de cores;
- Alternativa ao arrastar e soltar.

Evitar:

- Textos extensos permanentemente visíveis;
- Excesso de cards;
- Muitos ícones ao mesmo tempo;
- Modais desnecessários;
- Navegação para outra página em ações simples;
- Campos redundantes;
- Cores sem significado documentado;
- Informações técnicas para o usuário operacional.

---

### 22.18 Regra para testes

Cada entrega deverá possuir testes diretamente relacionados ao requisito.

Os testes deverão cobrir:

- Fluxo principal;
- Campos obrigatórios;
- Permissões;
- Erros;
- Cancelamento;
- Dados ausentes;
- Dados desatualizados;
- Falha de integração;
- Persistência após recarregar;
- Auditoria;
- Desktop;
- Tablet, quando aplicável;
- Volume representativo;
- Regressão das funções afetadas.

Não deverá ser necessário executar testes sem qualquer relação com a alteração, salvo quando houver risco real de regressão ampla.

---

### 22.19 Regra para documentação das alterações

Toda implementação deverá atualizar, quando aplicável:

- Especificação funcional;
- Critérios de aceite;
- Modelo de dados;
- Fluxos;
- Permissões;
- Integrações;
- Glossário;
- Registro de decisão;
- Registro de risco;
- Documentação técnica;
- Manual do usuário;
- Histórico de versão.

A documentação deverá refletir o comportamento realmente entregue.

---

### 22.20 Regra para divergências

Quando existir divergência entre:

- Especificação;
- Código atual;
- Protótipo;
- Regra do módulo de origem;
- Fonte oficial;
- Solicitação recente;
- Critério de aceite;

Não implementar por suposição.

O responsável deverá:

1. Registrar a divergência;

2. Identificar as opções;

3. Avaliar o impacto;

4. Consultar o proprietário funcional;

5. Registrar a decisão;

6. Atualizar a especificação;

7. Somente então concluir a implementação.

Correções simples e evidentes de interface poderão seguir o padrão existente, desde que não alterem a regra de negócio.

---

### 22.21 Regra para uso de agentes de desenvolvimento

Quando esta especificação for utilizada por um agente de desenvolvimento, fornecer uma solicitação objetiva.

Modelo recomendado:

    Consulte o arquivo:
    docs/linha-360-especificacao.md

    Implemente somente:
    [descrever uma funcionalidade]

    Seções de referência:
    [informar as seções específicas]

    Arquivos ou componentes:
    [informar quando conhecidos]

    Critérios de aceite:
    [listar os critérios diretamente relacionados]

    Restrições:
    - Não alterar outras páginas;
    - Não refatorar componentes não relacionados;
    - Não criar dados simulados na versão final;
    - Não duplicar cadastros;
    - Não alterar a regra oficial do módulo de origem;
    - Executar somente os testes necessários e os testes de regressão diretamente afetados;
    - Informar os arquivos alterados;
    - Informar os testes executados;
    - Informar qualquer bloqueio ou decisão pendente.

    Resultado esperado:
    [descrever de forma objetiva]

O agente não deverá reescrever toda a especificação na resposta.

---

### 22.22 Formato esperado da resposta do agente

O agente deverá responder de forma objetiva contendo:

- Alteração realizada;
- Arquivos alterados;
- Regra aplicada;
- Testes executados;
- Resultado dos testes;
- Limitações;
- Pendências;
- Decisões necessárias.

Formato recomendado:

    Implementação concluída

    Alteração:
    - Desenho de áreas por pontos;
    - Fechamento pelo primeiro ponto;
    - Validação mínima de três pontos.

    Arquivos alterados:
    - [arquivo 1]
    - [arquivo 2]

    Testes:
    - [teste 1]: aprovado
    - [teste 2]: aprovado
    - [teste 3]: aprovado

    Não alterado:
    - Equipamentos;
    - OEE;
    - Mapa de calor;
    - Outras páginas.

    Pendências:
    - Nenhuma.

Respostas extensas, repetição da especificação e explicações genéricas deverão ser evitadas.

---

### 22.23 Conduta quando houver bloqueio

Quando o agente não conseguir concluir a implementação, deverá informar:

- Etapa bloqueada;
- Motivo;
- Evidência encontrada;
- Arquivo ou integração afetada;
- Impacto;
- Decisão necessária;
- Alternativa segura;
- O que foi concluído;
- O que não foi alterado.

O agente não deverá:

- Inventar uma integração;
- Simular dados oficiais sem identificação;
- Criar campos arbitrários;
- Escolher uma regra de negócio crítica sem aprovação;
- Ocultar falhas;
- Informar conclusão sem validação;
- Desabilitar testes para aprovar a entrega.

---

### 22.24 Definição de pronto

Uma funcionalidade será considerada pronta quando:

1. O requisito estiver implementado;

2. Os critérios de aceite estiverem atendidos;

3. As permissões estiverem funcionando;

4. Os dados estiverem persistidos corretamente;

5. A auditoria estiver disponível quando necessária;

6. Os testes diretamente relacionados estiverem aprovados;

7. A regressão afetada estiver validada;

8. O comportamento em falhas estiver tratado;

9. A experiência estiver validada no dispositivo aplicável;

10. A documentação estiver atualizada;

11. Não existirem erros impeditivos;

12. As limitações estiverem registradas;

13. O responsável funcional tiver validado;

14. A entrega estiver disponível no ambiente definido;

15. O histórico da alteração estiver registrado.

---

### 22.25 Escopo final da Linha 360°

A Linha 360° deverá consolidar, em uma única experiência:

- Representação espacial da linha;
- Desenho das áreas por pontos;
- Posicionamento de equipamentos;
- Identificação automática dos equipamentos dentro das áreas;
- Criação e vinculação de registros;
- Arrastar e soltar;
- Formulários alternativos;
- OEE por equipamento;
- Mapa de calor;
- Quantidade, impacto e criticidade;
- Pessoas e alocação;
- Conhecimento por equipamento;
- Cobertura de competências;
- Pesquisa;
- Filtros;
- Modos e camadas;
- Indicadores;
- Rankings;
- Relatórios;
- Histórico;
- Versões;
- Permissões;
- Auditoria;
- Integrações;
- Gestão de riscos e decisões.

A solução deverá permitir que a gestão identifique:

- Onde está o problema;
- Qual é o impacto;
- Qual equipamento está envolvido;
- Quais registros estão relacionados;
- Quem está atuando;
- Quem possui conhecimento;
- Qual ação está aberta;
- Qual é o responsável;
- Qual é o prazo;
- Qual resultado foi obtido.

---

### 22.26 Resultado esperado

Ao final da implementação, a Linha 360° não deverá ser apenas uma imagem da planta.

Ela deverá funcionar como uma central de gestão visual e operacional capaz de conectar:

- Localização;
- Equipamentos;
- Desempenho;
- Perdas;
- Problemas;
- Manutenção;
- Checklists;
- Qualidade;
- Segurança;
- Pessoas;
- Conhecimento;
- Ações;
- Decisões.

A experiência deverá permitir sair de uma visão geral da linha e chegar ao registro específico que formou um indicador, sem perder o contexto espacial.

A Linha 360° deverá apoiar tanto a operação diária quanto a análise gerencial, preservando a mesma fonte de dados, as mesmas regras e a mesma rastreabilidade.
