"use client";

import { db as firestoreDB } from './firebase';
import { collection, doc, onSnapshot, setDoc, deleteDoc, writeBatch, serverTimestamp } from 'firebase/firestore';
import type { Task } from '@/types';

const DB_NAME = 'TareasPWA';
const DB_VERSION = 1;
const TASK_STORE = 'tasks';
const SYNC_STORE = 'sync-queue';

let db: IDBDatabase;

export const initDB = (): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    if (db) return resolve(true);

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const dbInstance = (event.target as IDBOpenDBRequest).result;
      if (!dbInstance.objectStoreNames.contains(TASK_STORE)) {
        dbInstance.createObjectStore(TASK_STORE, { keyPath: 'id' });
      }
      if (!dbInstance.objectStoreNames.contains(SYNC_STORE)) {
        dbInstance.createObjectStore(SYNC_STORE, { autoIncrement: true });
      }
    };

    request.onsuccess = (event) => {
      db = (event.target as IDBOpenDBRequest).result;
      resolve(true);
    };

    request.onerror = (event) => {
      console.error('IndexedDB error:', (event.target as IDBOpenDBRequest).error);
      reject(false);
    };
  });
};

const getStore = (storeName: string, mode: IDBTransactionMode) => {
  const tx = db.transaction(storeName, mode);
  return tx.objectStore(storeName);
};

// Remove undefined values from an object
const cleanupObject = (obj: any) => {
    const newObj: any = {};
    for (const key in obj) {
        if (obj[key] !== undefined) {
            newObj[key] = obj[key];
        }
    }
    return newObj;
}

// Local DB operations
const getLocalTasks = (): Promise<Task[]> => {
    return new Promise((resolve) => {
        const store = getStore(TASK_STORE, 'readonly');
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result);
    });
};

const saveLocalTasks = (tasks: Task[]): Promise<void> => {
    return new Promise((resolve, reject) => {
        const store = getStore(TASK_STORE, 'readwrite');
        const clearRequest = store.clear();
        clearRequest.onsuccess = () => {
            tasks.forEach(task => store.put(task));
            resolve();
        };
        clearRequest.onerror = (e) => reject((e.target as IDBRequest).error);
    });
}

// Sync operations
const addToSyncQueue = (operation: { type: 'add' | 'update' | 'delete', payload: Task | string }) => {
    const store = getStore(SYNC_STORE, 'readwrite');
    store.add(operation);
}

export const syncPendingTasks = async (): Promise<boolean> => {
    if(!db) await initDB();
    const store = getStore(SYNC_STORE, 'readwrite');
    const request = store.getAll();
    return new Promise(resolve => {
        request.onsuccess = async () => {
            const pendingOps = request.result;
            if (pendingOps.length === 0) return resolve(false);

            const batch = writeBatch(firestoreDB);
            for (const op of pendingOps) {
                if (op.type === 'add' || op.type === 'update') {
                    const task = op.payload as Task;
                    const docRef = doc(firestoreDB, TASK_STORE, task.id);
                    const { id, ...taskData } = task;
                    const cleanedTask = cleanupObject({ ...taskData, isPendingSync: false });
                    batch.set(docRef, cleanedTask);
                } else if (op.type === 'delete') {
                    const taskId = op.payload as string;
                    const docRef = doc(firestoreDB, TASK_STORE, taskId);
                    batch.delete(docRef);
                }
            }
            await batch.commit();
            store.clear();
            resolve(true);
        }
    })
};


// Main data functions
export const getTasks = async (isOnline: boolean, onUpdate: (tasks: Task[]) => void) => {
  const localTasks = await getLocalTasks();
  onUpdate(localTasks);
  
  if (isOnline) {
    const tasksCol = collection(firestoreDB, TASK_STORE);
    onSnapshot(tasksCol, async (snapshot) => {
      const firestoreTasks: Task[] = snapshot.docs.map(d => ({...d.data(), id: d.id } as Task));
      await saveLocalTasks(firestoreTasks);
      onUpdate(firestoreTasks);
    });
  }
};


export const addTask = async (task: Omit<Task, 'id'>, isOnline: boolean): Promise<Task> => {
  const id = `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const newTask: Task = { ...task, id, isPendingSync: !isOnline };

  const store = getStore(TASK_STORE, 'readwrite');
  store.put(newTask);

  if (isOnline) {
    const cleanedTask = cleanupObject({ ...task, createdAt: serverTimestamp() });
    await setDoc(doc(firestoreDB, TASK_STORE, id), cleanedTask);
    newTask.isPendingSync = false;
    getStore(TASK_STORE, 'readwrite').put(newTask);
  } else {
    addToSyncQueue({ type: 'add', payload: newTask });
  }

  return newTask;
};

export const updateTask = async (task: Task, isOnline: boolean): Promise<void> => {
  task.isPendingSync = !isOnline;
  const store = getStore(TASK_STORE, 'readwrite');
  store.put(task);

  if (isOnline) {
    const docRef = doc(firestoreDB, TASK_STORE, task.id);
    const { id, ...taskData } = task;
    const cleanedTask = cleanupObject(taskData);
    await setDoc(docRef, cleanedTask, { merge: true });
    task.isPendingSync = false;
    getStore(TASK_STORE, 'readwrite').put(task);
  } else {
    addToSyncQueue({ type: 'update', payload: task });
  }
};

export const deleteTask = async (id: string, isOnline: boolean): Promise<void> => {
  const store = getStore(TASK_STORE, 'readwrite');
  store.delete(id);

  if (isOnline) {
    await deleteDoc(doc(firestoreDB, TASK_STORE, id));
  } else {
    addToSyncQueue({ type: 'delete', payload: id });
  }
};