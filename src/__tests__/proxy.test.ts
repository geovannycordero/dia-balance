import { unstable_doesMiddlewareMatch as doesProxyMatch } from 'next/experimental/testing/server';

import { config } from '../proxy';

jest.mock('next-auth/jwt', () => ({ getToken: jest.fn() }));

it.each([
  ['/', true],
  ['/dashboard', true],
  ['/dashboard/anything', true],
  ['/analytics', true],
  ['/about', false],
  ['/api/health', false],
  ['/og.png', false],
])('%s: runs the proxy = %s', (url, expected) => {
  expect(doesProxyMatch({ config, nextConfig: {}, url })).toBe(expected);
});
