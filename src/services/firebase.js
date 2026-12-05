import { initializeApp } from "firebase/app"
import { connectAuthEmulator, getAuth } from "firebase/auth"
import { connectFirestoreEmulator, getFirestore } from "firebase/firestore"
import { missingFirebaseWebVariables } from "../config/firebaseWebEnvironment"

const env = import.meta.env
export const missingFirebaseSetup = missingFirebaseWebVariables(env)
const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
}

const app = initializeApp(missingFirebaseSetup.length === 0 ? firebaseConfig : {
  projectId: "demo-ecommerce-intermedio", apiKey: "demo-unconfigured", authDomain: "demo-ecommerce-intermedio.firebaseapp.com"
})

export const db = getFirestore(app)

export const auth = getAuth(app)

if (env.DEV && env.VITE_USE_FIREBASE_EMULATORS === "true") {
  connectFirestoreEmulator(db, "127.0.0.1", 8080)
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true })
}
