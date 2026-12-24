import { jest } from '@jest/globals';
import util from 'node:util'; // show full objects

import nodeConsole from 'console';
import { style } from '@utils/styles';
import { configureStore } from '@reduxjs/toolkit';
import tempMaterialReducer from '@features/tempMaterial/tempMaterialSlice';
import materialReducer from '@features/material/materialSlice';
import { WriteBatch } from 'firebase/firestore';
import { persistCustomMaterial } from '@features/material/materialThunks';
import { InitialMaterialSliceState } from '@custom-types/AppTheme';
util.inspect.defaultOptions.depth = null;
jest.unmock('@theme/themeConfig');

// Mock firestore batch updates
const mockSet = jest.fn<() => Promise<typeof WriteBatch>>();
const mockCommit = jest.fn<() => Promise<void>>();

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(() => 'mock-collection'),
  doc: jest.fn(() => 'mock-doc-ref'),
  writeBatch: jest.fn(() => ({
    set: mockSet,
    commit: mockCommit,
  })),
  serverTimestamp: jest.fn(() => 'mock-timestamp'),
}));

jest.mock('@services/firebaseConfig', () => ({
  db: {},
}));

jest.mock('@utils/sanitize', () => ({
  sanitizeDiscoveryTerm: jest.fn(() => 'mock-sanitized'),
}));

describe(style.wrap('bolditalic', 'materialThunks\n'), () => {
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

  beforeEach(() => {
    global.console = nodeConsole; // Less noise
    process.stdout.write(style.testStylesBefore(expect));
    jest.clearAllMocks();

    // Configure store with req'd reducers and populated state
    store = createTestStore();
  });

  afterEach(() => {
    process.stdout.write(style.testStylesAfter());
  });

  it('Should write to Firestore successfully', async () => {
    // Force mock batch commit to resolve
    mockCommit.mockResolvedValueOnce(undefined);

    const result = await store.dispatch(
      persistCustomMaterial({ uid: 'user_test' }) as any,
    );

    // Thunk should resolve
    expect(result.meta.requestStatus).toBe('fulfilled');

    // Confirm Firestore write
    expect(mockSet).toHaveBeenCalledWith(
      'mock-doc-ref',
      expect.objectContaining({
        'uid': 'user_test',
        'category': 'mock-sanitized',
        'discoveryTerms': [{ dt: 'mock-sanitized', def: 'mock-sanitized' }],
        'createdAt': 'mock-timestamp',
      }),
    );
    expect(mockCommit).toHaveBeenCalledTimes(1);
  });

  it('Should fail Firestore commit without wiping tempMaterial', async () => {
    // Force mock batch commit to reject
    mockCommit.mockRejectedValueOnce(Error('Limit Reached'));

    const result = await store.dispatch(
      persistCustomMaterial({ uid: 'user_test' }) as any,
    );

    // Thunk should reject
    expect(result.meta.requestStatus).toBe('rejected');
    expect(result.payload).toContain('Firestore write failed: Limit Reached');

    // State should not be reset
    const state = store.getState();
    expect(state.tempMaterial.category).toBe('Marsupials');
  });

  it('Should migrate to permanent materialSlice', async () => {
    const result = await store.dispatch(
      persistCustomMaterial({ uid: 'user_test' }) as any,
    );

    // Thunk should resolve
    expect(result.meta.requestStatus).toBe('fulfilled');

    // Transient state should be reset
    const state = store.getState();
    expect(state.tempMaterial.category).toBe('');

    // Permanent materialSlice should contain material
    expect(state.material).toStrictEqual<InitialMaterialSliceState>({
      category: {
        Marsupials: [
          {
            dt: 'Koala',
            def: 'A tree-dwelling marsupial native to Australia.',
          },
          { dt: 'Wombat', def: 'A burrowing marsupial with a stubby tail.' },
          {
            dt: 'Kangaroo',
            def: 'A large marsupial that hops and carries young in pouch.',
          },
        ],
        'mock-sanitized': [{ dt: 'mock-sanitized', def: 'mock-sanitized' }],
      },
      activeCategory: 'mock-sanitized',
    });
  });
});
