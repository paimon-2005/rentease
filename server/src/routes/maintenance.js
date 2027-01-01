import express from 'express';
import { body } from 'express-validator';
import MaintenanceRequest from '../models/MaintenanceRequest.js';
import Order from '../models/Order.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler, isDateBeforeToday, parseDateOnly } from '../utils/helpers.js';

const router = express.Router();
router.use(protect);

const rules = [
  body('order').isMongoId().withMessage('Choose a rental.'),
  body('product').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid item.'),
  body('title').trim().isLength({ min: 4, max: 120 }).withMessage('Add a short title (4 to 120 characters).'),
  body('category').isIn(['repair', 'replacement', 'inspection', 'other']).withMessage('Choose an issue type.'),
  body('priority').optional().isIn(['low', 'medium', 'high']).withMessage('Choose a priority.'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 1500 })
    .withMessage('Describe the issue in 10 to 1500 characters.'),
  body('preferredDate')
    .optional({ values: 'falsy' })
    .custom((value) => Boolean(parseDateOnly(value)))
    .withMessage('Choose a valid preferred visit date.'),
];

router.get(
  '/my',
  asyncHandler(async (req, res) => {
    const items = await MaintenanceRequest.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('order', 'orderNumber status')
      .populate('product', 'name image');
    res.json({ items });
  })
);

router.post(
  '/',
  rules,
  validate,
  asyncHandler(async (req, res) => {
    const order = await Order.findOne({ _id: req.body.order, user: req.user._id });
    if (!order) throw new ApiError(404, 'Rental not found.');
    if (order.status === 'cancelled') throw new ApiError(409, 'You cannot raise a request for a cancelled order.');

    let itemName = '';
    if (req.body.product) {
      const item = order.items.find((entry) => String(entry.product) === String(req.body.product));
      if (!item) throw new ApiError(422, 'That item is not part of this rental.');
      itemName = item.name;
    } else if (order.items.length === 1) {
      itemName = order.items[0].name;
    }

    const preferredDate = req.body.preferredDate ? parseDateOnly(req.body.preferredDate) : undefined;
    if (preferredDate && isDateBeforeToday(preferredDate)) {
      throw new ApiError(422, 'Preferred visit date cannot be in the past.');
    }

    const created = await MaintenanceRequest.create({
      user: req.user._id,
      order: order._id,
      product: req.body.product || undefined,
      itemName,
      title: req.body.title,
      category: req.body.category,
      priority: req.body.priority || 'medium',
      description: req.body.description,
      preferredDate,
    });

    const request = await MaintenanceRequest.findById(created._id)
      .populate('order', 'orderNumber status')
      .populate('product', 'name image');
    res.status(201).json({ request });
  })
);

export default router;
