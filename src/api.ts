import { delay } from './utils';

interface LoginResponse {
  code: number;
  message: string;
  data: {
    access_token: string;
    token_type: string;
    expires_in: number;
  };
}

interface QrCodeResponse {
  code: number;
  message: string;
  data: {
    code: string;
    is_exists: boolean;
  };
}

const toAbsoluteUrl = (baseUrl: string, path: string) => {
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  return new URL(path, normalizedBase).toString();
};

export interface LoginResult {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

export const login = async (baseUrl: string, username: string, password: string): Promise<LoginResult> => {
  const url = toAbsoluteUrl(baseUrl, '/api/v1/wx/auth/login');
  const body = new URLSearchParams({
    grant_type: 'password',
    username,
    password,
    scope: '',
    client_id: 'string',
    client_secret: 'string',
  });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Login failed with status ${response.status}: ${errorBody}`);
  }

  const payload = (await response.json()) as LoginResponse;
  if (payload.code !== 0) {
    throw new Error(`Login API returned error code ${payload.code}: ${payload.message}`);
  }

  return {
    accessToken: payload.data.access_token,
    tokenType: payload.data.token_type,
    expiresIn: payload.data.expires_in,
  };
};

export interface QrCodeMetadata {
  codePath: string;
  imageUrl: string;
  isExists: boolean;
}

export const fetchQrCodeMetadata = async (baseUrl: string, token: string): Promise<QrCodeMetadata> => {
  const url = toAbsoluteUrl(baseUrl, '/api/v1/wx/auth/qr/code');
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`QR code creation failed with status ${response.status}: ${errorBody}`);
  }

  const payload = (await response.json()) as QrCodeResponse;
  if (payload.code !== 0) {
    throw new Error(`QR code API returned error code ${payload.code}: ${payload.message}`);
  }

  const imageUrl = toAbsoluteUrl(baseUrl, payload.data.code);

  return {
    codePath: payload.data.code,
    imageUrl,
    isExists: payload.data.is_exists,
  };
};

export const pollQrCodeImage = async (
  imageUrl: string,
  maxAttempts: number,
  intervalMs: number,
): Promise<void> => {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const response = await fetch(imageUrl, { method: 'GET' });

    if (response.ok) {
      if (response.body) {
        // No need to keep the body stream once we know it's available.
        response.body.cancel().catch(() => undefined);
      }
      return;
    }

    if (response.status !== 404) {
      const body = await response.text();
      throw new Error(
        `Unexpected status while polling QR image: ${response.status} (attempt ${attempt}). Body: ${body}`,
      );
    }

    if (attempt < maxAttempts) {
      await delay(intervalMs);
    }
  }

  throw new Error(`QR code image did not become available within ${maxAttempts} attempts.`);
};
