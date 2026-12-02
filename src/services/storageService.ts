import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type StorageError,
} from 'firebase/storage';
import { sanitizeUploadFilename } from '../utils/validation';
import { storage } from './firebase';

// Evita que el SDK espere 10 minutos reintentando si Storage no está activado o CORS bloquea la subida.
storage.maxUploadRetryTime = 10000;
storage.maxOperationRetryTime = 10000;

const STALL_TIMEOUT_MS = 12000;

export interface CloudinaryOptions {
  cloudName?: string;
  uploadPreset?: string;
}

function mapStorageError(error: unknown): string {
  const err = error as Partial<StorageError> | undefined;
  const code = err?.code ?? '';
  if (code === 'storage/unauthorized') {
    return 'Permisos insuficientes en Firebase Storage. Publica storage.rules, configura Cloudinary gratuito en Configuración, o pega directamente una URL pública.';
  }
  if (code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
    return 'Firebase Storage no está activado. Puedes configurar Cloudinary (gratis sin tarjeta) en Configuración o pegar directamente una URL de imagen.';
  }
  if (code === 'storage/retry-limit-exceeded' || code === 'storage/canceled') {
    return 'Firebase Storage no respondió (requiere plan Blaze o reglas publicadas). Configura Cloudinary gratuito sin tarjeta en Configuración o pega una URL de imagen.';
  }
  return error instanceof Error
    ? error.message
    : 'Error al subir el archivo.';
}

async function uploadToCloudinary(
  file: File,
  cloudName: string,
  uploadPreset: string,
  resourceType: 'image' | 'video',
  onProgress: (percent: number) => void,
): Promise<string> {
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudName.trim(),
  )}/${resourceType}/upload`;

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset.trim());

  onProgress(25);
  const response = await fetch(endpoint, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let detail = '';
    try {
      const errJson = (await response.json()) as {
        error?: { message?: string };
      };
      detail = errJson.error?.message ?? '';
    } catch {
      detail = '';
    }
    throw new Error(
      `Error al subir a Cloudinary${detail ? `: ${detail}` : '. Verifica Cloud Name y Upload Preset (Unsigned).'}`
    );
  }

  onProgress(100);
  const data = (await response.json()) as { secure_url?: string; url?: string };
  const secureUrl = data.secure_url ?? data.url;
  if (!secureUrl) {
    throw new Error('Cloudinary no devolvió la URL de la imagen.');
  }
  return secureUrl;
}

function runResumableUpload(
  storagePath: string,
  file: File,
  fallbackMime: string,
  onProgress: (percent: number) => void,
): Promise<string> {
  const storageRef = ref(storage, storagePath);

  return new Promise<string>((resolve, reject) => {
    let settled = false;
    let lastBytes = 0;

    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || fallbackMime,
    });

    const stallTimer = window.setTimeout(() => {
      if (!settled && lastBytes === 0) {
        settled = true;
        task.cancel();
        reject(
          new Error(
            'Firebase Storage no respondió. Puedes usar Cloudinary gratis sin tarjeta (en Configuración) o pegar directamente la URL de la imagen.',
          ),
        );
      }
    }, STALL_TIMEOUT_MS);

    task.on(
      'state_changed',
      (snap) => {
        lastBytes = snap.bytesTransferred;
        if (snap.bytesTransferred > 0) {
          window.clearTimeout(stallTimer);
        }
        if (snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => {
        window.clearTimeout(stallTimer);
        if (settled) return;
        settled = true;
        reject(new Error(mapStorageError(error)));
      },
      () => {
        window.clearTimeout(stallTimer);
        if (settled) return;
        getDownloadURL(task.snapshot.ref)
          .then((url) => {
            settled = true;
            resolve(url);
          })
          .catch((e: unknown) => {
            settled = true;
            reject(new Error(mapStorageError(e)));
          });
      },
    );
  });
}

export async function uploadPropertyMedia(
  propiedadId: string,
  file: File,
  onProgress: (percent: number) => void,
  cloudinary?: CloudinaryOptions,
): Promise<{ url: string; storagePath: string }> {
  const cloudName = cloudinary?.cloudName?.trim();
  const uploadPreset = cloudinary?.uploadPreset?.trim();

  if (cloudName && uploadPreset) {
    const resourceType = file.type.startsWith('video/') ? 'video' : 'image';
    const url = await uploadToCloudinary(
      file,
      cloudName,
      uploadPreset,
      resourceType,
      onProgress,
    );
    return { url, storagePath: '' };
  }

  const safeName = sanitizeUploadFilename(file.name);
  const storagePath = `propiedades/${propiedadId}/${Date.now()}_${safeName}`;
  const url = await runResumableUpload(
    storagePath,
    file,
    'image/jpeg',
    onProgress,
  );
  return { url, storagePath };
}

export async function uploadCompanyLogo(
  file: File,
  cloudinary?: CloudinaryOptions,
): Promise<string> {
  const cloudName = cloudinary?.cloudName?.trim();
  const uploadPreset = cloudinary?.uploadPreset?.trim();

  if (cloudName && uploadPreset) {
    return uploadToCloudinary(
      file,
      cloudName,
      uploadPreset,
      'image',
      () => {},
    );
  }

  const safeName = sanitizeUploadFilename(file.name);
  const storagePath = `empresa/${Date.now()}_${safeName}`;
  return runResumableUpload(storagePath, file, 'image/png', () => {});
}

export async function deleteStorageAsset(storagePath: string): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch (error: unknown) {
    const err = error as Partial<StorageError> | undefined;
    if (err?.code !== 'storage/object-not-found') {
      throw new Error(mapStorageError(error));
    }
  }
}
