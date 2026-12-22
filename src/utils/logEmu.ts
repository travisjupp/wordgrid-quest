import { style } from './styles';

/**
 * Logs Active Firestore Emulators to the console
 *
 * @param {string} emulatorHost - The host address (IP or localhost),
 * @returns {void} No return value.
 */
export function logActiveEmulators(emulatorHost: string): void {
  if (process.env.NODE_ENV !== 'test') {
    (async () => {
      try {
        const res = await fetch(`http://${emulatorHost}:4400/emulators`);
        if (!res.ok) {
          throw new Error(`Hub responded with status: ${res.status}`);
        }

        const activeEmulators = await res.json();
        console.log(
          `\n${style.wrap('black', 'greenbg', 'bold', '>> USING FIREBASE EMULATORS')}` +
            `\n>> Active Emulators: ` +
            `${style.wrap('blue', 'bolditalic', Object.keys(activeEmulators))}`,
        );
      } catch (e: any) {
        console.error(
          `${style.wrap('black', 'yellowbg', 'bold', '>> EMULATORS NOT DETECTED')}` +
            `${style.wrap('yellow', '\n>> Run using: ')}` +
            `${style.wrap('blue', 'bolditalic', 'firebase emulators:start')}` +
            `${style.wrap('yellow', `\n>> Error Message: ${e.message}\n>> Error Code: ${e.code}\n`)}`,
        );
      }
    })();
  }
}
