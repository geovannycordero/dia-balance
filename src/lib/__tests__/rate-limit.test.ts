import { rateLimit } from '@/lib/rate-limit';

describe('rateLimit', () => {
  afterEach(() => jest.useRealTimers());

  it('blocks past the limit, per key, until the window resets', () => {
    jest.useFakeTimers();
    expect([1, 2, 3].map(() => rateLimit('a', 2, 1000))).toEqual([true, true, false]);
    expect(rateLimit('b', 2, 1000)).toBe(true);
    jest.advanceTimersByTime(1000);
    expect(rateLimit('a', 2, 1000)).toBe(true);
  });
});
