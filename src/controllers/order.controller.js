import { orderService } from '../services/order.service.js';

export const getOrders = async (req, res, next) => {
  try {
    const result = await orderService.getOrders(req.query);

    res.json({ status: 'success', ...result });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.oid);

    res.json({ status: 'success', payload: order });
  } catch (error) {
    next(error);
  }
};

export const getOrderTracking = async (req, res, next) => {
  try {
    const tracking = await orderService.getOrderTracking(req.params.oid);

    res.json({ status: 'success', payload: tracking });
  } catch (error) {
    next(error);
  }
};

export const createOrder = async (req, res, next) => {
  try {
    const order = await orderService.createOrder(req.body);

    res.status(201).json({ status: 'success', payload: order });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await orderService.updateOrderStatus(req.params.oid, req.body.status);

    res.json({ status: 'success', payload: order });
  } catch (error) {
    next(error);
  }
};

export const deleteOrder = async (req, res, next) => {
  try {
    const order = await orderService.deleteOrder(req.params.oid);

    res.json({ status: 'success', payload: order });
  } catch (error) {
    next(error);
  }
};

export const uploadOrderProof = async (req, res, next) => {
  try {
    const order = await orderService.addProof(req.params.oid, req.file);

    res.json({ status: 'success', payload: order });
  } catch (error) {
    next(error);
  }
};