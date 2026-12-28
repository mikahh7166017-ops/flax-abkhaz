import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'ВАШ_API_KEY',
  authDomain: 'ВАШ_PROJECT.firebaseapp.com',
  projectId: 'ВАШ_PROJECT_ID',
  storageBucket: 'ВАШ_PROJECT.appspot.com',
  messagingSenderId: 'ВАШ_SENDER_ID',
  appId: 'ВАШ_APP_ID',
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
