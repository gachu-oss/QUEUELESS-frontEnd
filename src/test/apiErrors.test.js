import api from '../services/api';

// The response interceptor that turns backend errors into readable messages
const onError = api.interceptors.response.handlers[0].rejected;
const onSuccess = api.interceptors.response.handlers[0].fulfilled;

async function normalise(data) {
  const error = { response: { data } };
  await expect(onError(error)).rejects.toBe(error);
  return error.response.data;
}

test('successful responses pass through unchanged', () => {
  const response = { data: { ok: true } };
  expect(onSuccess(response)).toBe(response);
});

test('backend {code, message} error becomes a message string', async () => {
  const data = await normalise({ detail: { code: 'INVALID_CREDENTIALS', message: 'Incorrect email or password.' } });
  expect(data.detail).toBe('Incorrect email or password.');
  expect(data.code).toBe('INVALID_CREDENTIALS');
});

test('error object without a message gets a fallback', async () => {
  const data = await normalise({ detail: { code: 'X' } });
  expect(data.detail).toBe('Something went wrong.');
});

test('422 validation errors show the first message', async () => {
  const data = await normalise({ detail: [{ msg: 'Value error, Passwords do not match' }] });
  expect(data.detail).toBe('Passwords do not match');
});

test('empty 422 list gets a fallback', async () => {
  const data = await normalise({ detail: [] });
  expect(data.detail).toBe('Please check the form and try again.');
});

test('plain string detail and network errors are left alone', async () => {
  expect((await normalise({ detail: 'Not found' })).detail).toBe('Not found');
  const networkError = { message: 'Network Error' };
  await expect(onError(networkError)).rejects.toBe(networkError);
});
