import express from 'express';
import { body } from 'express-validator';
import User from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';

const router = express.Router();

const registerRules = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2 to 60 characters.'),
  body('email').trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('password').isLength({ min: 6, max: 72 }).withMessage('Password must be at least 6 characters.'),
  body('phone')
    .optional({ values: 'falsy' })
    .trim()
    .matches(/^[0-9+\-\s]{7,15}$/)
    .withMessage('Enter a valid phone number.'),
];

const loginRules = [
  body('email').trim().isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
];

router.post(
  '/register',
  registerRules,
  validate,
  asyncHandler(async (req, res) => {
    const { name, email, password, phone = '' } = req.body;
    const exists = await User.findOne({ email });
    if (exists) throw new ApiError(409, 'An account with this email already exists.');

    const user = await User.create({ name, email, password, phone, role: 'user' });
    const token = signToken(user);
    res.status(201).json({ token, user: user.toJSON() });
  })
);

router.post(
  '/login',
  loginRules,
  validate,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user) throw new ApiError(401, 'Incorrect email or password.');
    if (!user.isActive) throw new ApiError(403, 'This account is inactive. Contact support.');

    const matches = await user.matchPassword(password);
    if (!matches) throw new ApiError(401, 'Incorrect email or password.');

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user);
    res.json({ token, user: user.toJSON() });
  })
);

router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    res.json({ user: req.user.toJSON() });
  })
);

router.patch(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2 to 60 characters.'),
    body('phone')
      .optional({ values: 'falsy' })
      .trim()
      .matches(/^[0-9+\-\s]{7,15}$/)
      .withMessage('Enter a valid phone number.'),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const updates = {};
    if (req.body.name !== undefined) updates.name = req.body.name;
    if (req.body.phone !== undefined) updates.phone = req.body.phone;
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ user: user.toJSON() });
  })
);

export default router;
