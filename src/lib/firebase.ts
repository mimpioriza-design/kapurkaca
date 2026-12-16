import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  getAuth,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on /test/connection still proves live connectivity to Firestore server
    return true;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

/**
 * Menyimpan snapshot aman sekolah ke Firestore ketika pengguna sudah masuk dengan Google.
 * Mematuhi batas payload dan aturan validasi firestore.rules.
 */
export async function syncSchoolSnapshotToCloud(
  schoolId: string,
  payload: {
    schoolName: string;
    institutionLine: string;
    npsn: string;
    stateSnapshot: Record<string, unknown>;
  }
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  const safeSchoolId = schoolId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `schools/${safeSchoolId}`;
  const schoolRef = doc(db, 'schools', safeSchoolId);

  try {
    const snap = await getDoc(schoolRef);
    const trimmedName = (payload.schoolName || 'Sekolah').trim().slice(0, 160);
    const trimmedInst = (payload.institutionLine || '').trim().slice(0, 180);
    const trimmedNpsn = (payload.npsn || '').trim().slice(0, 32);

    if (!snap.exists()) {
      await setDoc(schoolRef, {
        schoolId: safeSchoolId,
        ownerId: user.uid,
        schoolName: trimmedName.length >= 2 ? trimmedName : 'Sekolah',
        institutionLine: trimmedInst,
        npsn: trimmedNpsn,
        status: 'active',
        stateSnapshot: payload.stateSnapshot,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        schoolRef,
        {
          schoolId: safeSchoolId,
          ownerId: snap.data().ownerId || user.uid,
          schoolName: trimmedName.length >= 2 ? trimmedName : 'Sekolah',
          institutionLine: trimmedInst,
          npsn: trimmedNpsn,
          status: 'active',
          stateSnapshot: payload.stateSnapshot,
          createdAt: snap.data().createdAt || serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadSchoolSnapshotFromCloud(
  schoolId: string
): Promise<Record<string, unknown> | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const safeSchoolId = schoolId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const path = `schools/${safeSchoolId}`;
  try {
    const snap = await getDoc(doc(db, 'schools', safeSchoolId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return (data.stateSnapshot as Record<string, unknown>) ?? null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}
