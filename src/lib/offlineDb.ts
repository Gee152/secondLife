import { openDB, type IDBPDatabase } from 'idb';
import {
  clearSessionCryptoKey,
  decryptJson,
  encryptJson,
  type EncryptedPayload,
} from './crypto';
import type { Appointment, PelvicRecord } from '../types/clinical';

const DB_NAME = 'carol-offline-db';
const DB_VERSION = 1;

interface CarolDBSchema {
  appointments: {
    key: string;
    value: { id: string; payload: EncryptedPayload };
  };
  pelvic_records: {
    key: string;
    value: { id: string; patientId: string; payload: EncryptedPayload };
    indexes: { 'by-patient': string };
  };
}

let dbPromise: Promise<IDBPDatabase<CarolDBSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<CarolDBSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<CarolDBSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('appointments')) {
          db.createObjectStore('appointments', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('pelvic_records')) {
          const store = db.createObjectStore('pelvic_records', {
            keyPath: 'id',
          });
          store.createIndex('by-patient', 'patientId');
        }
      },
    });
  }
  return dbPromise;
}

export async function saveAppointmentsOffline(
  appointments: Appointment[]
): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('appointments', 'readwrite');
  for (const item of appointments) {
    const payload = await encryptJson(item);
    await tx.store.put({ id: item.id, payload });
  }
  await tx.done;
}

export async function loadAppointmentsOffline(): Promise<Appointment[]> {
  const db = await getDb();
  const rows = await db.getAll('appointments');
  const results: Appointment[] = [];
  for (const row of rows) {
    try {
      results.push(await decryptJson<Appointment>(row.payload));
    } catch {
      // Skip entries encrypted with an expired session key
    }
  }
  return results;
}

export async function savePelvicRecordsOffline(
  records: PelvicRecord[]
): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('pelvic_records', 'readwrite');
  for (const rec of records) {
    const payload = await encryptJson(rec);
    await tx.store.put({ id: rec.id, patientId: rec.patientId, payload });
  }
  await tx.done;
}

export async function loadPelvicRecordsOffline(
  patientId: string
): Promise<PelvicRecord[]> {
  const db = await getDb();
  const rows = await db.getAllFromIndex(
    'pelvic_records',
    'by-patient',
    patientId
  );
  const results: PelvicRecord[] = [];
  for (const row of rows) {
    try {
      results.push(await decryptJson<PelvicRecord>(row.payload));
    } catch {
      // Skip entries encrypted with an expired session key
    }
  }
  return results;
}

/**
 * LGPD: Clears all local encrypted clinical data, session key, and SW caches on logout.
 */
export async function clearAllOfflineData(): Promise<void> {
  clearSessionCryptoKey();
  const db = await getDb();
  await db.clear('appointments');
  await db.clear('pelvic_records');

  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ type: 'CLEAR_CACHE' });
  }
}
