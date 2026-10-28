import { describe, it, expect } from 'vitest';
import { validSchedule, requiresEvidence } from './core-rules';
describe('Shona operational safeguards', () => {
  it('requires delivery after pickup', () => {
    expect(validSchedule('2026-11-01','2026-11-01','08:00','12:30')).toBe(false);
    expect(validSchedule('2026-11-01','2026-11-02','08:00','12:30')).toBe(true);
  });
  it('rejects custom times', () => { expect(validSchedule('2026-11-01','2026-11-02','09:13','12:30')).toBe(false); });
  it('allows logistics without after-repair evidence', () => { expect(requiresEvidence('logistics_concern')).toBe(false); });
  it('allows other concerns without a blanket photo requirement', () => { expect(requiresEvidence('other')).toBe(false); });
  it('requires damage photos when the customer has the garment', () => { expect(requiresEvidence('garment_damaged',true)).toBe(true); });
  it('allows damage reports before return without unavailable photos', () => { expect(requiresEvidence('garment_damaged',false,'picked_up')).toBe(false); });
  it('requires damage photos after confirmed delivery', () => { expect(requiresEvidence('garment_damaged',false,'delivered')).toBe(true); });
  for (const concern of ['poor_finishing','incorrect_outcome','wrong_fit']) {
    it(`requires evidence for ${concern}`, () => { expect(requiresEvidence(concern)).toBe(true); });
  }
});