import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type AuthError,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type { UserAccount, UserRole } from '../types/domain';
import { OperationType } from '../types/firebase';
import { sanitizeString } from '../utils/validation';
import { auth, db, handleFirestoreError } from './firebase';

const SUPERADMIN_BOOTSTRAP_EMAIL = 'webdesing412@gmail.com';

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function mapAuthErrorMessage(error: unknown): string {
  const authErr = error as Partial<AuthError> | undefined;
  const code = authErr?.code ?? '';

  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'La ventana de inicio de sesión fue cerrada antes de completar el acceso.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con este correo electrónico.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/operation-not-allowed':
      return 'El inicio de sesión con correo y contraseña aún no está habilitado en Firebase Console. Usa Google o actívalo en Authentication > Sign-in method.';
    default:
      return error instanceof Error
        ? error.message
        : 'No se pudo completar la autenticación.';
  }
}

export function subscribeToAuthChanges(
  callback: (user: User | null) => void,
): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<UserAccount> {
  const credential = await signInWithPopup(auth, googleProvider);
  return syncUserAccountOnLogin(credential.user);
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<UserAccount> {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return syncUserAccountOnLogin(credential.user);
}

export async function registerWithEmail(
  nombre: string,
  email: string,
  password: string,
): Promise<UserAccount> {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(credential.user, {
    displayName: sanitizeString(nombre, 120),
  });
  return syncUserAccountOnLogin(credential.user);
}

export async function logoutUser(): Promise<void> {
  await signOut(auth);
}

const inFlightSyncs = new Map<string, Promise<UserAccount>>();

const ALLOWED_USER_KEYS = new Set([
  'uid',
  'email',
  'nombre',
  'rol',
  'activo',
  'telefono',
  'ciudad',
  'fotoUrl',
  'createdAt',
  'updatedAt',
]);

export function syncUserAccountOnLogin(user: User): Promise<UserAccount> {
  const existingPromise = inFlightSyncs.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const syncPromise = executeSyncUserAccount(user).finally(() => {
    inFlightSyncs.delete(user.uid);
  });
  inFlightSyncs.set(user.uid, syncPromise);
  return syncPromise;
}

async function executeSyncUserAccount(user: User): Promise<UserAccount> {
  const userPath = `users/${user.uid}`;
  const isBootstrapAdmin =
    user.email?.toLowerCase() === SUPERADMIN_BOOTSTRAP_EMAIL &&
    user.emailVerified;

  const userRef = doc(db, 'users', user.uid);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error: unknown) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  const safeName = sanitizeString(
    user.displayName ?? user.email?.split('@')[0] ?? 'Usuario',
    120,
  );
  const safeEmail = sanitizeString(user.email ?? 'sin-correo@local.co', 254);
  const safePhoto = user.photoURL
    ? sanitizeString(user.photoURL, 512)
    : undefined;

  try {
    if (!snap.exists()) {
      const initialRole: UserRole = isBootstrapAdmin
        ? 'superadmin'
        : 'visitante';
      await setDoc(userRef, {
        uid: user.uid,
        email: safeEmail,
        nombre: safeName,
        rol: initialRole,
        activo: true,
        telefono: '',
        ciudad: 'Bogotá D.C.',
        ...(safePhoto ? { fotoUrl: safePhoto } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (initialRole === 'superadmin') {
        await syncAsesorPublicRecord({
          uid: user.uid,
          nombre: safeName,
          cargo: 'Dirección Nacional',
          ciudad: 'Bogotá D.C.',
          whatsapp: '573001234567',
          fotoUrl: safePhoto,
          activo: true,
        });
      }

      return {
        uid: user.uid,
        email: safeEmail,
        nombre: safeName,
        rol: initialRole,
        activo: true,
        telefono: '',
        ciudad: 'Bogotá D.C.',
        fotoUrl: safePhoto,
      };
    }

    const data = snap.data();
    const hasLegacyKeys = Object.keys(data).some(
      (k) => !ALLOWED_USER_KEYS.has(k),
    );
    const missingRequired =
      typeof data.uid !== 'string' ||
      typeof data.email !== 'string' ||
      typeof data.nombre !== 'string' ||
      typeof data.rol !== 'string' ||
      typeof data.activo !== 'boolean' ||
      !data.createdAt;

    const currentRol = (data.rol as UserRole) ?? 'visitante';
    const targetRol: UserRole = isBootstrapAdmin ? 'superadmin' : currentRol;
    const activo = isBootstrapAdmin ? true : Boolean(data.activo ?? true);
    const currentNombre = sanitizeString(
      String(data.nombre ?? data.displayName ?? safeName),
      120,
    );
    const currentTelefono = sanitizeString(String(data.telefono ?? ''), 30);
    const currentCiudad = sanitizeString(
      String(data.ciudad ?? 'Bogotá D.C.'),
      80,
    );
    const finalPhoto =
      safePhoto ?? (typeof data.fotoUrl === 'string' ? data.fotoUrl : undefined);

    if (
      hasLegacyKeys ||
      missingRequired ||
      (isBootstrapAdmin && currentRol !== 'superadmin')
    ) {
      await setDoc(userRef, {
        uid: user.uid,
        email: safeEmail,
        nombre: currentNombre || safeName,
        rol: targetRol,
        activo,
        telefono: currentTelefono,
        ciudad: currentCiudad,
        ...(finalPhoto ? { fotoUrl: finalPhoto } : {}),
        createdAt: data.createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (safePhoto && data.fotoUrl !== safePhoto) {
      await updateDoc(userRef, {
        fotoUrl: safePhoto,
        updatedAt: serverTimestamp(),
      });
    }

    if (targetRol === 'superadmin') {
      await syncAsesorPublicRecord({
        uid: user.uid,
        nombre: currentNombre || safeName,
        cargo: 'Dirección Nacional',
        ciudad: currentCiudad || 'Bogotá D.C.',
        whatsapp: currentTelefono || '573001234567',
        fotoUrl: finalPhoto,
        activo,
      });
    }

    return {
      uid: user.uid,
      email: String(data.email ?? safeEmail),
      nombre: currentNombre || safeName,
      rol: targetRol,
      activo,
      telefono: currentTelefono,
      ciudad: currentCiudad,
      fotoUrl: finalPhoto,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  } catch (error: unknown) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function syncAsesorPublicRecord(params: {
  uid: string;
  nombre: string;
  cargo: string;
  ciudad: string;
  whatsapp: string;
  fotoUrl?: string;
  activo: boolean;
}): Promise<void> {
  const path = `asesores_public/${params.uid}`;
  try {
    await setDoc(doc(db, 'asesores_public', params.uid), {
      uid: params.uid,
      nombre: sanitizeString(params.nombre, 120),
      cargo: sanitizeString(params.cargo, 80),
      ciudad: sanitizeString(params.ciudad, 80),
      whatsapp: sanitizeString(params.whatsapp, 30),
      ...(params.fotoUrl ? { fotoUrl: sanitizeString(params.fotoUrl, 512) } : {}),
      activo: params.activo,
      updatedAt: serverTimestamp(),
    });
  } catch (error: unknown) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
