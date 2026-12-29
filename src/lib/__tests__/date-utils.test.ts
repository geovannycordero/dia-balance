import { formatDate, formatDateTime } from '../date-utils';

describe('formatDate', () => {
  it('zero-pads a single-digit day and month', () => {
    expect(formatDate(new Date(2024, 0, 5))).toBe('01/05/2024');
  });

  it('passes through double-digit day and month unchanged', () => {
    expect(formatDate(new Date(2024, 11, 25))).toBe('12/25/2024');
  });

  it('accepts an ISO string as well as a Date object', () => {
    const date = new Date(2024, 0, 5);
    expect(formatDate(date.toISOString())).toBe(formatDate(date));
  });
});

describe('formatDateTime', () => {
  it('zero-pads single-digit hour and minute', () => {
    expect(formatDateTime(new Date(2024, 0, 5, 3, 5))).toBe('01/05/2024 03:05 AM');
  });

  it('renders midnight as 12:00 AM', () => {
    expect(formatDateTime(new Date(2024, 0, 5, 0, 0))).toBe('01/05/2024 12:00 AM');
  });

  it('uses a 12-hour clock', () => {
    expect(formatDateTime(new Date(2024, 0, 5, 23, 45))).toBe('01/05/2024 11:45 PM');
  });

  it('accepts an ISO string as well as a Date object', () => {
    const date = new Date(2024, 0, 5, 14, 30);
    expect(formatDateTime(date.toISOString())).toBe(formatDateTime(date));
  });
});
