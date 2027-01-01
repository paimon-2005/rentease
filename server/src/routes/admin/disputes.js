import express from 'express';
import { body, param } from 'express-validator';
import Dispute from '../../models/Dispute.js';
import Order from '../../models/Order.js';
import User from '../../models/User.js';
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

const STATUSES = ['open', 'under_review', 'resolved', 'rejected'];

// GET /api/admin/disputes
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, q } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};

    if (status) {
      if (!STATUSES.includes(status)) throw new ApiError(400, 'Unknown dispute status.');
      filter.status = status;
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      const [orders, users] = await Promise.all([
        Order.find({ orderNumber: regex }).select('_id').limit(200),
        User.find({ $or: [{ name: regex }, { email: regex }] }).select('_id').limit(200),
      ]);
      filter.$or = [
        { subject: regex },
        { description: regex },
        ...(orders.length ? [{ order: { $in: orders.map((item) => item._id) } }] : []),
        ...(users.length ? [{ user: { $in: users.map((item) => item._id) } }] : []),
      ];
    }

    const [items, total] = await Promise.all([
      Dispute.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email phone')
        .populate('order', 'orderNumber status'),
      Dispute.countDocuments(filter),
    ]);
    res.json({ items, pagination: paginationMeta(total, page, limit) });
  })
);

// PATCH /api/admin/disputes/:id
router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid dispute id.'),
    body('status').optional().isIn(STATUSES).withMessage('Unknown dispute status.'),
    body('resolution').optional().trim().isLength({ max: 1000 }).withMessage('Resolution must be 1000 characters or less.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const dispute = await Dispute.findById(req.params.id);
    if (!dispute) throw new ApiError(404, 'Dispute not found.');

    if (req.body.status !== undefined) {
      dispute.status = req.body.status;
      if (['resolved', 'rejected'].includes(req.body.status)) {
        dispute.resolvedAt = dispute.resolvedAt || new Date();
      } else {
        dispute.resolvedAt = undefined;
      }
    }
    if (req.body.resolution !== undefined) dispute.resolution = req.body.resolution;
    await dispute.save();

    await dispute.populate([
      { path: 'user', select: 'name email phone' },
      { path: 'order', select: 'orderNumber status' },
    ]);
    res.json({ dispute });
  })
);

export default router;
