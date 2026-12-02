export const VALIDATION_LIMITS = {
  tituloMax: 160,
  descripcionMax: 3000,
  nombreMax: 120,
  telefonoMax: 30,
  emailMax: 254,
  observacionesMax: 1500,
  imageMaxBytes: 10 * 1024 * 1024,
  videoMaxBytes: 50 * 1024 * 1024,
} as const;

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, '').slice(-10);
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  if (!email.trim()) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function validatePropertyImageFile(file: File): string | null {
  if (!file.type.startsWith('image/')) {
    return 'Solo se permiten archivos de imagen (JPG, PNG, WebP).';
  }
  if (file.size <= 0 || file.size > VALIDATION_LIMITS.imageMaxBytes) {
    return 'La fotografía debe pesar máximo 10 MB.';
  }
  return null;
}

export function validatePropertyVideoFile(file: File): string | null {
  if (!file.type.startsWith('video/')) {
    return 'El archivo debe ser un video válido (MP4, WebM).';
  }
  if (file.size <= 0 || file.size > VALIDATION_LIMITS.videoMaxBytes) {
    return 'El video no puede superar 50 MB.';
  }
  return null;
}

export function sanitizeUploadFilename(filename: string): string {
  return (
    filename
      .trim()
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/_{2,}/g, '_')
      .slice(0, 100) || 'recurso'
  );
}
