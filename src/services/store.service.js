import { storeRepository } from '../repositories/store.repository.js';
import { createError } from '../utils/apiResponse.js';
import { parsePagination, buildPage } from '../utils/pagination.js';
import { ERROR_CODES } from '../utils/errorDictionary.js';

export const storeService = {
  getStores: async (query) => {
    const pagination = parsePagination(query);
    const result = await storeRepository.findPaginated(pagination);

    return buildPage(result, pagination);
  },

  getStoreById: async (id) => {
    const store = await storeRepository.findById(id);

    if (!store) {
      throw createError(ERROR_CODES.STORE_NOT_FOUND);
    }

    return store;
  },

  createStore: async (storeData) => {
    return storeRepository.create(storeData);
  },

  updateStore: async (id, storeData) => {
    const store = await storeRepository.update(id, storeData);

    if (!store) {
      throw createError(ERROR_CODES.STORE_NOT_FOUND);
    }

    return store;
  },

  deleteStore: async (id) => {
    const store = await storeRepository.delete(id);

    if (!store) {
      throw createError(ERROR_CODES.STORE_NOT_FOUND);
    }

    return store;
  },
};