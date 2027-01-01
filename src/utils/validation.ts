export function isValidEmail(email: string) {
  const trimmed = email.trim();
  const parts = trimmed.split("@");
  if (parts.length !== 2 || trimmed.length > 254) return false;
  const [local, domain] = parts;
  if (
    !local ||
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local)
  ) {
    return false;
  }
  const labels = domain.split(".");
  const topLevelDomain = labels[labels.length - 1] ?? "";
  return (
    labels.length > 1 &&
    labels.every(
      (label) =>
        label.length > 0 &&
        label.length <= 63 &&
        /^[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?$/i.test(label),
    ) &&
    topLevelDomain.length >= 2 &&
    /[A-Z]/i.test(topLevelDomain)
  );
}

export function isValidIndianMobileNumber(phoneNumber: string) {
  return /^[6-9]\d{9}$/.test(phoneNumber);
}

export function sanitizeIndianMobileInput(value: string) {
  return value.replace(/\D/g, "").slice(0, 10);
}

export function normalizeIndianMobileNumber(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits.length === 10 ? digits : "";
}

export function formatIsoDateInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 4) return digits;
  if (digits.length <= 6) {
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }
  return `${digits.slice(0, 4)}-${digits.slice(4, 6)}-${digits.slice(6)}`;
}

export function isValidIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}
