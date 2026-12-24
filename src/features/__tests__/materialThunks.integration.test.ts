import { jest } from '@jest/globals';
import util from 'node:util';
import nodeConsole from 'console';
import { style } from '@utils/styles';
import { configureStore } from '@reduxjs/toolkit';
import tempMaterialReducer from '@features/tempMaterial/tempMaterialSlice';
import materialReducer from '@features/material/materialSlice';
import { persistCustomMaterial } from '@features/material/materialThunks';
import {
  collection,
  getDocs,
  query,
  terminate,
  where,
} from 'firebase/firestore';
import { db } from '@services/firebaseConfig';
import { clearEmulator } from '@utils/clearEmu';

util.inspect.defaultOptions.depth = null; // show full objects
jest.unmock('@theme/themeConfig');

jest.mock('@utils/sanitize', () => ({
  sanitizeDiscoveryTerm: jest.fn(() => 'mock-sanitized'),
}));

describe(style.wrap('bolditalic', 'materialThunks (emulator)\n'), () => {
  const createTestStore = () =>
    configureStore({
      reducer: {
        material: materialReducer,
        tempMaterial: tempMaterialReducer,
      },
      preloadedState: {
        tempMaterial: {
          category: 'Marsupials',
          items: {
            0: { dt: 'Koala', def: 'Thick-bodied tree-dweller' },
          },
        },
      },
    });

  let store: ReturnType<typeof createTestStore>;

  beforeEach(async () => {
    global.console = nodeConsole; // Less noise
    process.stdout.write(style.testStylesBefore(expect));
    jest.clearAllMocks();
    await clearEmulator(); // Clear Firestore data
    store = createTestStore();
  });

  afterEach(() => {
    process.stdout.write(style.testStylesAfter());
  });

  afterAll(async () => {
    await terminate(db); // Plug memory leaks
  });

  it('Should write to Firestore Emulator successfully', async () => {
    const uid = 'user_test';

    // Execute thunk
    const result = await store.dispatch(persistCustomMaterial({ uid }) as any);
    expect(result.meta.requestStatus).toBe('fulfilled');

    // Query the emulator by uid
    const q = query(collection(db, 'customMaterials'), where('uid', '==', uid));
    const querySnap = await getDocs(q);

    // Verify the data actually exists in the emulator
    expect(querySnap.empty).toBe(false);
    expect(querySnap.docs).toHaveLength(1);
    expect(querySnap.docs[0].data()).toMatchObject({
      uid: 'user_test',
      category: 'mock-sanitized',
      discoveryTerms: [{ dt: 'mock-sanitized', def: 'mock-sanitized' }],
    });
  });
});
