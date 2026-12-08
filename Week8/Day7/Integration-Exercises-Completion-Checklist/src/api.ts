export interface ApiErrorOptions {
  code: string;
  status?: number;
  requestId?: string | null;
}

export class ApiError extends Error {
  code: string;
  status: number;
  requestId: string | null;

  constructor(message: string, { code, status = 0, requestId = null }: ApiErrorOptions) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
  }
}

export interface RequestJsonOptions {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
}

export async function requestJson<T = Record<string, unknown>>(
  path: string,
  { method = 'GET', body, signal }: RequestJsonOptions = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, {
      method,
      signal,
      headers: {
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw error;
    }

    throw new ApiError('Could not connect to the application.', {
      code: 'NETWORK_ERROR',
    });
  }

  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;

  const requestId =
    (typeof data?.request_id === 'string' ? data.request_id : null) ||
    response.headers.get('X-Request-ID');

  if (!response.ok) {
    const errObj =
      typeof data?.error === 'object' && data.error !== null
        ? (data.error as Record<string, unknown>)
        : null;

    throw new ApiError(
      typeof errObj?.message === 'string' ? errObj.message : 'The request failed.',
      {
        code: typeof errObj?.code === 'string' ? errObj.code : 'REQUEST_FAILED',
        status: response.status,
        requestId,
      },
    );
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ApiError('The application returned an unexpected response.', {
      code: 'INVALID_RESPONSE',
      status: response.status,
      requestId,
    });
  }

  return data as T;
}
