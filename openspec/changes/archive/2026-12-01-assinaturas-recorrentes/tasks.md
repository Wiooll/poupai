## 1. Modelo e utilitário de recorrência

- [x] 1.1 Adicionar `contaId`, `cartaoId`, `generatedUntil` e `canceledAt` (opcionais) em `RecurringTransaction` em `src/types.ts`
- [x] 1.2 Criar `src/utils/recurrence.ts` com `getOccurrenceDates`, `getNextOccurrence` e `toMonthlyAmount` (datas como início + n períodos)
- [x] 1.3 Criar `src/utils/recurrence.test.ts` cobrindo: dia 31, ano bissexto, cursor, data de fim, início no futuro, próxima cobrança e total mensal por frequência

## 2. Contexto financeiro

- [x] 2.1 Refatorar o sync de recorrência em `FinanceContext.tsx` para usar o utilitário e o cursor `generatedUntil` (fallback para `startDate`)
- [x] 2.2 Copiar `contaId`/`cartaoId` da regra para os lançamentos gerados
- [x] 2.3 Gravar o novo `generatedUntil` na regra após gerar, tratando falha de chave duplicada sem quebrar o app
- [x] 2.4 Ao retomar uma regra, definir `generatedUntil` como hoje; ao alterar `startDate` ou `frequency`, reiniciar o cursor para hoje
- [x] 2.5 Adicionar `cancelRecurringTransaction(id)` (grava `canceledAt`, `active=false`) e expô-la no contexto e no tipo `FinanceContextType`
- [x] 2.6 Garantir que backup e restauração aceitem regras com e sem os campos novos (ajustar `localPersistence`/`backupConflict` apenas se necessário)

## 3. Formulário de transação

- [x] 3.1 Adicionar `recorrente`, `frequencia` e `dataFim` ao estado do formulário em `TransactionsTable.tsx`
- [x] 3.2 Renderizar o toggle "Recorrente" com frequência e data de fim, exclusivo com "Parcelado"
- [x] 3.3 Validar data de fim anterior ao início, com mensagem em pt-br
- [x] 3.4 Ao salvar com "Recorrente", chamar `addRecurringTransaction` (com conta/cartão conforme a forma de pagamento) sem criar lançamento avulso
- [x] 3.5 Exibir o ícone de recorrência nos lançamentos com `generatedByRecurrence`
- [x] 3.6 Adicionar `convertTransactionToRecurring` ao contexto (mantém o lançamento, vincula à regra, cursor na data dele)
- [x] 3.7 Adicionar ação "Tornar recorrente" na linha da tabela, com diálogo de frequência e data de fim, oculta para transferências, parcelas e lançamentos já recorrentes

## 4. Visão de assinaturas

- [x] 4.1 Criar `src/components/Subscriptions.tsx` com lista (descrição, valor, frequência, forma de pagamento, próxima cobrança, status)
- [x] 4.2 Exibir totais mensais separados de gastos e receitas recorrentes ativos
- [x] 4.3 Implementar ações Pausar/Retomar e Cancelar (com confirmação), sem opção de excluir
- [x] 4.4 Renderizar a seção em `Management.tsx`

## 5. Versão, documentação e validação

- [x] 5.1 Atualizar a versão para 4.13.0 em `package.json` e `src/constants/app.ts`
- [x] 5.2 Adicionar a novidade da versão em `src/constants/releases.ts`, com acentuação correta
- [x] 5.3 Atualizar o `README.md` descrevendo assinaturas recorrentes
- [x] 5.4 Revisar a ortografia pt-br de todos os textos novos
- [x] 5.5 Rodar testes, lint e build, e validar manualmente: criar assinatura no cartão, ver na fatura, pausar/retomar, cancelar e conferir totais
- [x] 5.6 Gerar o resumo das alterações em pt-br para a descrição do commit
