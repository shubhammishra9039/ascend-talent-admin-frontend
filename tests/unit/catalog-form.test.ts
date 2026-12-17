import { catalogFormSchema, emptyForm, slugify, toPayload } from '@/features/catalog/form';

describe('catalog form', () => {
  it('requires level and university for a degree', () => {
    const result = catalogFormSchema.safeParse({ ...emptyForm('degree'), title: 'MBA', feesTotal: 100 });
    expect(result.success).toBe(false);
    const paths = result.success ? [] : result.error.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['level', 'universityName']));
  });

  it('rejects a deadline after the start date', () => {
    const result = catalogFormSchema.safeParse({
      ...emptyForm('program'),
      title: 'Web',
      type: 'training',
      category: 'Software',
      feesTotal: 100,
      intakes: [{ name: 'Jan', startDate: '2027-01-10', applicationDeadline: '2027-01-20', seats: undefined, schedule: '' }],
    });
    expect(result.success).toBe(false);
  });

  it('builds a program payload without empty optional fields', () => {
    const body = toPayload({
      ...emptyForm('program'),
      title: '  Full Stack  ',
      type: 'training',
      category: 'Software',
      feesTotal: 2_500_000,
      intakes: [{ name: 'Jan 2027', startDate: '2027-01-10', applicationDeadline: '', seats: 30, schedule: ' ' }],
    });
    expect(body.title).toEqual({ en: 'Full Stack' });
    expect(body).not.toHaveProperty('slug');
    expect(body).not.toHaveProperty('shortDescription');
    expect(body).not.toHaveProperty('thumbnailFileId'); // unchanged (null → null)
    expect(body.fees).toEqual({ total: 2_500_000 });
    expect(body.intakes).toEqual([{ name: 'Jan 2027', startDate: '2027-01-10', seats: 30 }]);
    expect(body).not.toHaveProperty('university');
  });

  it('slugifies titles', () => {
    expect(slugify('MBA in Finance & Banking!')).toBe('mba-in-finance-banking');
  });
});
