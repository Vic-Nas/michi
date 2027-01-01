// Public settings of this deployment. None of these are secrets: a Firebase web config only
// names the project, and access is controlled by firestore.rules and App Check.
//
// With firebaseConfig set to null the app works fully on the device, without accounts or AI.

export const VERSION = '1.0.0';
export const firebaseConfig = null;
export const appCheckSiteKey = '';
// True when data/strokes holds the stroke files for the course.
export const bundledStrokes = false;
