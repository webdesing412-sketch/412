export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface ProviderAuthSummary {
  providerId: string | null;
  displayName: string | null;
  email: string | null;
  photoUrl: string | null;
}

export interface FirestoreAuthInfo {
  userId: string | null | undefined;
  email: string | null | undefined;
  emailVerified: boolean | null | undefined;
  isAnonymous: boolean | null | undefined;
  tenantId: string | null | undefined;
  providerInfo: ProviderAuthSummary[];
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: FirestoreAuthInfo;
}

export interface FirebaseAppletConfig {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
  storageBucket: string;
  messagingSenderId: string;
  measurementId: string;
  oAuthClientId: string;
  recaptchaSiteKey: string;
}
