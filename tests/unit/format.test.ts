import { DOCUMENT_TYPE_LABELS, label, STATUS_LABELS } from '@/config/labels';
import { formatINR, humanize, initials, toPaise } from '@/lib/format';

describe('format helpers', () => {
  it('formats paise as rupees', () => {
    expect(formatINR(250000)).toBe('₹2,500.00');
    expect(formatINR(12345678)).toContain('1,23,456.78');
  });

  it('converts rupees to integer paise without float errors', () => {
    expect(toPaise(19.99)).toBe(1999);
    expect(toPaise(0.1 + 0.2)).toBe(30);
  });

  it('builds initials and labels', () => {
    expect(initials('Asha  Kumari Singh')).toBe('AK');
    expect(initials('')).toBe('?');
    expect(humanize('marksheet_10')).toBe('Marksheet 10');
  });
});

describe('label', () => {
  it('uses the readable label, or humanizes unknown values', () => {
    expect(label(STATUS_LABELS, 'under_review')).toBe('Under review');
    expect(label(DOCUMENT_TYPE_LABELS, 'pan')).toBe('PAN card');
    expect(label(STATUS_LABELS, 'brand_new_status')).toBe('Brand new status');
    expect(label(STATUS_LABELS, null)).toBe('');
  });
});
