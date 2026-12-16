import { buildFollowerSeries, conversionRate } from './artist-stats';

describe('conversionRate', () => {
  it('retorna null quando não há visualizações', () => {
    expect(conversionRate(0, 0)).toBeNull();
  });

  it('divide vendas por visualizações sem arredondar', () => {
    expect(conversionRate(1, 40)).toBe(0.025);
  });
});

describe('buildFollowerSeries', () => {
  it('acumula seguidores por dia, incluindo hoje', () => {
    const follows = [
      new Date('2026-12-01T10:00:00Z'),
      new Date('2026-12-14T23:59:00Z'),
      new Date('2026-12-15T08:00:00Z'),
    ];
    const series = buildFollowerSeries(
      follows,
      new Date('2026-12-15T12:00:00Z'),
      3,
    );
    expect(series).toEqual([
      { date: '2026-12-13', total: 1 },
      { date: '2026-12-14', total: 2 },
      { date: '2026-12-15', total: 3 },
    ]);
  });

  it('usa 30 dias por padrão', () => {
    const series = buildFollowerSeries([], new Date('2026-12-15T12:00:00Z'));
    expect(series).toHaveLength(30);
    expect(series[0].date).toBe('2026-11-16');
  });
});
