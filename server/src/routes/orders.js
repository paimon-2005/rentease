import express from 'express';
import { body, param, query } from 'express-validator';
import Order, { DELIVERY_SLOTS, PAYMENT_METHODS } from '../models/Order.js';
import Payment from '../models/Payment.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  ApiError,
  asyncHandler,
  paginationMeta,
  parseDateOnly,
  parsePagination,
} from '../utils/helpers.js';
import {
  cancelOrder,
  createOrder,
  extendOrder,
  requestReturn,
} from '../services/orderService.js';

const router = express.Router();

router.use(protect);

const createRules = [
  body('items').isArray({ min: 1, max: 20 }).withMessage('Your cart is empty.'),
  body('items.*.product').isMongoId().withMessage('Invalid product in cart.'),
  body('items.*.qty').isInt({ min: 1, max: 10 }).withMessage('Quantity must be between 1 and 10.'),
  body('tenureMonths').isInt({ min: 3, max: 36 }).withMessage('Choose a valid rental tenure.'),
  body('deliveryAddress.line1').trim().isLength({ min: 5, max: 160 }).withMessage('Enter your street address.'),
  body('deliveryAddress.line2').optional({ values: 'falsy' }).trim().isLength({ max: 160 }),
  body('deliveryAddress.city').trim().notEmpty().withMessage('Choose a service city.'),
  body('deliveryAddress.state').trim().notEmpty().withMessage('State is required.'),
  body('deliveryAddress.pincode')
    .trim()
    .matches(/^[1-9][0-9]{5}$/)
    .withMessage('Enter a valid 6-digit PIN code.'),
  body('deliveryAddress.phone')
    .trim()
    .matches(/^[6-9][0-9]{9}$/)
    .withMessage('Enter a valid 10-digit mobile number.'),
  body('deliveryDate').custom((value) => Boolean(parseDateOnly(value))).withMessage('Choose a valid delivery date.'),
  body('deliverySlot').isIn(DELIVERY_SLOTS).withMessage('Choose a delivery time slot.'),
  body('deliveryNotes').optional({ values: 'falsy' }).trim().isLength({ max: 400 }),
  body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Payment must be cash or UPI on delivery.'),
];

router.post(
  '/',
  createRules,
  validate,
  asyncHandler(async (req, res) => {
    const order = await createOrder(req.user, req.body);
    const payments = await Payment.find({ order: order._id }).sort({ dueDate: 1, kind: 1 });
    res.status(201).json({ order, payments });
  })
);

router.get(
  '/my',
  [
    query('status').optional().isIn(['active', 'history', 'all']),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 50 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, 10, 50);
    const filter = { user: req.user._id };
    if (req.query.status === 'active') {
      filter.status = { $in: ['pending', 'confirmed', 'active', 'return_requested'] };
    } else if (req.query.status === 'history') {
      filter.status = { $in: ['returned', 'cancelled'] };
    }

    const [items, total] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Order.countDocuments(filter),
    ]);
    res.json({ items, pagination: paginationMeta(total, page, limit) });
  })
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid order id.')],
  validate,
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!order) throw new ApiError(404, 'Rental not found.');
    const payments = await Payment.find({ order: order._id }).sort({ kind: 1, dueDate: 1 });
    res.json({ order, payments });
  })
);

router.post(
  '/:id/cancel',
  [
    param('id').isMongoId().withMessage('Invalid order id.'),
    body('reason').optional({ values: 'falsy' }).trim().isLength({ max: 300 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const existing = await Order.findOne({ _id: req.params.id, user: req.user._id });
    if (!existing) throw new ApiError(404, 'Rental not found.');
    const order = await cancelOrder(req.params.id, req.body.reason || '', 'user');
    res.json({ order });
  })
);

router.post(
  '/:id/extend',
  [
    param('id').isMongoId().withMessage('Invalid order id.'),
    body('months').isInt().withMessage('Choose an extension period.').custom((value) => [3, 6, 12].includes(Number(value))).withMessage('Choose a 3, 6 or 12 month extension.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const order = await extendOrder(req.params.id, req.user._id, req.body.months);
    const payments = await Payment.find({ order: order._id }).sort({ kind: 1, dueDate: 1 });
    res.json({ order, payments });
  })
);

router.post(
  '/:id/return',
  [
    param('id').isMongoId().withMessage('Invalid order id.'),
    body('pickupDate').optional({ values: 'falsy' }).custom((value) => Boolean(parseDateOnly(value))).withMessage('Choose a valid pickup date.'),
    body('pickupSlot').optional({ values: 'falsy' }).isIn(DELIVERY_SLOTS).withMessage('Choose a pickup time slot.'),
    body('reason').optional({ values: 'falsy' }).trim().isLength({ max: 300 }),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const order = await requestReturn(req.params.id, req.user._id, req.body);
    const payments = await Payment.find({ order: order._id }).sort({ kind: 1, dueDate: 1 });
    res.json({ order, payments });
  })
);

export default router;
