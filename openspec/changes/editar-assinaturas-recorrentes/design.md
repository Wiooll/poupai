## Context

A tela `Subscriptions.tsx` lista as regras de recorrência e oferece Pausar/Retomar e Cancelar. `updateRecurringTransaction` (em `FinanceContext.tsx`) já altera a regra e reinicia o cursor `generatedUntil` quando `startDate` ou `frequency` mudam. O sync só gera ocorrências com data maior que o cursor, então alterar valor, descrição, categoria ou pagamento afeta apenas as próximas cobranças.

O padrão de modal já existe em `TransactionsTable.tsx` ("Tornar recorrente"). A validação de conta e cartão está em `getValidationError` do mesmo arquivo, hoje não exportada. A tela antiga `RecurringTransactions.tsx` segue desconectada do menu desde a change `remover-abas-conta-recorrencias`.

## Goals / Non-Goals

**Goals:**
- Editar descrição, valor, categoria, forma de pagamento, conta ou cartão e data de fim de uma assinatura ativa ou pausada.
- Alteração vale a partir da próxima cobrança, sem reescrever o histórico.
- Validação pura e testada.

**Non-Goals:**
- Editar data de início e frequência.
- Editar assinaturas canceladas.
- Alterar lançamentos já gerados.
- Reativar a tela `RecurringTransactions.tsx`.
- Mudar o tipo (despesa/receita) da regra.

## Decisions

**1. Modal dentro de `Subscriptions.tsx`.**
Um modal pequeno, no mesmo estilo do "Tornar recorrente". Início, frequência e tipo aparecem como texto somente leitura.
- Alternativa: reaproveitar a edição inline de `RecurringTransactions.tsx`. Rejeitada por duplicar a lógica de formulário, não tratar conta e cartão e reviver uma tela removida de propósito.

**2. Calendário bloqueado.**
`startDate` e `frequency` não são editáveis. Isso evita o reinício do cursor, que poderia pular uma cobrança. Para mudar o calendário, o usuário cancela e cria outra regra. O tipo também fica bloqueado, pois a categoria e os totais dependem dele.

**3. Validação em função pura.**
Criar `validateRecurringEdit(form, { hasContas, hasCartoes })` em `src/utils/recurrence.ts`, retornando a mensagem de erro em pt-br ou string vazia. Regras: descrição com pelo menos 2 caracteres, categoria preenchida, valor numérico maior que zero, forma de pagamento preenchida, cartão obrigatório quando a forma for "Cartão de crédito" e existirem cartões, conta obrigatória nos demais casos quando existirem contas, e data de fim válida e não anterior ao início. As mensagens repetem as do formulário de transação, sem mover o `getValidationError` existente (mudança fora de escopo).

**4. Conta ou cartão conforme a forma de pagamento.**
Ao salvar, grava `cartaoId` apenas se a forma for "Cartão de crédito" e `contaId` nos demais casos, e limpa o outro campo. Como `stripUndefined` remove campos, o contexto precisa receber `undefined` explícito para o campo limpo. `updateRecurringTransaction` já remove `endDate` assim. Verificar se `contaId` e `cartaoId` precisam do mesmo tratamento e ajustar o contexto de forma mínima.

**5. Categoria compatível com o tipo.**
O seletor lista categorias com `tipo` igual ao da regra ou `ambos`.

**6. Aviso de escopo.**
Texto fixo no modal: "A alteração vale a partir da próxima cobrança. Lançamentos já gerados não mudam."

**7. Sem botão em regra cancelada.**
Coerente com "não pode ser retomada".

## Risks / Trade-offs

- [Usuário espera que o histórico mude] → Aviso no modal e na documentação.
- [Trocar de cartão para conta deixa `cartaoId` antigo na regra] → Limpar o campo oposto ao salvar, com teste.
- [Alterar data de fim para antes da última cobrança gerada] → Permitido, pois só impede novas ocorrências. O histórico é mantido.
- [Categoria da regra foi excluída] → O seletor mostra a categoria atual como opção para não perder o valor ao abrir o modal.
