import express from 'express';
import { body } from 'express-validator';
import Dispute from '../models/Dispute.js';
import DamageClaim from '../models/DamageClaim.js';
import Order from '../models/Order.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

const router = express.Router();
router.use(protect);

const rules = [
  body('order').isMongoId().withMessage('Choose a rental.'),
  body('subject').trim().isLength({ min: 4, max: 120 }).withMessage('Add a subject (4 to 120 characters).'),
  body('category').isIn(['damage', 'refund', 'billing', 'service', 'other']).withMessage('Choose a category.'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 1500 })
    .withMessage('Describe the issue in 10 to 1500 characters.'),
];

router.get(
  '/my',
  asyncHandler(async (req, res) => {
    const items = await Dispute.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('order', 'orderNumber status');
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

    const created = await Dispute.create({
      user: req.user._id,
      order: order._id,
      subject: req.body.subject,
      category: req.body.category,
      description: req.body.description,
    });
    const dispute = await Dispute.findById(created._id).populate('order', 'orderNumber status');
    res.status(201).json({ dispute });
  })
);

// Users can see claims raised against their own rentals. Claims are created by RentEase staff.
router.get(
  '/claims/my',
  asyncHandler(async (req, res) => {
    const items = await DamageClaim.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('order', 'orderNumber status');
    res.json({ items });
  })
);

export default router;
