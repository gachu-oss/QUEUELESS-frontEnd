import { describe, test, expect, afterEach } from 'vitest';
import api, { getErrorMessage } from '../services/api';

afterEach(() => {
  localStorage.clear();
});

describe('api client and FastAPI error handling', () => {
  test('always points at a real backend URL (VITE_API_URL or the local backend)', () => {
    const expected = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '');
    expect(api.defaults.baseURL).toBe(expected);
    expect(api.defaults.baseURL).toMatch(/^https?:\/\//);
  });

  test('attaches Bearer token when present in localStorage', () => {
    localStorage.setItem('queueless_token', 'jwt-token-123');
    const requestHandler = api.interceptors.request.handlers[0].fulfilled;

    const config = requestHandler({});
    expect(config.headers.Authorization).toBe('Bearer jwt-token-123');
  });

  test('omits Authorization header when no token exists', () => {
    const requestHandler = api.interceptors.request.handlers[0].fulfilled;

    const config = requestHandler({ headers: {} });
    expect(config.headers.Authorization).toBeUndefined();
  });

  test('passes successful responses through unchanged', () => {
    const responseHandler = api.interceptors.response.handlers[0].fulfilled;
    const mockRes = { status: 200, data: { ok: true } };

    expect(responseHandler(mockRes)).toBe(mockRes);
  });

  test('clears stored auth on 401 for protected endpoints', async () => {
    localStorage.setItem('queueless_token', 'expired-token');
    localStorage.setItem('queueless_user', JSON.stringify({ id: 1 }));

    const errorHandler = api.interceptors.response.handlers[0].rejected;
    const err = {
      config: { url: '/api/organisations/1/analytics' },
      response: { status: 401, data: {} },
    };

    await expect(errorHandler(err)).rejects.toMatchObject({
      userMessage: 'Session expired. Please log in again.',
    });
    expect(localStorage.getItem('queueless_token')).toBeNull();
    expect(localStorage.getItem('queueless_user')).toBeNull();
  });

  test('keeps stored auth intact on 401 during login', async () => {
    localStorage.setItem('queueless_token', 'existing-token');

    const errorHandler = api.interceptors.response.handlers[0].rejected;
    const err = {
      config: { url: '/api/auth/login' },
      response: { status: 401, data: { detail: 'Invalid email or password' } },
    };

    await expect(errorHandler(err)).rejects.toMatchObject({
      userMessage: 'Invalid email or password',
    });
    expect(localStorage.getItem('queueless_token')).toBe('existing-token');
  });

  test('normalizes network errors without crashing when response is missing', async () => {
    const errorHandler = api.interceptors.response.handlers[0].rejected;
    const err = { config: { url: '/api/organisations' }, message: 'Network Error' };

    await expect(errorHandler(err)).rejects.toMatchObject({
      userMessage: 'Cannot reach the server. Check your connection or API URL.',
    });
  });

  test('formats FastAPI string details, 422 arrays, status codes, and fallbacks', () => {
    expect(getErrorMessage(null, 'Fallback')).toBe('Fallback');
    expect(
      getErrorMessage({ response: { status: 400, data: { detail: 'Queue closed' } } })
    ).toBe('Queue closed');
    expect(
      getErrorMessage({
        response: {
          status: 422,
          data: { detail: [{ msg: 'Email is required' }, {}] },
        },
      })
    ).toBe('Email is required, Validation error');
    expect(getErrorMessage({ response: { status: 403, data: {} } })).toMatch(/permission/i);
    expect(getErrorMessage({ response: { status: 404, data: {} } })).toMatch(/not found/i);
    expect(getErrorMessage({ response: { status: 500, data: {} } })).toMatch(/Server error/i);
    expect(
      getErrorMessage({ response: { status: 418, data: {} }, message: 'Teapot' })
    ).toBe('Teapot');
  });
});
