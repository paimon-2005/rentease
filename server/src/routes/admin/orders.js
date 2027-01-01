import express from 'express';
import { body, param } from 'express-validator';
import Order, { DELIVERY_SLOTS, ORDER_STATUSES } from '../../models/Order.js';
import Payment from '../../models/Payment.js';
import User from '../../models/User.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  ApiError,
  asyncHandler,
  escapeRegex,
  paginationMeta,
  parseDateOnly,
  parsePagination,
} from '../../utils/helpers.js';
import {
  activateOrder,
  cancelOrder,
  completeReturn,
  confirmOrder,
  schedulePickup,
} from '../../services/orderService.js';

const router = express.Router();
router.use(...requireAdmin);

// GET /api/admin/orders
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { q, status } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};

    if (status) {
      const statuses = String(status)
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean);
      const invalid = statuses.find((value) => !ORDER_STATUSES.includes(value));
      if (invalid) throw new ApiError(400, `Unknown order status: ${invalid}`);
      if (statuses.length) filter.status = { $in: statuses };
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      const users = await User.find({ $or: [{ name: regex }, { email: regex }, { phone: regex }] }).select('_id').limit(200);
      filter.$or = [
        { orderNumber: regex },
        { 'deliveryAddress.city': regex },
        { 'deliveryAddress.phone': regex },
        ...(users.length ? [{ user: { $in: users.map((user) => user._id) } }] : []),
      ];
    }

    const [items, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('user', 'name email phone role'),
      Order.countDocuments(filter),
    ]);
    res.json({ items, pagination: paginationMeta(total, page, limit) });
  })
);

// GET /api/admin/orders/schedules — upcoming deliveries and pickup visits
router.get(
  '/schedules',
  asyncHandler(async (_req, res) => {
    const [deliveries, pickups] = await Promise.all([
      Order.find({ status: 'confirmed' }).sort({ deliveryDate: 1 }).populate('user', 'name email phone'),
      Order.find({ status: 'return_requested' }).sort({ pickupDate: 1 }).populate('user', 'name email phone'),
    ]);

    const sortPickups = (items) =>
      [...items].sort((a, b) => {
        if (!a.pickupDate && !b.pickupDate) return new Date(b.returnRequestedAt || b.createdAt) - new Date(a.returnRequestedAt || a.createdAt);
        if (!a.pickupDate) return 1;
        if (!b.pickupDate) return -1;
        return new Date(a.pickupDate) - new Date(b.pickupDate);
      });

    res.json({ deliveries, pickups: sortPickups(pickups) });
  })
);

// GET /api/admin/orders/returns — return requests and completed returns with deposit status
router.get(
  '/returns',
  asyncHandler(async (_req, res) => {
    const orders = await Order.find({ status: { $in: ['return_requested', 'returned'] } })
      .sort({ returnRequestedAt: -1, returnedAt: -1 })
      .limit(100)
      .populate('user', 'name email phone');

    const orderIds = orders.map((order) => order._id);
    const deposits = await Payment.find({ order: { $in: orderIds }, kind: 'deposit' }).sort({ createdAt: -1 });

    const depositByOrder = new Map();
    for (const deposit of deposits) {
      const key = String(deposit.order);
      if (!depositByOrder.has(key)) depositByOrder.set(key, []);
      depositByOrder.get(key).push(deposit);
    }

    const items = orders.map((order) => ({
      ...order.toJSON(),
      deposits: depositByOrder.get(String(order._id)) || [],
    }));
    res.json({ items });
  })
);

// GET /api/admin/orders/:id
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid order id.')],
  validate,
  asyncHandler(async (req, res) => {
    const order = await Order.findById(req.params.id).populate('user', 'name email phone role');
    if (!order) throw new ApiError(404, 'Order not found.');
    const payments = await Payment.find({ order: order._id }).sort({ kind: 1, dueDate: 1 });
    res.json({ order, payments });
  })
);

// PATCH /api/admin/orders/:id/status — confirm, deliver or cancel
router.patch(
  '/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid order id.'),
    body('status').isIn(['confirmed', 'active', 'cancelled']).withMessage('Unsupported order status.'),
    body('reason').optional({ values: 'falsy' }).trim().isLength({ max: 300 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, reason } = req.body;
    let order;

    if (status === 'confirmed') order = await confirmOrder(id);
    else if (status === 'active') order = await activateOrder(id);
    else order = await cancelOrder(id, reason || 'Cancelled by RentEase', 'admin');

    await order.populate('user', 'name email phone role');
    const payments = await Payment.find({ order: order._id }).sort({ kind: 1, dueDate: 1 });
    res.json({ order, payments });
  })
);

// PATCH /api/admin/orders/:id/pickup — schedule or reschedule a return pickup
router.patch(
  '/:id/pickup',
  [
    param('id').isMongoId().withMessage('Invalid order id.'),
    body('pickupDate').custom((value) => Boolean(parseDateOnly(value))).withMessage('Choose a valid pickup date.'),
    body('pickupSlot').isIn(DELIVERY_SLOTS).withMessage('Choose a pickup time slot.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const order = await schedulePickup(req.params.id, req.body);
    await order.populate('user', 'name email phone role');
    res.json({ order });
  })
);

// PATCH /api/admin/orders/:id/complete-return — pickup done, stock released
router.patch(
  '/:id/complete-return',
  [
    param('id').isMongoId().withMessage('Invalid order id.'),
    body('note').optional({ values: 'falsy' }).trim().isLength({ max: 300 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const order = await completeReturn(req.params.id, { note: req.body.note || '' });
    await order.populate('user', 'name email phone role');
    const payments = await Payment.find({ order: order._id }).sort({ kind: 1, dueDate: 1 });
    res.json({ order, payments });
  })
);

export default router;
