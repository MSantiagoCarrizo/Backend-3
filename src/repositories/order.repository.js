import OrderModel from '../models/order.model.js';

export const orderRepository = {
  findPaginated: async ({ skip, limit }) => {
    const [items, total] = await Promise.all([
      OrderModel.find().populate('customer', '-password').populate('store').sort({ _id: 1 }).skip(skip).limit(limit),
      OrderModel.countDocuments(),
    ]);

    return { items, total };
  },

  findById: async (id) => {
    return OrderModel.findById(id).populate('customer', '-password').populate('store');
  },

  create: async (orderData) => {
    return OrderModel.create(orderData);
  },

  insertMany: async (ordersData) => {
    return OrderModel.insertMany(ordersData);
  },

  updateStatus: async (id, status) => {
    return OrderModel.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    );
  },

  updateProof: async (id, proof) => {
    return OrderModel.findByIdAndUpdate(
      id,
      { proof },
      { new: true, runValidators: true },
    );
  },

  delete: async (id) => {
    return OrderModel.findByIdAndDelete(id)
  }
};