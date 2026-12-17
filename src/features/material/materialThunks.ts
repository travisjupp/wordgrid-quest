import { createAsyncThunk } from '@reduxjs/toolkit';
import type { RootState, AppDispatch } from '@store/index';
import type { DiscoveryTermObjectInput } from '@shared/domain/customMaterial/discoverySchema';
import { customMaterialReconciliationSchema as materialSchema } from '@features/material/validators/materialSchema';
import { InitialMaterialSliceState } from '@custom-types/AppTheme';
import { sanitizeDiscoveryTerm } from '@utils/sanitize';
import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@services/firebaseConfig';
import { addCustomCategory, setActiveCategory } from './materialSlice';
import { resetTempMaterial } from '@features/tempMaterial/tempMaterialSlice';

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
    const { category: rawCategoryName } = tempMaterial;

    // Validate temp material input (Zod)
    const validationResult = materialSchema.safeParse(tempMaterial);
    // -- If validation errs, reject whole thunk
    if (!validationResult.success) {
      return rejectWithValue(
        `Validation Failed: ${validationResult.error.message}`,
      );
    }

    // Sanitize validated input (XSS)
    const sanitizedCategoryName = sanitizeDiscoveryTerm(rawCategoryName);
    const sanitizedPermMaterial: InitialMaterialSliceState = {
      category: {
        [sanitizedCategoryName]: validationResult.data.discoveryTerms.map(
          DTO => {
            return {
              dt: sanitizeDiscoveryTerm(DTO.dt),
              def: sanitizeDiscoveryTerm(DTO.def),
            };
          },
        ),
      },
      activeCategory: sanitizedCategoryName,
    };

    // Write to Firestore
    try {
      const batch = writeBatch(db);
      const docRef = doc(collection(db, 'customMaterials'));

      batch.set(docRef, {
        uid,
        category: sanitizedCategoryName,
        discoveryTerms: sanitizedPermMaterial.category[sanitizedCategoryName],
        createdAt: serverTimestamp(),
      });

      await batch.commit();
    } catch (e) {
      return rejectWithValue(`Firestore write failed: ${(e as Error).message}`);
    }

    // Migrate to permanent materialSlice
    dispatch(
      addCustomCategory({
        category: sanitizedCategoryName,
        discoveryTerms: sanitizedPermMaterial.category[sanitizedCategoryName],
      }),
    );
    // -- Set the active category
    dispatch(setActiveCategory(sanitizedCategoryName));

    // Reset transient tempMaterialSlice buffer
    dispatch(resetTempMaterial());

    return {
      category: sanitizedCategoryName,
      discoveryTerms: sanitizedPermMaterial.category[sanitizedCategoryName],
    };
  },
);
