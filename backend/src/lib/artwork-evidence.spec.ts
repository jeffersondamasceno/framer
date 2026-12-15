import { canAddEvidence, hasEvidenceToReview } from './artwork-evidence';

describe('canAddEvidence', () => {
  it.each(['pending', 'changes_requested', 'rejected'] as const)(
    'aceita evidência nova em obra com status %s',
    (status) => {
      expect(canAddEvidence(status)).toBe(true);
    }
  );

  it('recusa evidência nova em obra que já tem o selo', () => {
    expect(canAddEvidence('approved')).toBe(false);
  });
});

describe('hasEvidenceToReview', () => {
  it('obra sem etapas não tem o que a moderação avaliar', () => {
    expect(hasEvidenceToReview(0)).toBe(false);
  });

  it('obra com etapas vai para a moderação', () => {
    expect(hasEvidenceToReview(1)).toBe(true);
    expect(hasEvidenceToReview(3)).toBe(true);
  });
});
