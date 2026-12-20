import { Service, signal } from '@angular/core';
import { createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth } from '../config/firebase';

@Service()

export class Auth {
    private readonly currentUser = signal<User | null>(null);
    readonly user = this.currentUser.asReadonly();

    constructor() {
        onAuthStateChanged(auth, (user) => {
            this.currentUser.set(user);
        });
    }

    register(email: string, password: string) {
        return createUserWithEmailAndPassword(auth, email, password);
    }

    login(email: string, password: string) {
        return signInWithEmailAndPassword(auth, email, password);
    }

    loginWithGoogle() {
        return signInWithPopup(auth, new GoogleAuthProvider());
    }

    logout() {
        return signOut(auth);
    }

    async getIdToken(): Promise<string | null> {
        await auth.authStateReady();

        return auth.currentUser
            ? auth.currentUser.getIdToken()
            : null;
    }
}
