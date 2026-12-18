# Checklist e formulários · Fase 1: editor de modelos (ADM) e sincronização

Estado: desenho para aprovação · 18/12/2026 · pedido do responsável (conversa de 18/12/2026)

## Intenção

O responsável quer um 4º módulo no Linha (celular), **Checklist e formulários**, para substituir o checklist em papel: executar no celular, com fotos antes/depois e marcações, e fechar com assinatura. Para chegar lá, antes é preciso que o **conteúdo** (sementes e perguntas) possa ser criado e editado fora da plataforma e chegar a todos os celulares sem retrabalho.

**Esta fase entrega só o editor e a sincronização.** O ADM cria e edita os modelos no celular; a mudança vira uma proposta, a plataforma aprova, e a versão oficial chega aos demais celulares pelo Drive. A execução (plano do dia, itens OK/NOK/N/A, foto antes/depois, assinatura) é a fase 2.

Prévia visual de todo o módulo (telas 1, 6 e 7 são desta fase; 2 a 5 são da fase 2): https://claude.ai/artifact/A25DDEfpFArsZSbmAmQGnX

## Decisões do responsável

| Decisão | Valor |
|---|---|
| Escopo da fase 1 | editor de modelos e sincronização; sem execução |
| Quem edita | só o ADM (celular ADM, ID na lista `meta.adms`) |
| Como a edição passa a valer | **proposta e aprovação na plataforma** (abordagem A) |
| Assinatura (fase 2) | só o carimbo: ID do cadastro + data/hora + código do conteúdo; sem PIN nem desenho |
| Alcance do conteúdo | "tudo o que tem na plataforma", o que inclui liberar os limites atuais (ver Limites a liberar) |

## Objetivos

1. O ADM cria e edita, no celular, perguntas do CIL (3 níveis), parâmetros de Center Line, categorias e **modelos de formulário**, com todos os campos que a plataforma já tem.
2. As mudanças viajam só como **diferença sobre a versão oficial**, pequena o bastante para QR e para arquivo.
3. A plataforma continua dona do catálogo: nada vale para os outros celulares antes de você aprovar.
4. Os demais celulares recebem a versão oficial sozinhos (Drive) e a consultam sem sinal.
5. Dois ADMs, ou ADM e plataforma, editando o mesmo item nunca se sobrescrevem em silêncio.

## Fora do escopo (fase 1)

- Executar checklist no celular, fotos, marcações, assinatura, plano do dia no celular.
- Registros que não são modelo: validades, autoclave, execuções, histórico de execução.
- Usar o modelo de formulário para emitir um formulário A4 na plataforma (a adoção fica para depois, como `cilVencemHoje`).
- Qualquer mudança em fórmula, OEE, turno, parada, OSM/MES/AM/TPM, exports já existentes (só bloco aditivo).
- Mudar o receptor do Drive (continua v5).

## O que seria um fracasso mesmo funcionando

- Edição do ADM valer nos celulares sem passar pela aprovação.
- Edição da plataforma ou do ADM sumir por causa de outra mais nova, sem aviso.
- Pergunta antiga apagada, ou execução já feita mudar de conteúdo (nada se apaga: desativa).
- Mais passos para o ADM do que o necessário (rascunho e envio têm de caber em poucos toques).

## Restrições (contratos do projeto que valem aqui)

- **Linha 360° é dona** de `cil` e `formularios` em `linha360-base.json`. Bloco aditivo; `schemaVersion` não muda; o bloco só nasce na primeira operação. Mexer em estrutura exige autorização explícita: este desenho, uma vez aprovado, é essa autorização para o que está em "Limites a liberar" e em "Dados".
- **A plataforma não grava no Drive.** Só o celular ADM grava (token de gravação). Plataforma → celulares passa sempre pelo ADM, por QR ou arquivo.
- **Receptor v5 não muda.** O token de leitura só lê `Gestao` (e `Gestao/equipe`, PDFs); por isso a versão oficial fica em `Gestao/modelos.json`, como `Gestao/mapa.json`. A proposta do ADM vai para `Checklist/` (o token de gravação grava em qualquer subpasta; ninguém precisa ler com o token de leitura).
- **Pessoa = ID do cadastro** (`porId`), nome só informativo.
- Gravação na plataforma: releitura, backup, fila e confirmação (contrato 3); conflito vira conflito, não sobrescrita.
- O código do Linha mora só no `Plataforma.html` em blocos `data-vac-source`. O novo módulo é o bloco `celular/checklist`; o lançador `celular/linha` ganha o 4º botão. Nada de HTML solto.
- Repositório e página do Linha são públicos: nenhum cadastro real, token ou planta no código. Semente de exemplo continua `docs/checklist-3-niveis/itens.json`.
- Visual do Linha (paleta BD, cartões, faixa de cor à esquerda). Cor do módulo teal `#0B7285` (proposta; muda por uma constante).

## Abordagens consideradas

- **A. Proposta e aprovação na plataforma (escolhida).** ADM edita → rascunho local → proposta no Drive/arquivo → você baixa e aprova na plataforma → plataforma gera a versão oficial → ADM lê (QR/arquivo) e publica → demais baixam. Custo: um passo a mais (sua aprovação). Ganho: uma só fonte da verdade, conflito visível, contrato de gravação respeitado.
- **B. Vale ao publicar.** O ADM publica direto e a plataforma absorve depois. Mais rápido, mas duas fontes e risco de perda silenciosa. Descartada pelo responsável.
- **C. Só a plataforma edita, o celular só lê.** Contraria o pedido de criar e editar no app. Descartada.

## Desenho

### 1. Dados

**Versão oficial** (`linha-modelos`, v1) é o catálogo **completo e já resolvido** (semente v1.4 + edições aprovadas). O celular não carrega a semente, então o pacote é autossuficiente e não depende da versão da semente. Só a **proposta** viaja como diferença.

```
{ a:'linha-modelos', v:1, id, rev:<inteiro oficial>, geradoEm, semente:'1.4', aprovadas:[<ids de proposta>],
  cil:{ categorias:[{id,nome,ordem,ativo,criado?}], itens:[…todos…], centerline:[…] },
  form:{ modelos:[{id,nome,tipo,freq,prazoDias,equipCod?,pontoId?,tarefas:[{id,texto,foto?}],ativo,rev}] } }
```

- Tamanho: o catálogo atual (91 atividades) cabe em um arquivo pequeno; por QR são várias partes (como o cadastro). Drive e arquivo são o caminho principal; QR é plano B. O teste `modelos-pacote` mede o número de partes.
- **Modelo de formulário** leva tipo, frequência, prazo em dias, equipamento/ponto opcionais e tarefas (texto e se exige foto). **Não leva pessoa** (responsável e quem confirma são definidos na emissão, porque pessoas mudam).
- Cada item/parâmetro/modelo carrega `atualizadoEm` e `atualizadoPorId` (os nomes que o `cil` já usa na base).
- `aprovadas` lista os `id` das propostas já aprovadas; é por ela que o celular limpa o rascunho cuja proposta foi aprovada.
- `rev` sobe de 1 em 1 a cada aprovação. Começa em 0 (só semente).
- Pergunta do CIL mantém todos os campos atuais (`cat`, `o`, `como`, `crit`, `resp`, `min`, `nivel`, `gmp`, `vezes`, `periodo`, `equip`/`equipCod`, `req`, `criticidade`, `efetividade`, `pessoas`, `diaSemana`, `evento`, `essencial`, `ativo`).
- Código e categoria de uma pergunta existente **não mudam**. Perguntas novas ganham código `<CAT>-1xx`, dado **na plataforma ao aprovar** (como `novo` já faz hoje), para que dois ADMs não gerem o mesmo código.

**Proposta** (`linha-modelos-proposta`, v1): `{a, v, id, base:<rev>, baseEm:<geradoEm da oficial usada>, geradoEm, porId, mudancas:[{alvo:'cil.item'|'cil.cl'|'cil.cat'|'form.modelo', ref, tipo:'novo'|'item'|'desativar'|'ativar', chave?, campos:{campo:[de,para]}, em}]}`. Item novo leva `chave` única (o código vem na aprovação). Nada leva texto de pessoa além do ID.

**Plataforma** (bloco aditivo): `cil.rev`, `cil.categorias` (só criadas), `cil.propostas` (ids já aprovados), `modelosForm` (lista nova no nível da base; `formularios` já é a lista dos formulários emitidos e não muda), `cil.historico` (já existe; ganha entradas `tipo:'modelo'`). Edição de pergunta e Center Line reutiliza as operações `{k:'cil', t:'item'|'novo'|'cl'}` já idempotentes; só entram operações novas para categoria (`t:'cat'`) e modelo de formulário (`{k:'form', t:'modelo'}`).

### 2. Fluxo

1. **Plataforma → ADM:** Linha 360° › Configuração › **Enviar modelos ao celular** (QR em partes `MT1` ou `modelos-linha.json`), no molde de "Enviar mapa ao celular".
2. **ADM:** Dados e envio › Atualizar cadastro ou dia lê o pacote, guarda `linha.modelos` e publica `Gestao/modelos.json`. Os demais celulares baixam ao abrir e a cada 1 h (mesmo mecanismo da Gestão), guardam e mostram em modo consulta.
3. **ADM edita:** no módulo, **Modelos (ADM)**. Cada alteração entra no rascunho local (`linha.modelos.rascunho`, lista de `mudancas` sobre `rev`). O rascunho sobrevive sem sinal.
4. **ADM envia proposta:** grava `Checklist/proposta-r<base>-<n>.json` no Drive e oferece QR e arquivo como plano B.
5. **Plataforma:** Importações 07 recebe a proposta (arquivo baixado do Drive, ou QR). Mostra a lista de mudanças (nova, alterada, desativada), item a item, com "aprovar tudo". Aprovar grava pelas operações normais, sobe `rev`, grava histórico e dispara o botão do passo 1 já com a versão nova.
6. O ADM lê a versão oficial e publica de novo `Gestao/modelos.json`. Rascunho cuja proposta foi aprovada se limpa sozinho.

### 3. Versão e conflito

- Proposta com `base` igual ao `rev` atual: aplica.
- `base` menor que o `rev` atual: a plataforma compara por item. Item que ninguém mais tocou desde a `base` entra; item tocado depois (`atualizadoEm` maior que `baseEm`) vira **conflito**, mostrado lado a lado (versão aprovada × proposta); o responsável escolhe por item. Nada é sobrescrito sem escolha.
- Proposta repetida (mesmo `id`) é ignorada. Aplicar duas vezes não duplica (chave de item novo).
- Pacote oficial mais antigo que o do aparelho é recusado, como nos demais pacotes.

### 4. Limites a liberar (precisam da autorização deste desenho)

- Hoje a pergunta da semente só aceita edição de tempo, critério, nível e ativo → passa a aceitar todos os campos, **exceto código e categoria**.
- Hoje não se criam categorias nem parâmetros de Center Line → passam a poder ser criados e desativados (nunca apagados).
- Formulários passam a ter **modelo** (conceito novo), guardado, versionado e sincronizado, ainda sem emissão.

### 5. Celular (bloco `celular/checklist`)

- **Qualquer celular:** lista de modelos por categoria, Center Line, modelos de formulário; versão (`rev`), data e origem; só leitura.
- **Só ADM** (mesma regra do Gestão: ID em `meta.adms` + token de gravação): Editor de pergunta, Editor de modelo de formulário, Categorias, Center Line, Rascunho (lista de mudanças, desfazer uma a uma), Enviar proposta, Publicar versão oficial.
- Telas e textos como na prévia (telas 1, 6 e 7). Alvos de toque ≥ 48 px. Sem sinal: tudo funciona; só o envio e a publicação esperam.

### 6. Plataforma

- Linha 360° › Configuração: **Enviar modelos ao celular**.
- Importações 07: nova caixa de proposta (validação, lista de mudanças, conflitos, aprovar).
- Linha 360° › aba de modelos (CIL e Formulários): mostra `rev`, quem aprovou e quando, histórico das mudanças (`cil.historico`).
- Permissão: aprovar e enviar usam `VAC_PODE_MAPA.linha` (configurar). Funções que gravam recusam sem ela.
- Export aditivo `modelos {rev, atualizadoEm}`; sem pendência nova nesta fase.

### 7. Testes (nomes propostos)

`modelos-pacote` (formato, tamanho em QR, versão mais antiga recusada), `modelos-proposta` (rascunho, desfazer, `chave`, idempotência), `modelos-aprovar` (merge, conflito por item, código dado na aprovação, histórico), `modelos-celular` (ADM × não ADM, consulta sem sinal), mais os testes CIL e Formulários existentes sem mudança de resultado. `npm run atualizar:metadados`, entrada em Novidades e docs (CELULAR/LEIAME.md, FUNCIONALIDADES) na entrega.

## Regras de borda

- **Primeiro uso:** sem versão oficial no aparelho, o editor do ADM fica bloqueado com "Receba os modelos da plataforma" (nada é inventado a partir da semente).
- **Oficial nova chega com rascunho aberto:** o rascunho continua com a `base` antiga. Mudança em item que a oficial nova também alterou aparece marcada "pode conflitar" e segue na proposta; quem resolve é a plataforma.
- **Dois ADMs:** cada um tem rascunho e proposta próprios; a plataforma junta pela regra de conflito da seção 3.

## O que fica para quem construir

- Formato interno exato do rascunho e do desfazer.
- Nome exato das pastas e arquivos no Drive além dos citados.
- Layout fino das telas (a prévia é a referência).
- Número das versões da plataforma e do Linha.

## Decisões minhas (marcadas para você corrigir)

1. Proposta vai para `Checklist/` e a oficial para `Gestao/modelos.json` (para não mexer no receptor).
2. Modelo de formulário nasce na fase 1 só como dado; emitir A4 a partir dele é depois.
3. Código novo é dado na aprovação, nunca no celular.
4. Código e categoria de pergunta existente ficam fixos.
5. Cor teal e posição de 4º botão no lançador.
6. A versão oficial leva o catálogo inteiro (não só a diferença), para o celular não precisar da semente.
7. Modelo de formulário não leva pessoas; leva tipo, frequência, prazo, local opcional e tarefas.
