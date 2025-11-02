import { config as loadEnv } from 'dotenv';

loadEnv();

const requireEnv = (key: string) => {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value.trim();
};

const parseIntEnv = (key: string, fallback: number): number => {
  const value = process.env[key];
  if (!value) {
    return fallback;
  }
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${key} must be a number, received: ${value}`);
  }
  return parsed;
};

const parseBooleanEnv = (key: string, fallback: boolean): boolean => {
  const value = process.env[key];
  if (value === undefined) {
    return fallback;
  }

  if (/^(true|1|yes)$/i.test(value.trim())) {
    return true;
  }

  if (/^(false|0|no)$/i.test(value.trim())) {
    return false;
  }

  throw new Error(`Environment variable ${key} must be a boolean, received: ${value}`);
};

export interface Coordinates {
  x: number;
  y: number;
}

export interface AppConfig {
  apiBaseUrl: string;
  username: string;
  password: string;
  scanDeviceId: string;
  displayDeviceId: string;
  plusButton: Coordinates;
  publicAccountButton: Coordinates;
  enablePublicAccountSelection: boolean;
  scanButton: Coordinates;
  confirmButton: Coordinates;
  qrPollIntervalMs: number;
  qrPollMaxAttempts: number;
}

const normalizeBaseUrl = (url: string) => {
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error(`apiBaseUrl must start with http:// or https://, received: ${trimmed}`);
  }
  return trimmed.endsWith('/') ? trimmed.slice(0, -1) : trimmed;
};

const config: AppConfig = {
  apiBaseUrl: normalizeBaseUrl(requireEnv('WERS_API_URL')),
  username: requireEnv('WERS_USERNAME'),
  password: requireEnv('WERS_PASSWORD'),
  scanDeviceId: requireEnv('SCAN_DEVICE_ID'),
  displayDeviceId: requireEnv('DISPLAY_DEVICE_ID'),
  plusButton: {
    x: parseIntEnv('PLUS_BUTTON_X', 1004),
    y: parseIntEnv('PLUS_BUTTON_Y', 104),
  },
  publicAccountButton: {
    x: parseIntEnv('PUBLIC_ACCOUNT_BUTTON_X', 534),
    y: parseIntEnv('PUBLIC_ACCOUNT_BUTTON_Y', 845),
  },
  enablePublicAccountSelection: parseBooleanEnv('ENABLE_PUBLIC_ACCOUNT_SELECTION', true),
  scanButton: {
    x: parseIntEnv('SCAN_BUTTON_X', 904),
    y: parseIntEnv('SCAN_BUTTON_Y', 584),
  },
  confirmButton: {
    x: parseIntEnv('CONFIRM_BUTTON_X', 534),
    y: parseIntEnv('CONFIRM_BUTTON_Y', 1653),
  },
  qrPollIntervalMs: parseIntEnv('QR_POLL_INTERVAL_MS', 1000),
  qrPollMaxAttempts: parseIntEnv('QR_POLL_MAX_ATTEMPTS', 60),
};

export default config;
