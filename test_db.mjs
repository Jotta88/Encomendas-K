import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc } from "firebase/firestore";

const firebaseConfig = {
  projectId: "gen-lang-client-0337337348",
  appId: "1:525095119329:web:dd0cd81c0bbd534f3c0aa0",
  apiKey: "AIzaSyDR5yQvABBxcgb34IdY1333itTYta1OKR8",
  authDomain: "gen-lang-client-0337337348.firebaseapp.com",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, "ai-studio-karolciasencomen-27890077-f994-4891-95be-0166ca1a35f8");

async function run() {
  try {
    const d = await getDoc(doc(db, "app_settings", "blocked_configs"));
    console.log("DATA_FOUND:", JSON.stringify(d.data()));
  } catch (e) {
    console.error("ERROR_FOUND:", e);
  }
}
run();
