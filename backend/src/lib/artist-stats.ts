const DAY_MS = 24 * 60 * 60 * 1000;

export function conversionRate(sales: number, views: number): number | null {
  return views === 0 ? null : sales / views;
}

export function buildFollowerSeries(
  followDates: Date[],
  now: Date,
  days = 30,
): { date: string; total: number }[] {
  const todayStart = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  const times = followDates.map((d) => d.getTime());
  const series: { date: string; total: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const dayStart = todayStart - i * DAY_MS;
    const dayEnd = dayStart + DAY_MS;
    series.push({
      date: new Date(dayStart).toISOString().slice(0, 10),
      total: times.filter((t) => t < dayEnd).length,
    });
  }
  return series;
}
