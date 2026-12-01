## Why

Hoje a tela de Assinaturas só permite pausar e cancelar. Para corrigir um valor, trocar a categoria ou mudar o cartão de uma recorrência, o usuário precisa cancelar e criar outra. A função `updateRecurringTransaction` já existe no contexto, mas não há interface que a use.

## What Changes

- Adicionar o botão "Editar" em cada linha da tela de Assinaturas (Gestão), exceto nas assinaturas canceladas.
- O botão abre um modal pequeno, no padrão do modal "Tornar recorrente", com os campos descrição, valor, categoria, forma de pagamento, conta ou cartão e data de fim.
- Data de início, frequência e tipo aparecem somente para leitura. Para mudar o calendário, o usuário cancela a assinatura e cria outra.
- A edição altera apenas a regra e vale a partir da próxima cobrança. Os lançamentos já gerados não mudam.
- O modal exibe o aviso: "A alteração vale a partir da próxima cobrança. Lançamentos já gerados não mudam."
- Extrair a validação do formulário de edição para uma função pura e testada.
- Atualizar versão (4.14.0), novidades da versão, CHANGELOG e README.

## Capabilities

### New Capabilities

### Modified Capabilities
- `recurring-subscriptions`: adiciona a edição de assinaturas (modal, campos bloqueados, validação, conta e cartão coerentes, categoria compatível). Amplia "Edição vale apenas para o futuro" para todos os campos editáveis e "Visão de assinaturas com total mensal" para incluir a ação Editar.

## Impact

- `src/components/Subscriptions.tsx`: botão de editar e modal.
- `src/utils/recurrence.ts`: função de validação do formulário de edição e montagem do patch, com testes.
- `src/context/FinanceContext.tsx`: sem mudança de contrato esperada, `updateRecurringTransaction` já atende. Possível ajuste mínimo para remover `contaId`/`cartaoId` quando limpos.
- `package.json`, `package-lock.json`, `src/constants/app.ts`, `src/constants/releases.ts`, `CHANGELOG.md` e `README.md`: versão 4.14.0.
- Sem mudança de modelo de dados, nem de backup.
