import { calculateCommission, roundMoney } from './commission';

describe('roundMoney', () => {
  it('arredonda para 2 casas', () => {
    expect(roundMoney(1.005 * 100)).toBe(100.5);
    expect(roundMoney(15.4949)).toBe(15.49);
    expect(roundMoney(15.495)).toBe(15.5);
  });
});

describe('calculateCommission', () => {
  it('calcula 15% sobre 200', () => {
    expect(calculateCommission(200, 0.15)).toEqual({ commission: 30, net: 170 });
  });

  it('arredonda a comissão para centavos e o líquido é o restante', () => {
    expect(calculateCommission(99.99, 0.15)).toEqual({ commission: 15, net: 84.99 });
  });

  it('calcula 10% sobre 350', () => {
    expect(calculateCommission(350, 0.1)).toEqual({ commission: 35, net: 315 });
  });
});
