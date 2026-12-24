import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { browserLocalPersistence, inMemoryPersistence } from '@firebase/auth';
import {
  getReactNativePersistence,
  initializeAuth,
  getAuth,
} from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { logActiveEmulators } from '@utils/logEmu';
import { Platform } from 'react-native';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

// Initialize Firebase
const appInitialized = getApps().length > 0;
const app = appInitialized ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore();

// Connect Emulators
const useEmulatorEnv = process.env.EXPO_PUBLIC_USE_EMULATOR === 'true';
const emulatorHost = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
const emulatorPort = 8086;

if (useEmulatorEnv && !(global as any)._firestoreEmulatorConnected) {
  connectFirestoreEmulator(db, emulatorHost, emulatorPort);

  // Avoid multiple connections
  (global as any)._firestoreEmulatorConnected = true;

  console.log(
    `>> Connected to Firestore Emulator at ${emulatorHost}:${emulatorPort}`,
  );
  logActiveEmulators(emulatorHost);
} else if (!useEmulatorEnv) {
  console.log('>> NOT USING FIREBASE EMULATORS');
}

// EXPORT SERVICES
// -- Initialize Analytics if supported in environment
if (process.env.NODE_ENV !== 'test') {
  isSupported().then(supported => {
    if (supported) {
      console.log('>> Firebase Analytics supported, initializing..');
      getAnalytics(app);
    } else {
      console.log('>> Firebase Analytics not supported in this environment');
    }
  });
}

// -- Initialize Auth
const auth = (() => {
  // Setup persistence RN or Web platforms
  let persistence;
  if (process.env.NODE_ENV === 'test') {
    persistence = inMemoryPersistence;
  } else if (Platform.OS === 'web') {
    persistence = browserLocalPersistence;
  } else {
    persistence = getReactNativePersistence(ReactNativeAsyncStorage);
  }

  if (appInitialized) {
    try {
      return getAuth(app); /* Get existing instance */
    } catch (e) {
      console.log('>> Error getting existing auth instance: ', e);
      return initializeAuth(app, { persistence });
    }
  }
  // Fallback for standard initialization
  return initializeAuth(app, { persistence });
})();

export { auth, db };
export default app;
