# Paradas de linha · manual de 1 página

Versão 0.1.0 · formato de dados 1 · exemplo da skill `criar-apps` (motivos, turnos e meta são de exemplo).

## Para o operador

1. **Parou a linha?** Toque em **Registrar parada** e escolha o motivo. Pronto: a tela fica vermelha e o cronômetro corre.
2. **Voltou a produzir?** Toque em **Retomar produção**.
3. **Tocou errado?** Toque em **Desfazer** no aviso (dura 6 segundos). Depois disso, use **Histórico › Corrigir**.
4. Motivo **Outros** pede uma descrição curta.
5. Na primeira vez o app pede sua **matrícula**. Ela fica salva no tablet e vai em cada registro. Para trocar, toque em "Matrícula…" no alto.

Sem rede? Continue normalmente. O selo no alto mostra **"n a enviar"** e os registros sobem sozinhos quando a rede voltar.

## Para o líder

- **Histórico › Corrigir**: troca o motivo. O original fica guardado.
- **Anular** (zona de risco): a parada deixa de contar nos números; continua no histórico, riscada.
- "—" no painel = **sem registro**. Não é zero.
- O turno de madrugada (22h–06h) pertence ao dia em que começou.

## Dados

- Ficam **neste tablet** (navegador). Se houver servidor, informe o endereço em **Ajustes › Envio**.
- **Backup:** Ajustes › Backup (JSON). **Restaurar:** Ajustes › Restaurar backup (não duplica).
- **Excel:** Ajustes › Exportar CSV (separador `;`, acentos corretos).
- Não limpe os dados do navegador sem exportar o backup antes.

## Se travar

| Sintoma | O que fazer |
|---|---|
| "Não gravou" em vermelho | Armazenamento cheio ou bloqueado. Exporte o backup e chame o responsável. |
| "Base de versão diferente" | O app abre só para consulta. Exporte o backup e comece uma base nova. |
| "Base ilegível" | Nada foi apagado. Toque em **Restaurar backup** na própria tela. O conteúdo ilegível continua guardado; para enviar ao responsável, use **Baixar cópia ilegível**. |
| Hora errada | O app usa a hora do aparelho (aparece no alto). Acerte o relógio do tablet. |

## Para quem mantém

- Arquivo único `index.html`, sem dependência externa. Regras de negócio no bloco `<script id="regras">`.
- Testes: `node --test regras.test.mjs` e `node e2e.cjs` (Playwright).
- Verificador: `node ../../scripts/verificar-app.mjs index.html --industrial`.
- Para produção: trocar motivos, turnos e meta pelos oficiais da planta; sincronizar a hora com o servidor; permissão real por perfil no banco (`molde/schema-industrial.sql`).
