import { createAsyncThunk } from '@reduxjs/toolkit';
import type { RootState, AppDispatch } from '@store/index';
import type { DiscoveryTermObjectInput } from '@shared/domain/customMaterial/discoverySchema';

interface PersistCustomMaterialResult {
  category: string;
  discoveryTerms: DiscoveryTermObjectInput[];
}

interface PersistCustomMaterialPayload {
  uid: string;
}

export const persistCustomMaterial = createAsyncThunk<
  PersistCustomMaterialResult,
  PersistCustomMaterialPayload,
  { state: RootState; dispatch: AppDispatch; rejectValue: string }
>(
  'material/persistCustomMaterial',
  async ({ uid }, { getState, dispatch, rejectWithValue }) => {
    const { tempMaterial } = getState();
    const { category, items } = tempMaterial;

    // Validate temp material input (Zod)
    // -- If validation errs, reject whole thunk

    // Sanitize validated input (XSS)
    const sanitizedCategory: DiscoveryTermObjectInput[] = [
      // sanitized/validated `items` go here (tsc placeholder)
      { dt: 'just to keep tsc', def: 'from bitching' },
    ];

    // Write to Firestore
    // -- Test with emulator for now

    // Migrate to permanent materialSlice
    // -- synchronous materialSlice reducers

    // Reset transient tempMaterialSlice buffer
    // -- synchronous tempMaterialSlice reducers

    return { category, discoveryTerms: sanitizedCategory };
  },
);
