import { describe, it, expect } from 'vitest';
import { validSchedule, requiresEvidence } from './core-rules';
describe('Shona operational safeguards', () => {
  it('requires delivery after pickup', () => {
    expect(validSchedule('2026-11-01','2026-11-01','08:00','12:30')).toBe(false);
    expect(validSchedule('2026-11-01','2026-11-02','08:00','12:30')).toBe(true);
  });
  it('rejects custom times', () => { expect(validSchedule('2026-11-01','2026-11-02','09:13','12:30')).toBe(false); });
  it('allows logistics without after-repair evidence', () => { expect(requiresEvidence('logistics_concern')).toBe(false); });
  for (const concern of ['poor_finishing','incorrect_outcome','garment_damaged','wrong_fit','other']) {
    it(`requires evidence for ${concern}`, () => { expect(requiresEvidence(concern)).toBe(true); });
  }
});