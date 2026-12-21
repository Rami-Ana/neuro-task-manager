import { InjectionToken } from '@angular/core';
import { initializeApp } from 'firebase/app';

import {
  getAuth,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

import { environment } from '../../../environments/environment';

function createFirebaseDependencies() {
  const firebaseApp = initializeApp(environment.firebase);

  return {
    auth: getAuth(firebaseApp),
    createUserWithEmailAndPassword,
    GoogleAuthProvider,
    onAuthStateChanged,
    signInWithEmailAndPassword,
    signInWithPopup,
    signOut,
  };
}

export const FIREBASE_AUTH = new InjectionToken<
  ReturnType<typeof createFirebaseDependencies>
>('Firebase Auth dependencies', {
  providedIn: 'root',
  factory: createFirebaseDependencies,
});