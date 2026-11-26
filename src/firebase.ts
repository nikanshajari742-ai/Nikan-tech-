import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { BookmarkItem, NewsArticle } from './types/news';
import { truncateText } from './utils/newsLogic';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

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
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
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

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

let profileSyncChain: Promise<void> = Promise.resolve();

export async function syncUserProfile(user: User, themePreference: 'dark' | 'light'): Promise<void> {
  const runSync = async () => {
    const profilePath = `users/${user.uid}`;
    try {
      const ref = doc(db, 'users', user.uid);
      const snap = await getDocFromServer(ref);
      const displayName = truncateText(user.displayName || 'کاربر نیکان تک', 120) || 'کاربر نیکان تک';

      if (!snap.exists()) {
        await setDoc(ref, {
          uid: user.uid,
          displayName,
          themePreference,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          displayName,
          themePreference,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  };

  profileSyncChain = profileSyncChain.catch(() => {}).then(runSync);
  return profileSyncChain;
}

export function subscribeUserBookmarks(
  userId: string,
  onData: (bookmarks: BookmarkItem[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  const path = `users/${userId}/bookmarks`;
  const q = query(collection(db, 'users', userId, 'bookmarks'), where('userId', '==', userId));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: BookmarkItem[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          const savedAtRaw = data.savedAt;
          const savedAtIso =
            savedAtRaw && typeof savedAtRaw.toDate === 'function'
              ? savedAtRaw.toDate().toISOString()
              : new Date().toISOString();

          return {
            id: String(data.id ?? d.id),
            title: String(data.title ?? ''),
            originalTitle: String(data.originalTitle ?? ''),
            summary: String(data.summary ?? ''),
            source: String(data.source ?? ''),
            category: data.category,
            url: String(data.url ?? ''),
            imageUrl: String(data.imageUrl ?? ''),
            publishedAt: String(data.publishedAt ?? ''),
            savedAt: savedAtIso,
          };
        })
        .sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    },
  );
}

const ALLOWED_CATEGORIES = new Set([
  'apple',
  'samsung',
  'google',
  'ai',
  'processors',
  'microsoft',
  'gaming-space',
]);

export async function saveBookmarkToFirestore(userId: string, article: NewsArticle): Promise<void> {
  const safeId = article.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `users/${userId}/bookmarks/${safeId}`;
  const safeCategory = ALLOWED_CATEGORIES.has(article.category) ? article.category : 'ai';
  const safeTitle = truncateText(article.title, 400) || 'خبر فناوری';
  const safeOriginalTitle = truncateText(article.originalTitle, 400);
  const safeSummary = truncateText(article.summary, 2000);
  const safeSource = truncateText(article.source, 120) || 'RSS';
  const safeUrl = truncateText(article.url, 1000) || 'https://nikantech.ir';
  const safeImageUrl = truncateText(article.imageUrl, 1000);
  const safePublishedAt = truncateText(article.publishedAt, 64) || new Date().toISOString();

  try {
    const ref = doc(db, 'users', userId, 'bookmarks', safeId);
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        title: safeTitle,
        originalTitle: safeOriginalTitle,
        summary: safeSummary,
        imageUrl: safeImageUrl,
        savedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        userId,
        title: safeTitle,
        originalTitle: safeOriginalTitle,
        summary: safeSummary,
        source: safeSource,
        category: safeCategory,
        url: safeUrl,
        imageUrl: safeImageUrl,
        publishedAt: safePublishedAt,
        savedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeBookmarkFromFirestore(userId: string, bookmarkId: string): Promise<void> {
  const safeId = bookmarkId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `users/${userId}/bookmarks/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'bookmarks', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
