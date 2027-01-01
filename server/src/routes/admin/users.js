import express from 'express';
import { body, param } from 'express-validator';
import User from '../../models/User.js';
import Order from '../../models/Order.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  ApiError,
  asyncHandler,
  escapeRegex,
  paginationMeta,
  parsePagination,
} from '../../utils/helpers.js';

const router = express.Router();
router.use(...requireAdmin);

// GET /api/admin/users
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { q, role, status } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};

    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }
    if (role) {
      if (!['user', 'admin', 'vendor'].includes(role)) throw new ApiError(400, 'Unknown role.');
      filter.role = role;
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    const stats = await Order.aggregate([
      { $match: { user: { $in: users.map((user) => user._id) }, status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: '$user',
          orders: { $sum: 1 },
          contractValue: { $sum: '$contractValue' },
          activeRentals: {
            $sum: { $cond: [{ $in: ['$status', ['active', 'return_requested']] }, 1, 0] },
          },
        },
      },
    ]);
    const statMap = new Map(stats.map((row) => [String(row._id), row]));

    const items = users.map((user) => {
      const row = statMap.get(String(user._id));
      const json = user.toJSON();
      return {
        ...json,
        stats: {
          orders: row?.orders || 0,
          contractValue: row?.contractValue || 0,
          activeRentals: row?.activeRentals || 0,
        },
      };
    });

    res.json({ items, pagination: paginationMeta(total, page, limit) });
  })
);

// PATCH /api/admin/users/:id — role and active status
router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid user id.'),
    body('role').optional().isIn(['user', 'admin', 'vendor']).withMessage('Unknown role.'),
    body('isActive').optional().isBoolean().withMessage('Active must be true or false.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    if (String(req.user._id) === String(req.params.id)) {
      if (req.body.role && req.body.role !== req.user.role) {
        throw new ApiError(409, 'You cannot change your own role.');
      }
      if (req.body.isActive === false) throw new ApiError(409, 'You cannot deactivate your own account.');
    }

    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, 'User not found.');

    if (req.body.role !== undefined) user.role = req.body.role;
    if (req.body.isActive !== undefined) user.isActive = Boolean(req.body.isActive);
    await user.save({ validateBeforeSave: false });

    res.json({ user: user.toJSON() });
  })
);

export default router;
