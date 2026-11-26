import StoreModel from '../models/store.model.js';

export const storeRepository = {
  findAll: async () => {
    return StoreModel.find();
  },

  findPaginated: async ({ skip, limit }) => {
    const [items, total] = await Promise.all([
      StoreModel.find().sort({ _id: 1 }).skip(skip).limit(limit),
      StoreModel.countDocuments(),
    ]);

    return { items, total };
  },

  findById: async (id) => {
    return StoreModel.findById(id);
  },

  create: async (storeData) => {
    return StoreModel.create(storeData);
  },

  update: async (id, storeData) => {
    return StoreModel.findByIdAndUpdate(id, storeData, {
      new: true,
      runValidators: true,
    });
  },

  delete: async (id) => {
    return StoreModel.findByIdAndDelete(id);
  },
};