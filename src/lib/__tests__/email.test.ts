import { sendEmail } from '../email';

const email = { to: ['a@example.com'], subject: 'Hi', text: 'Hello', html: '<p>Hello</p>' };
const mockFetch = jest.fn();
const originalEnv = process.env;

beforeEach(() => {
  mockFetch.mockReset().mockResolvedValue({ ok: true });
  global.fetch = mockFetch;
  process.env = {
    ...originalEnv,
    NODE_ENV: 'production',
    RESEND_API_KEY: 'test-key',
    EMAIL_FROM: 'app@example.com',
  };
});
afterAll(() => {
  process.env = originalEnv;
});

it('sends through Resend in production', async () => {
  await sendEmail(email);

  const [url, init] = mockFetch.mock.calls[0];
  expect(url).toBe('https://api.resend.com/emails');
  expect(init.method).toBe('POST');
  expect(init.headers).toEqual({
    Authorization: 'Bearer test-key',
    'Content-Type': 'application/json',
  });
  expect(JSON.parse(init.body)).toEqual({ from: 'app@example.com', ...email });
});

it('throws the reason when Resend refuses', async () => {
  mockFetch.mockResolvedValue({ ok: false, status: 403, text: async () => 'domain not verified' });

  await expect(sendEmail(email)).rejects.toThrow('Failed to send email: 403 domain not verified');
});

it.each(['RESEND_API_KEY', 'EMAIL_FROM'])('throws without %s', async (name) => {
  delete process.env[name];

  await expect(sendEmail(email)).rejects.toThrow('Resend not configured');
  expect(mockFetch).not.toHaveBeenCalled();
});

it('only logs outside production', async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  process.env = { ...process.env, NODE_ENV: 'development' };
  await sendEmail(email);

  expect(log).toHaveBeenCalledWith(expect.stringContaining('Hello'));
  expect(mockFetch).not.toHaveBeenCalled();
});
