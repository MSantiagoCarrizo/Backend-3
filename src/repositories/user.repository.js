import UserModel from '../models/user.model.js';

export const userRepository = {
  findPaginated: async ({ skip, limit }) => {
    const [items, total] = await Promise.all([
      UserModel.find().select('-password').sort({ _id: 1 }).skip(skip).limit(limit),
      UserModel.countDocuments(),
    ]);

    return { items, total };
  },

  findById: async (id) => {
    return UserModel.findById(id).select('-password');
  },

  create: async (userData) => {
    const user = await UserModel.create(userData);
    user.password = undefined;
    return user;
  },

  insertMany: async (usersData) => {
    return UserModel.insertMany(usersData);
  },

  update: async (id, userData) => {
    return UserModel.findByIdAndUpdate(id, userData, {
      new: true,
      runValidators: true,
    }).select('-password');
  },

  addDocument: async (id, document) => {
    return UserModel.findByIdAndUpdate(
      id,
      { $push: { documents: document } },
      { new: true, runValidators: true },
    ).select('-password');
  },

  delete: async (id) => {
    return UserModel.findByIdAndDelete(id).select('-password');
  },
};