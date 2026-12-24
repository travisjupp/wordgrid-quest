import { style } from './styles';
const host = '127.0.0.1';
const port = '8086';

/**
 * Flush Firestore DB Collections using HTTP DELETE request
 *
 * @param {string} customUrl - The target endpoint,
 * E.g. (default if none passed),
 * "http://127.0.0.1:8086/emulator/v1/projects/<project-id>/databases/(default)/documents".
 *
 * Alternatively you can use cURL E.g.,
 * `curl -v -X DELETE "http://127.0.0.1:8086/emulator/v1/projects/<project-id>/databases/(default)/documents"`
 * @returns {void} No return value.
 */
export async function clearEmulator(customUrl?: string): Promise<void> {
  const projectId =
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'wordgrid-quest-dev';
  const url =
    customUrl ??
    `http://${host}:${port}/emulator/v1/projects/${projectId}/databases/(default)/documents`;

  try {
    const response = await fetch(url, { method: 'DELETE' });

    if (!response.ok) {
      throw new Error(
        `Failed to clear emulator!
- Status: ${response.status}
- Cause: ${response.statusText}
- URL: ${response.url}`,
      );
    }

    if (response.status === 200) {
      console.info(
        style.wrap(
          'black',
          'yellowbg',
          'bolditalic',
          `>> FLUSHED FIRESTORE EMULATOR DB (${projectId})`,
        ),
      );
    }
  } catch (e: any) {
    console.error(`Fetch Error: ${e.message}`);
  }
}
