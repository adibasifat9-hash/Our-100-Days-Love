import { FirebaseApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import {
  Database,
  get,
  getDatabase,
  limitToLast,
  orderByChild,
  push,
  query as rtdbQuery,
  ref as rtdbRef,
  remove as rtdbRemove,
  set as rtdbSet,
} from 'firebase/database';
import {
  Firestore,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';

export interface ReplyMessage {
  id: string;
  sender: string;
  text: string;
  createdAt: string;
  createdAtMs: number;
  synced?: boolean;
  firestoreId?: string;
  rtdbKey?: string;
}

// User-provided Firebase web app configuration (with optional VITE_FIREBASE_* env overrides)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAS7s8FSF0LyzrfPMZsfuvaUcPpEVlym24',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'days-f2b72.firebaseapp.com',
  databaseURL:
    import.meta.env.VITE_FIREBASE_DATABASE_URL ||
    'https://days-f2b72-default-rtdb.firebaseio.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'days-f2b72',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'days-f2b72.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '884111682952',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:884111682952:web:58b40d7e05cc61521c5e3d',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-TK1EB6JMBP',
};

const databaseId = import.meta.env.VITE_FIREBASE_DATABASE_ID || '';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId
);

let cachedApp: FirebaseApp | null = null;
let cachedDb: Firestore | null = null;
let cachedRtdb: Database | null = null;
let analyticsInitStarted = false;

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured) return null;
  if (cachedApp) return cachedApp;
  cachedApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  return cachedApp;
}

export function initFirebaseAnalytics(): void {
  if (analyticsInitStarted || typeof window === 'undefined') return;
  const app = getFirebaseApp();
  if (!app) return;
  analyticsInitStarted = true;
  window.setTimeout(() => {
    void isAnalyticsSupported()
      .then((supported) => {
        if (supported) {
          getAnalytics(app);
        }
      })
      .catch(() => {
        // Ignore analytics init failures (e.g. ad blockers or restricted browsers)
      });
  }, 2000);
}

function getDb(): Firestore | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (cachedDb) return cachedDb;
  cachedDb = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  return cachedDb;
}

function getRtdb(): Database | null {
  const app = getFirebaseApp();
  if (!app || !firebaseConfig.databaseURL) return null;
  if (cachedRtdb) return cachedRtdb;
  cachedRtdb = getDatabase(app, firebaseConfig.databaseURL);
  return cachedRtdb;
}

export interface SaveReplyResult {
  id: string;
  firestoreId?: string;
  rtdbKey?: string;
}

export async function saveReplyToFirebase(
  sender: string,
  text: string,
  createdAt: string,
  createdAtMs: number
): Promise<SaveReplyResult | null> {
  const safeSender = sender.trim().slice(0, 28) || 'আদিবা';
  const safeText = text.trim().slice(0, 10000);
  if (!safeText) return null;

  const payload = {
    sender: safeSender,
    text: safeText,
    createdAt: createdAt.slice(0, 64),
    createdAtMs: Math.round(createdAtMs),
    source: 'web' as const,
  };

  const db = getDb();
  const rtdb = getRtdb();

  const tasks: [Promise<string> | null, Promise<string> | null] = [
    rtdb
      ? (async () => {
          const newRef = push(rtdbRef(rtdb, 'replies'));
          await rtdbSet(newRef, payload);
          return newRef.key || '';
        })()
      : null,
    db
      ? (async () => {
          const docRef = await addDoc(collection(db, 'replies'), payload);
          return docRef.id;
        })()
      : null,
  ];

  const [rtdbRes, fsRes] = await Promise.allSettled([
    tasks[0] ?? Promise.reject(new Error('rtdb_disabled')),
    tasks[1] ?? Promise.reject(new Error('fs_disabled')),
  ]);

  const rtdbKey =
    rtdbRes.status === 'fulfilled' && rtdbRes.value ? rtdbRes.value : undefined;
  const firestoreId =
    fsRes.status === 'fulfilled' && fsRes.value ? fsRes.value : undefined;

  if (!rtdbKey && !firestoreId) {
    return null;
  }

  return {
    id: rtdbKey || firestoreId || `${createdAtMs}`,
    rtdbKey,
    firestoreId,
  };
}

export async function fetchRepliesFromFirebase(): Promise<ReplyMessage[]> {
  const db = getDb();
  const rtdb = getRtdb();

  const [rtdbRes, fsRes] = await Promise.allSettled([
    rtdb
      ? get(rtdbQuery(rtdbRef(rtdb, 'replies'), orderByChild('createdAtMs'), limitToLast(100)))
      : Promise.reject(new Error('rtdb_disabled')),
    db
      ? getDocs(query(collection(db, 'replies'), orderBy('createdAtMs', 'desc'), limit(100)))
      : Promise.reject(new Error('fs_disabled')),
  ]);

  const bySignature = new Map<string, ReplyMessage>();

  if (fsRes.status === 'fulfilled') {
    fsRes.value.docs.forEach((snap) => {
      const data = snap.data();
      const sender = typeof data.sender === 'string' ? data.sender : 'আদিবা';
      const text = typeof data.text === 'string' ? data.text : '';
      const createdAt = typeof data.createdAt === 'string' ? data.createdAt : '';
      const createdAtMs = typeof data.createdAtMs === 'number' ? data.createdAtMs : 0;
      const sig = `${createdAtMs}|${sender}|${text}`;
      bySignature.set(sig, {
        id: snap.id,
        sender,
        text,
        createdAt,
        createdAtMs,
        synced: true,
        firestoreId: snap.id,
      });
    });
  }

  if (rtdbRes.status === 'fulfilled' && rtdbRes.value.exists()) {
    const val = rtdbRes.value.val() as Record<string, Record<string, unknown>>;
    Object.entries(val).forEach(([key, data]) => {
      if (!data || typeof data !== 'object') return;
      const sender = typeof data.sender === 'string' ? data.sender : 'আদিবা';
      const text = typeof data.text === 'string' ? data.text : '';
      const createdAt = typeof data.createdAt === 'string' ? data.createdAt : '';
      const createdAtMs = typeof data.createdAtMs === 'number' ? data.createdAtMs : 0;
      const sig = `${createdAtMs}|${sender}|${text}`;
      const existing = bySignature.get(sig);
      if (existing) {
        existing.rtdbKey = key;
      } else {
        bySignature.set(sig, {
          id: key,
          sender,
          text,
          createdAt,
          createdAtMs,
          synced: true,
          rtdbKey: key,
        });
      }
    });
  }

  return Array.from(bySignature.values()).sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );
}

export async function deleteReplyFromFirebase(
  reply: Pick<ReplyMessage, 'id' | 'firestoreId' | 'rtdbKey'>
): Promise<boolean> {
  const db = getDb();
  const rtdb = getRtdb();
  const deletes: Promise<unknown>[] = [];

  if (rtdb && reply.rtdbKey) {
    deletes.push(rtdbRemove(rtdbRef(rtdb, `replies/${reply.rtdbKey}`)));
  }
  if (db && reply.firestoreId) {
    deletes.push(deleteDoc(doc(db, 'replies', reply.firestoreId)));
  } else if (db && !reply.rtdbKey && reply.id) {
    deletes.push(deleteDoc(doc(db, 'replies', reply.id)));
  }

  if (deletes.length === 0) return false;
  const results = await Promise.allSettled(deletes);
  return results.some((r) => r.status === 'fulfilled');
}
