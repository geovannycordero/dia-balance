/** @jest-environment jsdom */
import { fireEvent, render, screen } from '@testing-library/react';

import ErrorPage from '../error';

it('offers to try again without showing the technical reason', () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const retry = jest.fn();
  render(<ErrorPage error={new Error('column "x" does not exist')} retry={retry} />);

  expect(screen.getByRole('heading', { name: 'Something went wrong' })).toBeVisible();
  expect(screen.queryByText(/column/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(retry).toHaveBeenCalledTimes(1);
});
