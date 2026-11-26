import { PAGINATION } from '../constants/index.js';
import { createError } from './apiResponse.js';
import { ERROR_CODES } from './errorDictionary.js';

const parsePositiveInteger = (value, defaultValue) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value)) {
    throw createError(ERROR_CODES.INVALID_PAGINATION);
  }

  return Number(value);
};

export const parsePagination = ({ page, limit } = {}) => {
  const parsedPage = parsePositiveInteger(page, PAGINATION.DEFAULT_PAGE);
  const parsedLimit = parsePositiveInteger(limit, PAGINATION.DEFAULT_LIMIT);

  if (parsedLimit > PAGINATION.MAX_LIMIT || !Number.isSafeInteger(parsedPage * parsedLimit)) {
    throw createError(ERROR_CODES.INVALID_PAGINATION);
  }

  return { page: parsedPage, limit: parsedLimit, skip: (parsedPage - 1) * parsedLimit };
};

export const buildPage = ({ items, total }, { page, limit }) => ({
  payload: items,
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});
