export class DeviantArtError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DeviantArtError';
  }
}

/** Error body shared by every endpoint. */
export interface ApiErrorBody {
  error: string;
  error_description: string;
  error_code?: number;
  error_details?: Record<string, string>;
}

export class ApiError extends DeviantArtError {
  readonly status: number;
  readonly path: string;
  readonly error: string;
  readonly errorCode: number | undefined;
  readonly errorDetails: Record<string, string> | undefined;

  constructor(path: string, status: number, body: ApiErrorBody | undefined) {
    super(body?.error_description ?? `Request to ${path} failed with HTTP ${status}`);
    this.name = 'ApiError';
    this.path = path;
    this.status = status;
    this.error = body?.error ?? (status === 429 ? 'rate_limited' : 'server_error');
    this.errorCode = body?.error_code;
    this.errorDetails = body?.error_details;
  }

  get isUnauthorized(): boolean {
    return this.status === 401 || this.error === 'unauthorized' || this.error === 'invalid_token';
  }

  get isRateLimited(): boolean {
    return this.status === 429 || this.error === 'user_api_threshold';
  }

  /** Message suitable for display. */
  get userMessage(): string {
    if (this.isRateLimited) return 'DeviantArt is limiting requests right now. Give it a few seconds and pull to refresh.';
    if (this.status >= 500) return 'DeviantArt is having trouble. Try again shortly.';
    return this.message;
  }
}

/** Thrown when no valid token can be produced. */
export class NotAuthenticatedError extends DeviantArtError {
  constructor(message = 'Sign in to continue') {
    super(message);
    this.name = 'NotAuthenticatedError';
  }
}

export function isApiErrorBody(value: unknown): value is ApiErrorBody {
  return typeof value === 'object' && value !== null && typeof (value as ApiErrorBody).error === 'string';
}
