import DeliveryModel from '../models/delivery.model.js';

export const deliveryRepository = {
  findPaginated: async ({ skip, limit }) => {
    const [items, total] = await Promise.all([
      DeliveryModel.find().populate('order').populate('driver', '-password').sort({ _id: 1 }).skip(skip).limit(limit),
      DeliveryModel.countDocuments(),
    ]);

    return { items, total };
  },

  findById: async (id) => {
    return DeliveryModel.findById(id).populate('order').populate('driver', '-password');
  },

  findLatestByOrder: async (orderId) => {
    return DeliveryModel.findOne({ order: orderId }).sort({ _id: -1 }).populate('driver', 'firstName lastName');
  },

  create: async (deliveryData) => {
    return DeliveryModel.create(deliveryData);
  },

  insertMany: async (deliveriesData) => {
    return DeliveryModel.insertMany(deliveriesData);
  },

  updateStatus: async (id, status) => {
    return DeliveryModel.findByIdAndUpdate(
      id,
      { status },
      { new: true, runValidators: true },
    );
  },

  updateProof: async (id, proof) => {
    return DeliveryModel.findByIdAndUpdate(
      id,
      { proof },
      { new: true, runValidators: true },
    );
  },

  delete: async (id) => {
    return DeliveryModel.findByIdAndDelete(id)
  }
};