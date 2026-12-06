import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { getErrorMessage, getErrorStatus } from './errors';

function axiosErrorWith(status: number, data: unknown) {
  const error = new AxiosError('Request failed');
  error.response = {
    status,
    data,
    statusText: '',
    headers: {},
    config: { headers: new AxiosHeaders() },
  };
  return error;
}

describe('getErrorMessage', () => {
  it('prefers the first field-level validation detail', () => {
    const err = axiosErrorWith(422, {
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: { email: ['Invalid email address'] },
      },
    });
    expect(getErrorMessage(err)).toBe('Invalid email address');
  });

  it('falls back to the API error message', () => {
    const err = axiosErrorWith(409, {
      success: false,
      error: { code: 'CONFLICT', message: 'Email already in use' },
    });
    expect(getErrorMessage(err)).toBe('Email already in use');
    expect(getErrorStatus(err)).toBe(409);
  });

  it('explains network failures', () => {
    expect(getErrorMessage(new AxiosError('Network Error'))).toMatch(/network error/i);
  });

  it('handles plain errors and unknown values', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('boom');
    expect(getErrorMessage('???', 'Fallback')).toBe('Fallback');
  });
});
