import 'dotenv/config';
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const projectId = process.env.FIREBASE_PROJECT_ID;

if (!projectId) {
  throw new Error('Missing FIREBASE_PROJECT_ID environment variable');
}

const firebaseApp = initializeApp({
  credential: applicationDefault(),
  projectId,
});

export const firebaseAuth = getAuth(firebaseApp);