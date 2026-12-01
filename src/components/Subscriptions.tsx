import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Ban, Edit2, PauseCircle, PlayCircle, Repeat } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { PaymentMethod, RecurringTransaction } from '../types';
import {
  buildRecurringEditPatch,
  getNextOccurrence,
  RECURRENCE_FREQUENCY_LABELS,
  toMonthlyAmount,
  validateRecurringEdit,
  type RecurringEditForm,
} from '../utils/recurrence';

const PAYMENT_METHODS: PaymentMethod[] = ['Dinheiro', 'Cartão de crédito', 'Débito', 'PIX'];
const GENERIC_SAVE_ERROR = 'Não foi possível salvar a assinatura agora. Tente novamente.';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

const formatDate = (iso: string) => {
  try {
    return format(parseISO(iso), 'dd/MM/yyyy');
  } catch {
    return iso;
  }
};

const getStatus = (rule: RecurringTransaction) => {
  if (rule.canceledAt) return { label: 'Cancelada', cls: 'bg-danger/10 text-danger border-danger/20' };
  if (!rule.active) {
    return { label: 'Pausada', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' };
  }
  return { label: 'Ativa', cls: 'bg-success/10 text-success border-success/20' };
};

export function Subscriptions() {
  const {
    recurringTransactions,
    contas,
    cartoesCredito,
    categories,
    toggleRecurringTransaction,
    cancelRecurringTransaction,
    updateRecurringTransaction,
  } = useFinance();

  const [editingRule, setEditingRule] = useState<RecurringTransaction | null>(null);
  const [editForm, setEditForm] = useState<RecurringEditForm | null>(null);
  const [editError, setEditError] = useState('');

  const rules = useMemo(
    () => [...recurringTransactions].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [recurringTransactions],
  );

  const { totalDespesas, totalReceitas } = useMemo(() => {
    const active = recurringTransactions.filter((rule) => rule.active && !rule.canceledAt);
    const sum = (tipo: RecurringTransaction['tipo']) =>
      active.filter((rule) => rule.tipo === tipo).reduce((acc, rule) => acc + toMonthlyAmount(rule), 0);
    return { totalDespesas: sum('despesa'), totalReceitas: sum('receita') };
  }, [recurringTransactions]);

  const getPaymentLabel = (rule: RecurringTransaction) => {
    if (rule.cartaoId) {
      return cartoesCredito.find((c) => c.id === rule.cartaoId)?.nome || rule.formaPagamento;
    }
    if (rule.contaId) {
      return contas.find((c) => c.id === rule.contaId)?.nome || rule.formaPagamento;
    }
    return rule.formaPagamento;
  };

  const handleCancel = async (rule: RecurringTransaction) => {
    const confirmed = window.confirm(
      `Cancelar "${rule.descricao}"? Os lançamentos já gerados serão mantidos e a assinatura não poderá ser retomada.`,
    );
    if (!confirmed) return;
    await cancelRecurringTransaction(rule.id);
  };

  const handleEditOpen = (rule: RecurringTransaction) => {
    setEditingRule(rule);
    setEditForm({
      descricao: rule.descricao,
      valor: rule.valor,
      categoria: rule.categoria,
      formaPagamento: rule.formaPagamento,
      contaId: rule.contaId ?? '',
      cartaoId: rule.cartaoId ?? '',
      endDate: rule.endDate ?? '',
    });
    setEditError('');
  };

  const handleEditClose = () => {
    setEditingRule(null);
    setEditForm(null);
    setEditError('');
  };

  const handleEditSave = async () => {
    if (!editingRule || !editForm) return;
    const error = validateRecurringEdit(editForm, editingRule.startDate, {
      hasContas: contas.length > 0,
      hasCartoes: cartoesCredito.length > 0,
    });
    if (error) {
      setEditError(error);
      return;
    }
    try {
      await updateRecurringTransaction(editingRule.id, buildRecurringEditPatch(editForm));
      handleEditClose();
    } catch {
      setEditError(GENERIC_SAVE_ERROR);
    }
  };

  const editCategoryOptions = useMemo(() => {
    if (!editingRule) return [];
    const names = categories
      .filter((category) => category.tipo === editingRule.tipo || category.tipo === 'ambos')
      .map((category) => category.nome);
    // Mantém a categoria atual selecionável, mesmo que tenha sido excluída ou mudado de tipo.
    return names.includes(editingRule.categoria) ? names : [editingRule.categoria, ...names];
  }, [categories, editingRule]);

  const isEditCartao = editForm?.formaPagamento === 'Cartão de crédito';
  const inputClass = 'w-full bg-background border border-input rounded-md px-2 py-1.5 text-sm';

  const today = new Date();

  return (
    <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2">
        <Repeat size={18} className="text-primary" />
        <h3 className="font-semibold">Assinaturas e recorrências</h3>
      </div>
      <p className="text-sm text-muted-foreground">
        Para criar uma, marque a opção &quot;Recorrente&quot; ao lançar uma transação. Os valores mensais são estimados.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-secondary/30 p-3">
          <p className="text-xs text-muted-foreground">Gastos recorrentes por mês</p>
          <p className="text-lg font-semibold text-danger">{currency.format(totalDespesas)}</p>
        </div>
        <div className="rounded-xl border border-border bg-secondary/30 p-3">
          <p className="text-xs text-muted-foreground">Receitas recorrentes por mês</p>
          <p className="text-lg font-semibold text-success">{currency.format(totalReceitas)}</p>
        </div>
      </div>

      {rules.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">Nenhuma assinatura cadastrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="text-muted-foreground border-b border-border">
                <th className="px-3 py-2 font-medium">Descrição</th>
                <th className="px-3 py-2 font-medium">Valor</th>
                <th className="px-3 py-2 font-medium">Frequência</th>
                <th className="px-3 py-2 font-medium">Pagamento</th>
                <th className="px-3 py-2 font-medium">Próxima cobrança</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => {
                const status = getStatus(rule);
                const isCanceled = Boolean(rule.canceledAt);
                const next = rule.active && !isCanceled ? getNextOccurrence(rule, today) : null;
                return (
                  <tr key={rule.id} className="border-b border-border">
                    <td className="px-3 py-2 font-medium">
                      {rule.descricao}
                      <span className="ml-1.5 text-xs text-muted-foreground">
                        ({rule.tipo === 'receita' ? 'receita' : 'despesa'})
                      </span>
                    </td>
                    <td className={`px-3 py-2 font-semibold ${rule.tipo === 'receita' ? 'text-success' : 'text-danger'}`}>
                      {currency.format(rule.valor)}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{RECURRENCE_FREQUENCY_LABELS[rule.frequency]}</td>
                    <td className="px-3 py-2 text-muted-foreground">{getPaymentLabel(rule)}</td>
                    <td className="px-3 py-2 text-muted-foreground">{next ? formatDate(next) : '-'}</td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${status.cls}`}>
                        {status.label}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end gap-1">
                        {!isCanceled && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleEditOpen(rule)}
                              className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors"
                              title="Editar assinatura"
                              aria-label="Editar assinatura"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={() => void toggleRecurringTransaction(rule.id, !rule.active)}
                              className="p-1.5 text-muted-foreground hover:text-info hover:bg-info/10 rounded-md transition-colors"
                              title={rule.active ? 'Pausar' : 'Retomar'}
                              aria-label={rule.active ? 'Pausar assinatura' : 'Retomar assinatura'}
                            >
                              {rule.active ? <PauseCircle size={16} /> : <PlayCircle size={16} />}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleCancel(rule)}
                              className="p-1.5 text-muted-foreground hover:text-danger hover:bg-danger/10 rounded-md transition-colors"
                              title="Cancelar assinatura"
                              aria-label="Cancelar assinatura"
                            >
                              <Ban size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editingRule && editForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-subscription-title"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-card border border-border rounded-2xl p-5 space-y-4 shadow-lg">
            <h3 id="edit-subscription-title" className="font-semibold flex items-center gap-2">
              <Edit2 size={16} className="text-primary" /> Editar assinatura
            </h3>
            <p className="text-sm text-muted-foreground">
              {editingRule.tipo === 'receita' ? 'Receita' : 'Despesa'} ·{' '}
              {RECURRENCE_FREQUENCY_LABELS[editingRule.frequency]} · início em {formatDate(editingRule.startDate)}.
              O tipo, a frequência e o início não podem ser alterados. Para mudar o calendário, cancele e crie outra assinatura.
            </p>
            <p className="text-sm rounded-lg bg-secondary/50 border border-border px-3 py-2">
              A alteração vale a partir da próxima cobrança. Lançamentos já gerados não mudam.
            </p>

            <div className="space-y-3 text-sm">
              <label className="flex flex-col gap-1">
                Descrição
                <input
                  type="text"
                  value={editForm.descricao}
                  onChange={(e) => setEditForm({ ...editForm, descricao: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1">
                Valor
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={editForm.valor}
                  onChange={(e) => setEditForm({ ...editForm, valor: e.target.value })}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1">
                Categoria
                <select
                  value={editForm.categoria}
                  onChange={(e) => setEditForm({ ...editForm, categoria: e.target.value })}
                  className={inputClass}
                >
                  {editCategoryOptions.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                Forma de pagamento
                <select
                  value={editForm.formaPagamento}
                  onChange={(e) => setEditForm({ ...editForm, formaPagamento: e.target.value as PaymentMethod })}
                  className={inputClass}
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </label>
              {isEditCartao && cartoesCredito.length > 0 && (
                <label className="flex flex-col gap-1">
                  Cartão de crédito
                  <select
                    value={editForm.cartaoId ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, cartaoId: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Selecione o cartão</option>
                    {cartoesCredito.map((cartao) => (
                      <option key={cartao.id} value={cartao.id}>{cartao.nome}</option>
                    ))}
                  </select>
                </label>
              )}
              {!isEditCartao && contas.length > 0 && (
                <label className="flex flex-col gap-1">
                  Conta
                  <select
                    value={editForm.contaId ?? ''}
                    onChange={(e) => setEditForm({ ...editForm, contaId: e.target.value })}
                    className={inputClass}
                  >
                    <option value="">Selecione a conta</option>
                    {contas.map((conta) => (
                      <option key={conta.id} value={conta.id}>{conta.nome}</option>
                    ))}
                  </select>
                </label>
              )}
              <label className="flex flex-col gap-1">
                Data de fim (opcional)
                <input
                  type="date"
                  value={editForm.endDate ?? ''}
                  onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                  className={inputClass}
                />
              </label>
            </div>

            {editError && (
              <p role="alert" className="text-sm text-danger">{editError}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={handleEditClose}
                className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-secondary transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleEditSave()}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Salvar alterações
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
