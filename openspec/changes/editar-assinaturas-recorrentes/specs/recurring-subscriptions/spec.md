## ADDED Requirements

### Requirement: Editar uma assinatura recorrente
O sistema SHALL exibir, na tela de Assinaturas, uma ação "Editar" em cada assinatura ativa ou pausada. A ação SHALL abrir um modal com os campos descrição, valor, categoria, forma de pagamento, conta ou cartão e data de fim. Assinaturas canceladas SHALL NOT exibir a ação.

#### Scenario: Abrir a edição
- **WHEN** o usuário aciona "Editar" em uma assinatura ativa ou pausada
- **THEN** o modal abre com os valores atuais da regra preenchidos

#### Scenario: Assinatura cancelada
- **WHEN** a assinatura está com status "Cancelada"
- **THEN** a ação "Editar" não é exibida

### Requirement: Calendário e tipo somente para leitura na edição
O modal de edição SHALL exibir tipo, frequência e data de início como informação somente para leitura, sem permitir alteração.

#### Scenario: Campos bloqueados
- **WHEN** o modal de edição está aberto
- **THEN** tipo, frequência e data de início são exibidos como texto e não podem ser alterados

### Requirement: Validação da edição
O sistema SHALL validar o formulário de edição antes de salvar e SHALL exibir mensagem em português do Brasil, sem salvar, quando houver erro.

#### Scenario: Descrição curta
- **WHEN** a descrição tem menos de 2 caracteres
- **THEN** o sistema exibe a mensagem de erro e não salva

#### Scenario: Valor inválido
- **WHEN** o valor é vazio, não numérico, zero ou negativo
- **THEN** o sistema exibe a mensagem de erro e não salva

#### Scenario: Data de fim anterior ao início
- **WHEN** a data de fim é anterior à data de início da regra
- **THEN** o sistema exibe a mensagem de erro e não salva

#### Scenario: Cartão obrigatório
- **WHEN** a forma de pagamento é "Cartão de crédito", existem cartões cadastrados e nenhum foi selecionado
- **THEN** o sistema exibe a mensagem de erro e não salva

#### Scenario: Conta obrigatória
- **WHEN** a forma de pagamento não é cartão, existem contas cadastradas e nenhuma foi selecionada
- **THEN** o sistema exibe a mensagem de erro e não salva

### Requirement: Conta e cartão coerentes com a forma de pagamento na edição
Ao salvar a edição, o sistema SHALL gravar apenas o cartão quando a forma de pagamento for "Cartão de crédito" e apenas a conta nos demais casos, removendo o campo oposto da regra.

#### Scenario: Trocar de conta para cartão
- **WHEN** o usuário muda a forma de pagamento de PIX para "Cartão de crédito" e escolhe um cartão
- **THEN** a regra passa a ter `cartaoId` e não mantém o `contaId` anterior

#### Scenario: Trocar de cartão para conta
- **WHEN** o usuário muda a forma de pagamento de "Cartão de crédito" para PIX e escolhe uma conta
- **THEN** a regra passa a ter `contaId` e não mantém o `cartaoId` anterior

### Requirement: Categoria compatível com o tipo na edição
O seletor de categoria do modal de edição SHALL listar somente categorias do mesmo tipo da regra ou do tipo "ambos", mantendo a categoria atual selecionável.

#### Scenario: Assinatura de despesa
- **WHEN** a regra é de despesa
- **THEN** o seletor não lista categorias exclusivas de receita

## MODIFIED Requirements

### Requirement: Edição vale apenas para o futuro
O sistema SHALL aplicar alterações de valor, descrição, categoria, forma de pagamento, conta ou cartão e data de fim de uma regra somente às próximas ocorrências, sem alterar lançamentos já gerados. O modal de edição SHALL exibir o aviso "A alteração vale a partir da próxima cobrança. Lançamentos já gerados não mudam." Editar sem alterar início ou frequência SHALL NOT reiniciar o cursor de geração.

#### Scenario: Reajuste de valor
- **WHEN** o usuário altera o valor de uma assinatura de R$ 30,00 para R$ 35,00
- **THEN** as ocorrências já geradas permanecem com R$ 30,00 e as seguintes são geradas com R$ 35,00

#### Scenario: Cursor preservado
- **WHEN** o usuário salva uma edição sem alterar início ou frequência
- **THEN** o cursor de geração da regra não é reiniciado e nenhuma cobrança é pulada ou duplicada

### Requirement: Visão de assinaturas com total mensal
O sistema SHALL exibir, na área de Gestão, a lista de recorrências com descrição, valor, frequência, forma de pagamento, próxima cobrança e status, com ações de editar, pausar/retomar e cancelar, e SHALL exibir separadamente o total mensal estimado de despesas e de receitas recorrentes ativas.

#### Scenario: Total mensal normalizado
- **WHEN** existem uma despesa mensal de R$ 40,00 e uma despesa anual de R$ 120,00 ativas
- **THEN** o total mensal de gastos recorrentes exibido é R$ 50,00

#### Scenario: Receitas separadas
- **WHEN** existe uma receita recorrente ativa
- **THEN** o valor aparece no total de receitas recorrentes e não reduz o total de gastos

#### Scenario: Regra pausada ou cancelada
- **WHEN** uma regra está pausada ou cancelada
- **THEN** ela aparece na lista com o status correspondente e não entra nos totais mensais

#### Scenario: Próxima cobrança
- **WHEN** uma regra mensal ativa teve a última ocorrência em 10/05 e hoje é 15/05
- **THEN** a próxima cobrança exibida é 10/06
