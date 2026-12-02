import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
  type StorageError,
} from 'firebase/storage';
import { sanitizeUploadFilename } from '../utils/validation';
import { storage } from './firebase';

function mapStorageError(error: unknown): string {
  const err = error as Partial<StorageError> | undefined;
  const code = err?.code ?? '';
  if (code === 'storage/unauthorized') {
    return 'Permisos insuficientes en Firebase Storage. Despliega storage.rules en tu consola de Firebase.';
  }
  if (code === 'storage/bucket-not-found') {
    return 'Bucket de Firebase Storage no encontrado.';
  }
  return error instanceof Error
    ? error.message
    : 'Error al subir el archivo a Firebase Storage.';
}

export async function uploadPropertyMedia(
  propiedadId: string,
  file: File,
  onProgress: (percent: number) => void,
): Promise<{ url: string; storagePath: string }> {
  const safeName = sanitizeUploadFilename(file.name);
  const storagePath = `propiedades/${propiedadId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  const url = await new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'image/jpeg',
    });

    task.on(
      'state_changed',
      (snap) => {
        if (snap.totalBytes > 0) {
          onProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100));
        }
      },
      (error) => reject(new Error(mapStorageError(error))),
      () => {
        getDownloadURL(task.snapshot.ref)
          .then(resolve)
          .catch((e: unknown) => reject(new Error(mapStorageError(e))));
      },
    );
  });

  return { url, storagePath };
}

export async function uploadCompanyLogo(file: File): Promise<string> {
  const safeName = sanitizeUploadFilename(file.name);
  const storagePath = `empresa/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise<string>((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'image/png',
    });
    task.on(
      'state_changed',
      () => {},
      (error) => reject(new Error(mapStorageError(error))),
      () => {
        getDownloadURL(task.snapshot.ref)
          .then(resolve)
          .catch((e: unknown) => reject(new Error(mapStorageError(e))));
      },
    );
  });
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
