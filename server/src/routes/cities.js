import express from 'express';
import ServiceCity from '../models/ServiceCity.js';
import { asyncHandler } from '../utils/helpers.js';

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const cities = await ServiceCity.find({ isActive: true }).sort({ name: 1 }).select('name state');
    res.json({ items: cities });
  })
);

export default router;
