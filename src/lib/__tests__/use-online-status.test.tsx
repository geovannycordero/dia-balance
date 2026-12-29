/** @jest-environment jsdom */
import { act, renderHook, waitFor } from '@testing-library/react';

import { useOnlineStatus } from '../use-online-status';

const setOnline = (value: boolean) => {
  jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(value);
  window.dispatchEvent(new Event(value ? 'online' : 'offline'));
};

it('follows the browser, and stops listening when unmounted', async () => {
  const removeListener = jest.spyOn(window, 'removeEventListener');
  jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  const { result, unmount } = renderHook(() => useOnlineStatus());
  await waitFor(() => expect(result.current).toBe(true));

  act(() => setOnline(false));
  expect(result.current).toBe(false);
  act(() => setOnline(true));
  expect(result.current).toBe(true);

  unmount();
  expect(removeListener.mock.calls.map(([type]) => type)).toEqual(
    expect.arrayContaining(['online', 'offline']),
  );
});
