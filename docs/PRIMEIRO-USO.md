# Primeiro uso da plataforma (pasta nova, sem dados)

Estado: vigente · atualizado 2026-11-28

Vale para instalar a plataforma pela primeira vez: pasta nova, nenhum cadastro, nenhuma pessoa cadastrada. Tudo é cadastrado na **Administração**; as outras páginas só leem. Fórmulas e cálculos não mudam.

## 1. Preparar
1. Crie uma pasta na rede (ex.: `Vacutainer`) e copie o `Plataforma.html` para ela. A pasta externa `IMAGENS/Marca` (fonte e logos) é opcional ([MARCA](MARCA.md)).
2. Abra o `Plataforma.html` no Chrome ou no Edge.

**O que a pasta nova precisa ter:** só o `Plataforma.html`, e nem ele é obrigatório lá dentro (a pasta conectada é a dos dados; o HTML pode ser aberto de outro lugar). Não crie subpastas nem arquivos à mão: a plataforma cria `00. Bases`, `00. Backups` e o cadastro conforme o uso. A pasta precisa:
- ser uma pasta comum, com permissão de **gravação** para quem usa. O Chrome e o Edge recusam a raiz do disco (`C:\`), pastas do sistema e as próprias pastas Downloads, Área de trabalho e Documentos (uma subpasta delas, como `Documentos\Vacutainer`, funciona);
- ao conectar, receber a permissão: quando o navegador perguntar, escolha **Editar arquivos** (ou Permitir). Se recusar, a tela de entrada mostra o motivo no cartão (1.8.94) e basta clicar de novo.

**Não precisa limpar cookies.** O navegador guarda só a pasta lembrada (o botão vira "Reconectar <pasta>") e a fila de gravações pendentes; limpar os dados do site apaga essa fila. Se o botão mostrar "Reconectar <pasta>" e essa não for a pasta certa, ele reconecta a antiga; na tela seguinte use **Escolher outra pasta**.

**Guia na tela de entrada (1.8.96):** o botão **Primeiro acesso** abre um passo a passo que confere sozinho cada etapa e mostra OK: navegador, pasta da linha, permissão de gravação, cadastro de usuários e entrada. A etapa da vez tem o botão que resolve (Escolher a pasta, Permitir gravação, Criar o cadastro inicial); se algo falhar, o motivo aparece no próprio guia. As etapas abaixo são as mesmas, feitas à mão.

## 2. Criar o cadastro inicial
1. Clique em **Conectar pasta da linha** e escolha a pasta.
2. A tela mostra "Cadastro não encontrado". Clique em **Criar o cadastro inicial (primeiro administrador)**.
3. Informe o ID (matrícula), o nome completo e uma senha de 6 números (não todos iguais, nem em sequência). A plataforma cria `00. Bases/vacutainer-cadastros.json` (rev 1) vazio, com os perfis padrão e você como administrador. Só o hash da senha é gravado.
   Se o arquivo `vacutainer-cadastros.json` existir com **0 bytes** (gravação interrompida), ele conta como ausente e a criação inicial funciona do mesmo jeito (E02, decisão do responsável em 26/11/2026). Arquivo com conteúdo inválido continua erro: restaure um backup de `00. Backups/Cadastros`.
4. A tela volta para a entrada: entre com o ID e a senha.

Esta é a única gravação permitida sem login, e só enquanto a pasta não tem cadastro. Depois disso, toda gravação exige entrar com ID e senha ([CLAUDE](../CLAUDE.md), contrato 4).

## 3. Cadastrar (Administração), nesta ordem
Cada tabela tem **⇩ Modelo** (planilha com o nome técnico na 1ª linha e a aba Campos) e **⇧ Importar planilha** (prévia: novo, alterado, igual, erro; só o marcado é gravado). Se não tiver a planilha, use **+ Novo**.

| # | Onde | O que | Observação |
|---|---|---|---|
| 1 | Planta e linha › Linhas | linha, unidade, setor | |
| 2 | Produto › Famílias | famílias e cores | |
| 3 | Equipamentos › Equipamentos | máquinas e a posição na linha | uma por linha com papel `oee` (ou o ponto da linha é criado sozinho) |
| 4 | Produto › Catálogos | catálogo, PPH, tubos por caixa, caixas por lote | cria UMA vigência; mudança de PPH depois é vigência nova pela ficha |
| 5 | Produto › Materiais e BOM | materiais; BOM pela importação CS12 | |
| 6 | Equipamentos › Componentes e Modos de falha | | opcional no início |
| 7 | Turnos e metas › Turnos | horário, dias, vigência | passando da meia-noite, use 24 h+ (ex.: 30:00) |
| 8 | Turnos e metas › Metas de OEE | meta por catálogo/família, com vigência | sem meta, a capacidade não fecha |
| 9 | Paradas e perdas › Códigos de parada | código, categoria, pilar, descrição, vigência | lote por planilha em ⇩ Exportar para editar |
| 10 | Equipamentos › Tags da linha do tempo | tag → estado macro, com vigência | opcional; sem tag vale o mapeamento inicial |
| 11 | Planta e linha › Calendário | feriados e dias extras | |
| 12 | Sistema › Parâmetros | Parâmetros gerais (fuso, unidade, setor, planta do SAP), Produção (unidade, arredondamento, cobertura, abono padrão, Problemas de QN…), Gel | campo vazio = padrão do cálculo |
| 13 | Pessoas e acesso | usuários e perfis | quem se cadastra sozinho entra como Consulta; o administrador muda o perfil |
| 14 | Configuração › Logo | logo único (grava `Logo.png` na pasta) | |

## 4. Abrir as páginas
Na primeira abertura, cada página pergunta **Criar base nesta pasta?**: responda **Criar base**. A base guarda só o que se lança (não os cadastros). Se aparecer o aviso de cadastro ausente ou ilegível na Produção, o cadastro não foi lido: confira a pasta.

## 4b. Importações do dia a dia (Central de importações)
As tabelas de **cadastro** entram pela Administração (item 3). O que **chega todo dia ou todo mês** tem a sua importação na própria página, reunidas em *Importações* (com a conferência de prazo por período):

| Fonte | Página | Frequência | Para que serve |
|---|---|---|---|
| MES (eventos) e Forms de paradas | Paradas | diária | paradas e tags da linha |
| Estoque de LPs (SAP) | Gestão de Gel | diária | estoque e fila de gel |
| MB51 e COOIS | Waste (ordens) | semanal | ordens produzidas e consumo |
| KKBC_ORD | Waste | mensal (fechamento) | custos por ordem |
| Plano do mês (PCP, aba CALC) | Produção | início do mês | plano e ritmo do plano |
| Meta OEE FY27 e CS12 (BOM, materiais) | Administração | quando mudam | metas e BOM |
| Ações de um programa (Excel/CSV) | Iniciativas / Ações | quando houver lista | ações de KAS, OSM, 5S |

As cargas históricas (aba RELATÓRIO e aba PARADAS da planilha antiga) são opcionais e **não** fazem parte do primeiro uso: a plataforma começa de base limpa e o histórico se forma dia a dia.

## 5. Conferir antes de usar
- Produção abre sem aviso de cadastro; linha, catálogo e turno aparecem nos filtros.
- Lançar um turno de teste e ver o OEE; o SQDCP segue A4 paisagem.
- Administração › Auditoria mostra quem gravou o quê.
- Backup diário em `00. Backups/<módulo>`.

## Limites conhecidos
- Uso com duas estações na mesma pasta de rede (SMB) ainda precisa de teste real ([PENDENCIAS](../PENDENCIAS.md): H01/H02).
- Cadastro inicial pelo navegador exige permissão de escrita na pasta (o navegador pergunta ao conectar).
- A base de um módulo criada antes da base limpa abre só para consulta; use uma pasta nova.

Teste que prova este roteiro: `testes/plataforma/primeiro-uso.cjs`.
