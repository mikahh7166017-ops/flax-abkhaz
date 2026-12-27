import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCTD-ryhkAnw9MS0YJaDB-iCCnvqkWkcN4',
  authDomain: 'flax-abkhaz.firebaseapp.com',
  projectId: 'flax-abkhaz',
  storageBucket: 'flax-abkhaz.firebasestorage.app',
  messagingSenderId: '181888888208',
  appId: '1:181888888208:web:6ee265ceaa475eb8851715',
  measurementId: 'G-7XXJSE3R9D',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
