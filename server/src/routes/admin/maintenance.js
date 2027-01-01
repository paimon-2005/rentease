import express from 'express';
import { body, param } from 'express-validator';
import MaintenanceRequest from '../../models/MaintenanceRequest.js';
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

// GET /api/admin/maintenance
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, q } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};

    if (status) {
      if (!['open', 'in_progress', 'resolved', 'closed'].includes(status)) {
        throw new ApiError(400, 'Unknown maintenance status.');
      }
      filter.status = status;
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      const orders = await Order.find({ orderNumber: regex }).select('_id').limit(200);
      filter.$or = [{ title: regex }, { description: regex }, ...(orders.length ? [{ order: { $in: orders.map((item) => item._id) } }] : [])];
    }

    const [items, total] = await Promise.all([
      MaintenanceRequest.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email phone')
        .populate('order', 'orderNumber status')
        .populate('product', 'name image'),
      MaintenanceRequest.countDocuments(filter),
    ]);
    res.json({ items, pagination: paginationMeta(total, page, limit) });
  })
);

// PATCH /api/admin/maintenance/:id
router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid request id.'),
    body('status')
      .optional()
      .isIn(['open', 'in_progress', 'resolved', 'closed'])
      .withMessage('Unknown maintenance status.'),
    body('adminNote').optional().trim().isLength({ max: 1000 }).withMessage('Note must be 1000 characters or less.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const request = await MaintenanceRequest.findById(req.params.id);
    if (!request) throw new ApiError(404, 'Maintenance request not found.');

    if (req.body.status !== undefined) {
      request.status = req.body.status;
      if (['resolved', 'closed'].includes(req.body.status)) {
        request.resolvedAt = request.resolvedAt || new Date();
      } else {
        request.resolvedAt = undefined;
      }
    }
    if (req.body.adminNote !== undefined) request.adminNote = req.body.adminNote;
    await request.save();

    await request.populate([
      { path: 'user', select: 'name email phone' },
      { path: 'order', select: 'orderNumber status' },
      { path: 'product', select: 'name image' },
    ]);
    res.json({ request });
  })
);

export default router;
