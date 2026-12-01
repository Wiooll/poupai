import { describe, expect, it } from 'vitest';
import {
  buildRecurringEditPatch,
  getDueOccurrenceDates,
  getNextOccurrence,
  toMonthlyAmount,
  validateRecurringEdit,
  type RecurringEditForm,
} from './recurrence';

const today = (iso: string) => new Date(`${iso}T12:00:00`);

describe('getDueOccurrenceDates', () => {
  it('gera ocorrências mensais sem deriva do dia 31', () => {
    const dates = getDueOccurrenceDates(
      { frequency: 'mensal', startDate: '2025-01-31', valor: 10 },
      today('2025-04-30'),
    );
    expect(dates).toEqual(['2025-01-31', '2025-02-28', '2025-03-31', '2025-04-30']);
  });

  it('respeita ano bissexto', () => {
    const dates = getDueOccurrenceDates(
      { frequency: 'mensal', startDate: '2024-01-31', valor: 10 },
      today('2024-03-01'),
    );
    expect(dates).toEqual(['2024-01-31', '2024-02-29']);
  });

  it('não gera nada quando o início é futuro', () => {
    const dates = getDueOccurrenceDates(
      { frequency: 'mensal', startDate: '2025-06-10', valor: 10 },
      today('2025-05-01'),
    );
    expect(dates).toEqual([]);
  });

  it('respeita a data de fim', () => {
    const dates = getDueOccurrenceDates(
      { frequency: 'mensal', startDate: '2025-01-10', endDate: '2025-02-15', valor: 10 },
      today('2025-06-01'),
    );
    expect(dates).toEqual(['2025-01-10', '2025-02-10']);
  });

  it('ignora ocorrências até o cursor generatedUntil', () => {
    const dates = getDueOccurrenceDates(
      { frequency: 'mensal', startDate: '2025-01-10', generatedUntil: '2025-03-15', valor: 10 },
      today('2025-05-20'),
    );
    expect(dates).toEqual(['2025-04-10', '2025-05-10']);
  });

  it('gera semanal, diária e anual', () => {
    expect(
      getDueOccurrenceDates({ frequency: 'semanal', startDate: '2025-01-01', valor: 1 }, today('2025-01-15')),
    ).toEqual(['2025-01-01', '2025-01-08', '2025-01-15']);
    expect(
      getDueOccurrenceDates({ frequency: 'diaria', startDate: '2025-01-01', valor: 1 }, today('2025-01-03')),
    ).toEqual(['2025-01-01', '2025-01-02', '2025-01-03']);
    expect(
      getDueOccurrenceDates({ frequency: 'anual', startDate: '2023-03-05', valor: 1 }, today('2025-03-05')),
    ).toEqual(['2023-03-05', '2024-03-05', '2025-03-05']);
  });

  it('ignora datas inválidas', () => {
    expect(
      getDueOccurrenceDates({ frequency: 'mensal', startDate: 'invalida', valor: 1 }, today('2025-01-01')),
    ).toEqual([]);
    expect(
      getDueOccurrenceDates(
        { frequency: 'mensal', startDate: '2025-01-01', endDate: 'invalida', valor: 1 },
        today('2025-02-01'),
      ),
    ).toEqual([]);
  });
});

describe('getNextOccurrence', () => {
  it('retorna a próxima cobrança após hoje', () => {
    expect(
      getNextOccurrence({ frequency: 'mensal', startDate: '2025-01-10', valor: 1 }, today('2025-05-15')),
    ).toBe('2025-06-10');
  });

  it('retorna o início quando ele é futuro', () => {
    expect(
      getNextOccurrence({ frequency: 'mensal', startDate: '2025-06-10', valor: 1 }, today('2025-05-15')),
    ).toBe('2025-06-10');
  });

  it('retorna null quando a regra já terminou', () => {
    expect(
      getNextOccurrence(
        { frequency: 'mensal', startDate: '2025-01-10', endDate: '2025-03-01', valor: 1 },
        today('2025-05-15'),
      ),
    ).toBeNull();
  });
});

describe('toMonthlyAmount', () => {
  it('normaliza o valor para mensal', () => {
    expect(toMonthlyAmount({ frequency: 'mensal', valor: 40 })).toBe(40);
    expect(toMonthlyAmount({ frequency: 'anual', valor: 120 })).toBe(10);
    expect(toMonthlyAmount({ frequency: 'semanal', valor: 12 })).toBe(52);
    expect(toMonthlyAmount({ frequency: 'diaria', valor: 12 })).toBeCloseTo(365, 5);
  });
});

describe('validateRecurringEdit', () => {
  const base: RecurringEditForm = {
    descricao: 'Netflix',
    valor: 35,
    categoria: 'Lazer',
    formaPagamento: 'PIX',
    contaId: 'c1',
  };
  const both = { hasContas: true, hasCartoes: true };
  const start = '2025-01-10';

  it('aceita um formulário válido', () => {
    expect(validateRecurringEdit(base, start, both)).toBe('');
  });

  it('rejeita descrição curta', () => {
    expect(validateRecurringEdit({ ...base, descricao: ' a ' }, start, both)).toMatch(/descrição/);
  });

  it('rejeita valor vazio, zero, negativo e não numérico', () => {
    for (const valor of ['', 0, -5, 'abc']) {
      expect(validateRecurringEdit({ ...base, valor }, start, both)).toMatch(/valor/);
    }
  });

  it('exige categoria e forma de pagamento', () => {
    expect(validateRecurringEdit({ ...base, categoria: '' }, start, both)).toMatch(/categoria/);
    expect(validateRecurringEdit({ ...base, formaPagamento: '' }, start, both)).toMatch(/forma de pagamento/);
  });

  it('exige cartão quando a forma é cartão de crédito e há cartões', () => {
    const form: RecurringEditForm = { ...base, formaPagamento: 'Cartão de crédito', contaId: undefined };
    expect(validateRecurringEdit(form, start, both)).toMatch(/cartão/);
    expect(validateRecurringEdit({ ...form, cartaoId: 'k1' }, start, both)).toBe('');
    expect(validateRecurringEdit(form, start, { hasContas: true, hasCartoes: false })).toBe('');
  });

  it('exige conta nos demais casos quando há contas', () => {
    const form: RecurringEditForm = { ...base, contaId: undefined };
    expect(validateRecurringEdit(form, start, both)).toMatch(/conta/);
    expect(validateRecurringEdit(form, start, { hasContas: false, hasCartoes: true })).toBe('');
  });

  it('valida a data de fim', () => {
    expect(validateRecurringEdit({ ...base, endDate: '2025-01-09' }, start, both)).toMatch(/anterior/);
    expect(validateRecurringEdit({ ...base, endDate: 'invalida' }, start, both)).toMatch(/válida/);
    expect(validateRecurringEdit({ ...base, endDate: '2025-01-10' }, start, both)).toBe('');
    expect(validateRecurringEdit({ ...base, endDate: '' }, start, both)).toBe('');
  });
});

describe('buildRecurringEditPatch', () => {
  it('troca de conta para cartão removendo o contaId', () => {
    const patch = buildRecurringEditPatch({
      descricao: 'Netflix',
      valor: '35',
      categoria: 'Lazer',
      formaPagamento: 'Cartão de crédito',
      contaId: 'c1',
      cartaoId: 'k1',
    });
    expect(patch.cartaoId).toBe('k1');
    expect(patch.contaId).toBeUndefined();
    expect(patch.valor).toBe(35);
  });

  it('troca de cartão para conta removendo o cartaoId', () => {
    const patch = buildRecurringEditPatch({
      descricao: ' Netflix ',
      valor: 35,
      categoria: 'Lazer',
      formaPagamento: 'PIX',
      contaId: 'c1',
      cartaoId: 'k1',
    });
    expect(patch.contaId).toBe('c1');
    expect(patch.cartaoId).toBeUndefined();
    expect(patch.descricao).toBe('Netflix');
  });

  it('limpa a data de fim vazia e não envia início nem frequência', () => {
    const patch = buildRecurringEditPatch({
      descricao: 'Netflix',
      valor: 35,
      categoria: 'Lazer',
      formaPagamento: 'PIX',
      endDate: '',
    });
    expect(patch.endDate).toBeUndefined();
    expect('startDate' in patch).toBe(false);
    expect('frequency' in patch).toBe(false);
  });
});
