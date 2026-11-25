import { initializeApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  projectId: "gen-lang-client-0337337348",
  appId: "1:525095119329:web:dd0cd81c0bbd534f3c0aa0",
  apiKey: "AIzaSyDR5yQvABBxcgb34IdY1333itTYta1OKR8",
  authDomain: "gen-lang-client-0337337348.firebaseapp.com",
  storageBucket: "gen-lang-client-0337337348.firebasestorage.app",
  messagingSenderId: "525095119329"
};

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(app, {
  experimentalAutoDetectLongPolling: true,
}, "ai-studio-karolciasencomen-27890077-f994-4891-95be-0166ca1a35f8");
