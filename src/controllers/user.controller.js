import { userService } from '../services/user.service.js';

export const getUsers = async (req, res, next) => {
  try {
    const result = await userService.getUsers(req.query);

    res.json({ status: 'success', ...result });
  } catch (error) {
    next(error);
  }
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await userService.getUserById(req.params.uid);

    res.json({ status: 'success', payload: user });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const user = await userService.createUser(req.body);

    res.status(201).json({ status: 'success', payload: user });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const user = await userService.updateUser(req.params.uid, req.body);

    res.json({ status: 'success', payload: user });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await userService.deleteUser(req.params.uid);

    res.json({ status: 'success', payload: user });
  } catch (error) {
    next(error);
  }
};

export const uploadUserDocument = async (req, res, next) => {
  try {
    const user = await userService.addDocument(req.params.uid, req.file, req.body.type);

    res.status(201).json({ status: 'success', payload: user });
  } catch (error) {
    next(error);
  }
};