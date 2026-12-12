const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterInput(body: unknown): string | null {
  const { name, email, password } =
    typeof body === 'object' && body !== null
      ? (body as Record<string, unknown>)
      : {};

  if (typeof name !== 'string' || name.trim() === '') {
    return 'Name is required';
  }

  if (typeof email !== 'string' || !EMAIL_REGEX.test(email)) {
    return 'Valid email is required';
  }

  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters';
  }

  return null;
}
