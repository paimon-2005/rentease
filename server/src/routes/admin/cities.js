import express from 'express';
import { body, param } from 'express-validator';
import ServiceCity from '../../models/ServiceCity.js';
import Order from '../../models/Order.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { ApiError, asyncHandler, escapeRegex } from '../../utils/helpers.js';

const router = express.Router();
router.use(...requireAdmin);

async function ensureUniqueName(name, excludeId) {
  const query = { name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' } };
  if (excludeId) query._id = { $ne: excludeId };
  const exists = await ServiceCity.exists(query);
  if (exists) throw new ApiError(409, 'A service city with this name already exists.');
}

// GET /api/admin/cities
router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const items = await ServiceCity.find({}).sort({ name: 1 });
    res.json({ items });
  })
);

// POST /api/admin/cities
router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2, max: 60 }).withMessage('City name must be 2 to 60 characters.'),
    body('state').trim().isLength({ min: 2, max: 60 }).withMessage('State name must be 2 to 60 characters.'),
    body('isActive').optional().isBoolean(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const name = req.body.name;
    const state = req.body.state;
    await ensureUniqueName(name);
    const city = await ServiceCity.create({
      name,
      state,
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });
    res.status(201).json({ city });
  })
);

// PATCH /api/admin/cities/:id
router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid city id.'),
    body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('City name must be 2 to 60 characters.'),
    body('state').optional().trim().isLength({ min: 2, max: 60 }).withMessage('State name must be 2 to 60 characters.'),
    body('isActive').optional().isBoolean(),
  ],
  validate,
  asyncHandler(async (req, res) => {
    const city = await ServiceCity.findById(req.params.id);
    if (!city) throw new ApiError(404, 'Service city not found.');
    if (req.body.name !== undefined && req.body.name.toLowerCase() !== city.name.toLowerCase()) {
      await ensureUniqueName(req.body.name, city._id);
      city.name = req.body.name;
    }
    if (req.body.state !== undefined) city.state = req.body.state;
    if (req.body.isActive !== undefined) city.isActive = Boolean(req.body.isActive);
    await city.save();
    res.json({ city });
  })
);

// DELETE /api/admin/cities/:id — block deletion when orders already reference the city name
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid city id.')],
  validate,
  asyncHandler(async (req, res) => {
    const city = await ServiceCity.findById(req.params.id);
    if (!city) throw new ApiError(404, 'Service city not found.');
    const used = await Order.exists({
      'deliveryAddress.city': { $regex: `^${escapeRegex(city.name)}$`, $options: 'i' },
    });
    if (used) throw new ApiError(409, 'This city is used by existing orders. Set it inactive instead.');
    await city.deleteOne();
    res.json({ message: 'Service city removed.' });
  })
);

export default router;
