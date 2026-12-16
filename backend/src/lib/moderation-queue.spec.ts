import { isPrioritized, sortModerationQueue, QueueEntry } from './moderation-queue';

const now = new Date('2026-12-15T12:00:00Z');

function entry(
  id: string,
  artistPlan: QueueEntry['artistPlan'],
  submittedAt: string,
  status: QueueEntry['status'] = 'pending'
) {
  return { id, artistPlan, submittedAt: new Date(submittedAt), status };
}

describe('moderation-queue', () => {
  it('Pro enviada em 14/12 vem antes de Gratuito enviada em 13/12', () => {
    const sorted = sortModerationQueue(
      [entry('gratuito', 'gratuito', '2026-12-13T12:00:00Z'), entry('pro', 'pro', '2026-12-14T12:00:00Z')],
      now
    );
    expect(sorted.map((e) => e.id)).toEqual(['pro', 'gratuito']);
  });

  it('Gratuito com 4 dias vem antes de Pro enviada em 14/12', () => {
    const sorted = sortModerationQueue(
      [entry('pro', 'pro', '2026-12-14T12:00:00Z'), entry('gratuito', 'gratuito', '2026-12-11T12:00:00Z')],
      now
    );
    expect(sorted.map((e) => e.id)).toEqual(['gratuito', 'pro']);
  });

  it('Gratuito com exatamente 3 dias não tem prioridade', () => {
    expect(isPrioritized(entry('a', 'gratuito', '2026-12-12T12:00:00Z'), now)).toBe(false);
    expect(isPrioritized(entry('b', 'gratuito', '2026-12-12T11:59:59Z'), now)).toBe(true);
    expect(isPrioritized(entry('c', 'pro', '2026-12-15T11:00:00Z'), now)).toBe(true);
  });

  it('aprovadas e rejeitadas ficam depois de todas as pendentes', () => {
    const sorted = sortModerationQueue(
      [
        entry('aprovada', 'pro', '2026-12-14T00:00:00Z', 'approved'),
        entry('rejeitada', 'gratuito', '2026-12-14T06:00:00Z', 'rejected'),
        entry('pendente', 'gratuito', '2026-12-15T00:00:00Z'),
      ],
      now
    );
    expect(sorted.map((e) => e.id)).toEqual(['pendente', 'rejeitada', 'aprovada']);
  });

  it('não altera o array recebido', () => {
    const input = [entry('a', 'gratuito', '2026-12-14T00:00:00Z'), entry('b', 'pro', '2026-12-14T00:00:00Z')];
    const copy = [...input];
    sortModerationQueue(input, now);
    expect(input).toEqual(copy);
  });
});
