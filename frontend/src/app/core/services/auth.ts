import { Service, inject, signal } from '@angular/core';
import type { User } from 'firebase/auth';
import { FIREBASE_AUTH } from '../config/firebase';

@Service()
export class Auth {
  private readonly firebase = inject(FIREBASE_AUTH);

  private readonly currentUser = signal<User | null>(null);
  readonly user = this.currentUser.asReadonly();

  constructor() {
    this.firebase.onAuthStateChanged(this.firebase.auth, (user) => {
      this.currentUser.set(user);
    });
  }

  register(email: string, password: string) {
    return this.firebase.createUserWithEmailAndPassword(this.firebase.auth, email, password);
  }

  login(email: string, password: string) {
    return this.firebase.signInWithEmailAndPassword(this.firebase.auth, email, password);
  }

  loginWithGoogle() {
    return this.firebase.signInWithPopup(
      this.firebase.auth,
      new this.firebase.GoogleAuthProvider(),
    );
  }

  logout() {
    return this.firebase.signOut(this.firebase.auth);
  }

  async getAuthenticatedUser(): Promise<User | null> {
    await this.firebase.auth.authStateReady();

    return this.firebase.auth.currentUser;
  }

  async getIdToken(): Promise<string | null> {
    await this.firebase.auth.authStateReady();

    return this.firebase.auth.currentUser ? this.firebase.auth.currentUser.getIdToken() : null;
  }
}
