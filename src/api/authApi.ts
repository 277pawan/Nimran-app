import * as SecureStore from 'expo-secure-store';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? 'http://localhost:5000';

export type LoginResponse = {
  message: string;
  token: string;
  user: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function post(path: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  const url = `${API_BASE_URL}/api/auth/${path}`;
  const startedAt = Date.now();
  if (__DEV__) {
    console.info(`[API] POST ${url}`);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (error) {
    if (__DEV__) {
      console.error(`[API] POST ${url} failed after ${Date.now() - startedAt} ms`, error);
    }
    if (error instanceof TypeError) {
      throw new Error(
        `Could not reach the Nimra API at ${API_BASE_URL}. Make sure it is running and reachable from this device; on a physical phone, localhost refers to the phone itself.`,
      );
    }
    throw error;
  }
  if (__DEV__) {
    console.info(`[API] POST ${url} -> ${response.status} (${Date.now() - startedAt} ms)`);
  }

  const data: unknown = await response.json();
  if (!response.ok) {
    if (response.status === 403 && path === 'login') {
      throw new Error('Your account is awaiting admin approval. Please try again after it has been approved.');
    }
    const apiError = isRecord(data) ? data : {};
    throw new Error(
      (typeof apiError.message === 'string' && apiError.message)
      || (typeof apiError.error === 'string' && apiError.error)
      || `The request failed with status ${response.status}.`,
    );
  }
  if (!isRecord(data)) {
    throw new Error('The API returned an invalid JSON response.');
  }
  return data;
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await post('login', { email, password });
  if (
    typeof response.message !== 'string'
    || typeof response.token !== 'string'
    || !response.token
    || !isRecord(response.user)
  ) {
    throw new Error('The login response did not include a valid token and user.');
  }
  return { message: response.message, token: response.token, user: response.user };
}

export async function requestEmailVerification(email: string): Promise<void> {
  await post('send-email-verification-otp', { email });
}

export async function verifyEmailOtp(email: string, otp: string) {
  const response = await post('verify-email-otp', { email, otp });
  if (typeof response.email_verification_token !== 'string' || !response.email_verification_token) {
    throw new Error('Email verification succeeded but no registration token was returned.');
  }
  return response.email_verification_token;
}

export function registerEmployee(input: {
  fullName: string;
  email: string;
  emailVerificationToken: string;
  password: string;
  phoneNumber: string;
  employeeId: string;
  designation: string;
  branch: string;
  department: string;
  experience: string;
}) {
  const body: Record<string, unknown> = {
    full_name: input.fullName,
    email: input.email,
    email_verification_token: input.emailVerificationToken,
    password: input.password,
    role: 'employee',
  };
  if (input.phoneNumber) body.phone_number = input.phoneNumber;
  if (input.employeeId) body.employee_id = input.employeeId;
  if (input.designation) body.designation = input.designation;
  if (input.branch) body.branch = input.branch;
  if (input.department) body.department = input.department;
  if (input.experience) body.experience = Number(input.experience);
  return post('signup', body).then(() => undefined);
}

export async function requestPasswordReset(email: string): Promise<void> {
  await post('forgot-password', { email });
}

export async function verifyResetOtp(email: string, otp: string) {
  const response = await post('verify-reset-otp', { email, otp });
  if (typeof response.reset_token !== 'string' || !response.reset_token) {
    throw new Error('Reset code was verified but no password-reset token was returned.');
  }
  return response.reset_token;
}

export function resetPassword(
  email: string,
  resetToken: string,
  newPassword: string,
  confirmPassword: string,
): Promise<void> {
  return post('reset-password', {
    email,
    reset_token: resetToken,
    new_password: newPassword,
    confirm_password: confirmPassword,
  }).then(() => undefined);
}

export function storeAuthToken(token: string) {
  return SecureStore.setItemAsync('nimra_auth_token', token);
}

export function removeAuthToken() {
  return SecureStore.deleteItemAsync('nimra_auth_token');
}

export function getAuthToken() {
  return SecureStore.getItemAsync('nimra_auth_token');
}
