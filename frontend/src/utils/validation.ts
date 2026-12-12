const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[A-Za-z]{2,}$/;
const PHONE_RE = /^0(70|71|80|81|90|91)\d{8}$/;

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return 'Please enter your email address.';
  if (!EMAIL_RE.test(email)) return 'Enter a valid email address.';
  return null;
}

export function normalizePhone(value: string): string {
  let digits = value.trim().replace(/[^0-9+]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  if (digits.length === 13 && digits.startsWith('234')) digits = '0' + digits.slice(3);
  else if (digits.length === 10 && '789'.includes(digits[0])) digits = '0' + digits;
  return digits;
}

export function validatePhone(value: string): string | null {
  const digits = normalizePhone(value);
  if (!digits) return null;
  if (digits.length > 11) return 'Phone number must not be more than 11 digits.';
  if (!PHONE_RE.test(digits)) {
    return 'Enter a valid 11-digit Nigerian phone number, for example 08031234567.';
  }
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Please enter your password.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (value.length > 128) return 'Password must not be more than 128 characters.';
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}
