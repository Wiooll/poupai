import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { Ban, PauseCircle, PlayCircle, Repeat } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import type { RecurringTransaction } from '../types';
import {
  getNextOccurrence,
  RECURRENCE_FREQUENCY_LABELS,
  toMonthlyAmount,
} from '../utils/recurrence';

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
    toggleRecurringTransaction,
    cancelRecurringTransaction,
  } = useFinance();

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
    </section>
  );
}
