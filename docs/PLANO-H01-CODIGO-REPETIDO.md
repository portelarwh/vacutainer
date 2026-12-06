# H01 · Plano para unificar o código repetido (auditoria 26/11/2026)

Estado: histórico (encerrado) · atualizado 2026-12-05

**Situação medida:** 132 nomes de topo aparecem em mais de um bloco (336 KB redundantes): `esc` ×8, `Store` ×7, `TV` ×4, `Busca`, `VacEntrar`, `renderSysNav`, `DEFAULT_SYSTEMS`, `PAGE`. Cada motor é uma página com `<script>` próprio e carrega o kit (`comum/interface`, `comum/bases`) por cópia, o que o cabeçalho "igual em todas as páginas" já avisa.

**Decisão do responsável (26/11/2026):** unificar. Regra: nenhuma fórmula, base ou contrato muda; cada etapa é só mover código idêntico para o kit.

## Etapas (da menos para a mais arriscada)
1. **Funções puras idênticas** (`esc`, `escAttr`, formatadores): provar identidade byte a byte entre as cópias (`scripts/auditoria/estrutura.mjs`), manter uma no kit e apagar as outras. Teste: `base-limpa`, `prod-numeros` e a varredura de HTML escapado.
2. **Constantes de cadastro** (`DEFAULT_SYSTEMS`, `PAGE`): ler do cadastro/kit em vez de repetir.
3. **Componentes de tela** (`TV`, `Busca`, `VacEntrar`, `renderSysNav`): extrair para `comum/interface` com o mesmo contrato `vacPagina`; uma página por vez, com `padrao-visual` para conferir.
4. **`Store`** (7 cópias): só depois de um teste de contrato que compare as sete; é a etapa de maior risco (gravação, filas, backup: contratos 3 e 9).

## Pré-requisito técnico
Um mecanismo de injeção do kit em cada página no carregamento (hoje cada cópia é literal). Desenhar primeiro e provar com uma página (Gel) antes das demais.

## Resultado (plataformas 1.8.88 a 1.8.98, encerrado em 27/11/2026)
Foram para `comum/bases` e `comum/interface`, com os mesmos nomes e identidade provada no teste `h01-esc`:
- `esc` (`vacEsc`); sistema e pessoa (`VAC_NOMES_V2`, `vacEhOutros`, `vacNomeSis`, `vacUsuario`, `vacPerfil`, `vacNomeUsuario`);
- `vacSemaforo`: oito motores tinham a mesma versão e a Produção ignorava `parametros.semaforoAmarelo === false`; a variante foi tratada;
- preferências e aviso (`vacLS`, `vacToast`), links entre módulos (`vacSysHref`) e permissão (`vacPode`, com o gancho `vacPodeBloqueio(mod, fn)` só na Produção para base de versão anterior);
- cabeçalho comum: `DEFAULT_SYSTEMS`, `renderSysNav`, `vacUserRender`, `VacEntrar` e a busca (`vacBusca`; Administração e Produção mantêm a própria).

Lição: ao trocar uma função do motor por apelido, mantenha `function nome(){return vacNome()}` (global em `window`), não `const`, porque há testes e código que interceptam `window.<nome>`.

- **Encerrado (decisão do responsável, 27/11/2026).** O H01 para aqui. O `Store` fica como está: das sete cópias, só Equipamentos, Iniciativas e Linha 360° seguem o mesmo modelo (diferem em nomes de chave e leituras próprias, como Paradas e Iniciativas lidas pelos Equipamentos); a unificação tiraria ~24 KB sem mudança visível, mas mexe na gravação, filas e backup (contratos 3 e 9), risco alto para ganho pequeno. As peças pequenas restantes (`renderSysNav_v1`, `wireCabecalho`, `applyTheme`, `cycleTheme`, `Logo`, `systems`, `IDB`) têm variantes por módulo (tema, logo, nome do Waste) e ficam como estão. `TV` e `Report` (Waste e Administração) também. Reabrir só com pedido do responsável; nesse caso, o `Store` começa por um teste de contrato que rode a mesma bateria (ler, gravar com releitura, conflito, fila, backup, restauração) nos módulos envolvidos.
