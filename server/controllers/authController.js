import User from '../models/User.js';
import { signToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';
import { requireFields, validateEmail } from '../utils/validators.js';

export const register = async (req, res, next) => {
  try {
    requireFields(req.body, ['name', 'email', 'password']);
    const { name, email, password, department } = req.body;

    if (!validateEmail(email)) {
      throw new AppError('Please provide a valid email address', 400);
    }

    if (String(password).length < 6) {
      throw new AppError('Password must be at least 6 characters long', 400);
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    // Public registration creates Employee accounts; Technicians and Admins are provisioned by Admin.
    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      password,
      role: 'employee',
      department: department ? String(department).trim() : 'General',
    });

    const token = signToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      token,
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    requireFields(req.body, ['email', 'password']);
    const { email, password } = req.body;

    const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select(
      '+password'
    );

    if (!user || !(await user.comparePassword(String(password)))) {
      throw new AppError('Invalid email or password', 401);
    }

    if (!user.isActive) {
      throw new AppError('Your account has been deactivated. Contact an administrator.', 403);
    }

    const token = signToken(user._id);
    const safeUser = user.toJSON();

    res.json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: safeUser,
    });
  } catch (err) {
    next(err);
  }
};

export const getMe = async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, department } = req.body;
    const updates = {};

    if (name !== undefined) {
      if (String(name).trim().length < 2) {
        throw new AppError('Name must be at least 2 characters', 400);
      }
      updates.name = String(name).trim();
    }

    if (department !== undefined) {
      updates.department = String(department).trim() || 'General';
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({
      success: true,
      message: 'Profile updated',
      user: updated,
    });
  } catch (err) {
    next(err);
  }
};
