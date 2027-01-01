// Public settings of this deployment. None of these are secrets: a Firebase web config only
// names the project, and access is controlled by firestore.rules and App Check.
//
// With firebaseConfig set to null the app works fully on the device, without accounts or AI.

export const VERSION = '1.0.0';
export const firebaseConfig = {
  apiKey: 'AIzaSyDnyBdxxb7rTXN8EKzTc4JQcfGySQvBUwE',
  authDomain: 'michi-japanese.firebaseapp.com',
  projectId: 'michi-japanese',
  storageBucket: 'michi-japanese.firebasestorage.app',
  messagingSenderId: '765729575008',
  appId: '1:765729575008:web:aa7bea43417e0ffae1b305',
};
// The project's Google sign-in client. The app's own addresses are its allowed return addresses.
export const googleClientId = '765729575008-kil4p0ossj3ub6mq1kld3bgsb20kkj6t.apps.googleusercontent.com';
// reCAPTCHA Enterprise key, limited to the published address. Public, like the values above.
export const appCheckSiteKey = '6LfWWFYuAAAAAE8s5xTBbihH0QKACgjpRgnZf0W6';
// True when data/strokes holds the stroke files for the course.
export const bundledStrokes = false;
