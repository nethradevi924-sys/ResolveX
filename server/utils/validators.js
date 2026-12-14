import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler.js';

export const assertValidObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
};

export const validateEmail = (email) => /^\S+@\S+\.\S+$/.test(String(email || '').trim());

export const requireFields = (body, fields) => {
  const missing = fields.filter((field) => {
    const val = body[field];
    return val === undefined || val === null || String(val).trim() === '';
  });
  if (missing.length > 0) {
    throw new AppError(`Missing required field(s): ${missing.join(', ')}`, 400);
  }
};
