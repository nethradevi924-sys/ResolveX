import User, { USER_ROLES } from '../models/User.js';
import Ticket from '../models/Ticket.js';
import { AppError } from '../middleware/errorHandler.js';
import { assertValidObjectId, requireFields, validateEmail } from '../utils/validators.js';

export const getUsers = async (req, res, next) => {
  try {
    const { role = '', search = '' } = req.query;
    const filter = {};

    if (role && role !== 'All') {
      if (!USER_ROLES.includes(role)) {
        throw new AppError(`Invalid role filter: ${role}`, 400);
      }
      filter.role = role;
    }

    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({
      success: true,
      total: users.length,
      users,
    });
  } catch (err) {
    next(err);
  }
};

export const getTechnicians = async (_req, res, next) => {
  try {
    const technicians = await User.find({ role: 'technician', isActive: true }).sort({ name: 1 });
    const tickets = await Ticket.find({ assignedTo: { $ne: null } }).select('assignedTo status');

    const workloadMap = {};
    for (const t of tickets) {
      const techId = t.assignedTo.toString();
      if (!workloadMap[techId]) {
        workloadMap[techId] = { active: 0, resolved: 0, total: 0 };
      }
      workloadMap[techId].total += 1;
      if (['Open', 'In Progress'].includes(t.status)) {
        workloadMap[techId].active += 1;
      } else {
        workloadMap[techId].resolved += 1;
      }
    }

    const enriched = technicians.map((tech) => ({
      ...tech.toJSON(),
      workload: workloadMap[tech._id.toString()] || { active: 0, resolved: 0, total: 0 },
    }));

    res.json({
      success: true,
      technicians: enriched,
    });
  } catch (err) {
    next(err);
  }
};

export const createUser = async (req, res, next) => {
  try {
    requireFields(req.body, ['name', 'email', 'password', 'role']);
    const { name, email, password, role, department = 'General', specialty = '' } = req.body;

    if (!validateEmail(email)) {
      throw new AppError('Please provide a valid email address', 400);
    }
    if (!USER_ROLES.includes(role)) {
      throw new AppError(`Invalid role. Allowed: ${USER_ROLES.join(', ')}`, 400);
    }
    if (String(password).length < 6) {
      throw new AppError('Password must be at least 6 characters', 400);
    }

    const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (existing) {
      throw new AppError('A user with this email already exists', 409);
    }

    const user = await User.create({
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      password,
      role,
      department: String(department).trim() || 'General',
      specialty: String(specialty).trim(),
    });

    res.status(201).json({
      success: true,
      message: `${role.charAt(0).toUpperCase() + role.slice(1)} account created`,
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'user ID');
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const { role, isActive, department, specialty, name } = req.body;

    if (req.params.id === req.user._id.toString()) {
      if (isActive === false) {
        throw new AppError('You cannot deactivate your own admin account', 400);
      }
      if (role && role !== 'admin') {
        throw new AppError('You cannot downgrade your own admin role', 400);
      }
    }

    if (role !== undefined) {
      if (!USER_ROLES.includes(role)) {
        throw new AppError(`Invalid role. Allowed: ${USER_ROLES.join(', ')}`, 400);
      }
      user.role = role;
    }

    if (isActive !== undefined) user.isActive = Boolean(isActive);
    if (department !== undefined) user.department = String(department).trim() || 'General';
    if (specialty !== undefined) user.specialty = String(specialty).trim();
    if (name !== undefined && String(name).trim().length >= 2) user.name = String(name).trim();

    await user.save();

    res.json({
      success: true,
      message: 'User updated successfully',
      user,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    assertValidObjectId(req.params.id, 'user ID');
    if (req.params.id === req.user._id.toString()) {
      throw new AppError('You cannot delete your own account', 400);
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    await user.deleteOne();

    res.json({
      success: true,
      message: `User ${user.name} deleted`,
    });
  } catch (err) {
    next(err);
  }
};
