import { safeNextPath } from '@/features/auth/redirect';

describe('safeNextPath', () => {
  it.each([
    ['/students?verification=pending', '/students?verification=pending'],
    ['/students/abc', '/students/abc'],
    [null, '/'],
    ['', '/'],
    ['https://evil.com', '/'],
    ['//evil.com', '/'],
    ['/\\evil.com', '/'],
    ['/login?next=/x', '/'],
  ])('%s → %s', (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });
});
