export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateCommission(
  price: number,
  rate: number,
): { commission: number; net: number } {
  const commission = roundMoney(price * rate);
  const net = roundMoney(price - commission);
  return { commission, net };
}
