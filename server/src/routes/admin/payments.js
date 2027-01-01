import express from 'express';
import { body, param } from 'express-validator';
import Payment, { PAYMENT_KINDS, PAYMENT_STATUSES } from '../../models/Payment.js';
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
import { markPaymentPaid, refundDeposit } from '../../services/orderService.js';

const router = express.Router();
router.use(...requireAdmin);

// GET /api/admin/payments
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { status, kind, q, order } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 20, 100);

    if (status && !PAYMENT_STATUSES.includes(status)) throw new ApiError(400, 'Unknown payment status.');
    if (kind && !PAYMENT_KINDS.includes(kind)) throw new ApiError(400, 'Unknown payment type.');

    const base = {};
    const listFilter = {};
    if (kind) base.kind = listFilter.kind = kind;

    if (order) {
      base.order = listFilter.order = order;
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      const matchingOrders = await Order.find({ orderNumber: regex }).select('_id').limit(200);
      const conditions = [{ label: regex }];
      if (matchingOrders.length) conditions.push({ order: { $in: matchingOrders.map((item) => item._id) } });
      base.$or = listFilter.$or = conditions;
    }

    if (status) listFilter.status = status;

    const [items, total, grouped] = await Promise.all([
      Payment.find(listFilter)
        .sort(status === 'pending' ? { dueDate: 1 } : { createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('order', 'orderNumber status')
        .populate('user', 'name email'),
      Payment.countDocuments(listFilter),
      Payment.aggregate([
        { $match: base },
        {
          $group: {
            _id: { kind: '$kind', status: '$status' },
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = {
      pendingAmount: 0,
      pendingCount: 0,
      rentCollected: 0,
      depositsHeld: 0,
      refundsPaid: 0,
      cancelledAmount: 0,
    };
    for (const row of grouped) {
      const { kind: rowKind, status: rowStatus } = row._id;
      if (rowKind === 'rent' && rowStatus === 'paid') summary.rentCollected += row.total;
      if (rowKind === 'deposit' && rowStatus === 'paid') summary.depositsHeld += row.total;
      if (rowKind === 'refund' && rowStatus === 'paid') summary.refundsPaid += row.total;
      if (rowStatus === 'pending') {
        summary.pendingAmount += row.total;
        summary.pendingCount += row.count;
      }
      if (rowStatus === 'cancelled') summary.cancelledAmount += row.total;
    }

    res.json({ items, pagination: paginationMeta(total, page, limit), summary });
  })
);

// PATCH /api/admin/payments/:id/paid
router.patch(
  '/:id/paid',
  [
    param('id').isMongoId().withMessage('Invalid payment id.'),
    body('method').optional({ values: 'falsy' }).isIn(['cash', 'upi']).withMessage('Choose cash or UPI.'),
    body('notes').optional({ values: 'falsy' }).trim().isLength({ max: 400 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const payment = await markPaymentPaid(req.params.id, { method: req.body.method, notes: req.body.notes });
    res.json({ payment });
  })
);

// PATCH /api/admin/payments/:id/refund — record a deposit refund
router.patch(
  '/:id/refund',
  [
    param('id').isMongoId().withMessage('Invalid payment id.'),
    body('method').optional({ values: 'falsy' }).isIn(['cash', 'upi']).withMessage('Choose cash or UPI.'),
    body('note').optional({ values: 'falsy' }).trim().isLength({ max: 400 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const result = await refundDeposit(req.params.id, { method: req.body.method, note: req.body.note });
    res.json(result);
  })
);

export default router;
