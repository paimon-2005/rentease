import express from 'express';
import { body, param } from 'express-validator';
import DamageClaim from '../../models/DamageClaim.js';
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

const STATUSES = ['pending', 'approved', 'rejected', 'settled'];

// GET /api/admin/claims
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, q } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};

    if (status) {
      if (!STATUSES.includes(status)) throw new ApiError(400, 'Unknown claim status.');
      filter.status = status;
    }
    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      const orders = await Order.find({ orderNumber: regex }).select('_id').limit(200);
      filter.$or = [{ description: regex }, { itemName: regex }, ...(orders.length ? [{ order: { $in: orders.map((item) => item._id) } }] : [])];
    }

    const [items, total] = await Promise.all([
      DamageClaim.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email phone')
        .populate('order', 'orderNumber status depositTotal'),
      DamageClaim.countDocuments(filter),
    ]);
    res.json({ items, pagination: paginationMeta(total, page, limit) });
  })
);

// POST /api/admin/claims
router.post(
  '/',
  [
    body('order').isMongoId().withMessage('Choose an order.'),
    body('itemName').optional({ values: 'falsy' }).trim().isLength({ max: 120 }).withMessage('Item name is too long.'),
    body('amount').isFloat({ min: 0 }).withMessage('Claim amount must be 0 or more.'),
    body('description')
      .trim()
      .isLength({ min: 6, max: 1500 })
      .withMessage('Describe the damage in 6 to 1500 characters.'),
    body('deductFromDeposit').optional().isBoolean().withMessage('Deduct from deposit must be true or false.'),
    body('adminNote').optional({ values: 'falsy' }).trim().isLength({ max: 1000 }).withMessage('Note must be 1000 characters or less.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.body.order);
    if (!order) throw new ApiError(404, 'Order not found.');

    let itemName = String(req.body.itemName || '').trim();
    if (!itemName && order.items.length === 1) itemName = order.items[0].name;

    const created = await DamageClaim.create({
      order: order._id,
      user: order.user,
      itemName,
      amount: Number(req.body.amount),
      description: req.body.description,
      deductFromDeposit: req.body.deductFromDeposit !== false,
      adminNote: req.body.adminNote || '',
      status: 'pending',
    });

    const claim = await DamageClaim.findById(created._id)
      .populate('user', 'name email phone')
      .populate('order', 'orderNumber status depositTotal');
    res.status(201).json({ claim });
  })
);

// PATCH /api/admin/claims/:id
router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid claim id.'),
    body('status').optional().isIn(STATUSES).withMessage('Unknown claim status.'),
    body('amount').optional().isFloat({ min: 0 }).withMessage('Claim amount must be 0 or more.'),
    body('description').optional().trim().isLength({ min: 6, max: 1500 }).withMessage('Description must be 6 to 1500 characters.'),
    body('deductFromDeposit').optional().isBoolean().withMessage('Deduct from deposit must be true or false.'),
    body('adminNote').optional().trim().isLength({ max: 1000 }).withMessage('Note must be 1000 characters or less.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const claim = await DamageClaim.findById(req.params.id);
    if (!claim) throw new ApiError(404, 'Damage claim not found.');

    if (req.body.status !== undefined) {
      claim.status = req.body.status;
      if (req.body.status === 'pending') claim.resolvedAt = undefined;
      else claim.resolvedAt = claim.resolvedAt || new Date();
    }
    if (req.body.amount !== undefined) claim.amount = Number(req.body.amount);
    if (req.body.description !== undefined) claim.description = req.body.description;
    if (req.body.deductFromDeposit !== undefined) claim.deductFromDeposit = Boolean(req.body.deductFromDeposit);
    if (req.body.adminNote !== undefined) claim.adminNote = req.body.adminNote;
    await claim.save();

    await claim.populate([
      { path: 'user', select: 'name email phone' },
      { path: 'order', select: 'orderNumber status depositTotal' },
    ]);
    res.json({ claim });
  })
);

export default router;
