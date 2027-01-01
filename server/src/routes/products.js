import express from 'express';
import Product, { PRODUCT_CATEGORIES, PRODUCT_TYPES } from '../models/Product.js';
import { ApiError, asyncHandler, escapeRegex, paginationMeta, parsePagination } from '../utils/helpers.js';

const router = express.Router();

const SORTS = {
  featured: { featured: -1, createdAt: -1 },
  price_low: { monthlyRent: 1 },
  price_high: { monthlyRent: -1 },
  newest: { createdAt: -1 },
  name: { name: 1 },
};

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { category, type, q, featured, sort = 'featured', minRent, maxRent } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 12, 48);
    const filter = { isActive: true };

    if (category) {
      if (!PRODUCT_CATEGORIES.includes(category)) throw new ApiError(400, 'Unknown product category.');
      filter.category = category;
    }
    if (type) {
      if (!PRODUCT_TYPES.includes(type)) throw new ApiError(400, 'Unknown product type.');
      filter.type = type;
    }
    if (featured === 'true') filter.featured = true;
    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ name: regex }, { description: regex }, { type: regex }];
    }
    if (minRent !== undefined || maxRent !== undefined) {
      filter.monthlyRent = {};
      if (minRent !== undefined && minRent !== '') filter.monthlyRent.$gte = Number(minRent);
      if (maxRent !== undefined && maxRent !== '') filter.monthlyRent.$lte = Number(maxRent);
      if (Object.keys(filter.monthlyRent).some((key) => Number.isNaN(filter.monthlyRent[key]))) {
        throw new ApiError(400, 'Rent filter must be a number.');
      }
    }

    const sortSpec = SORTS[sort] || SORTS.featured;
    const [items, total] = await Promise.all([
      Product.find(filter).sort(sortSpec).skip(skip).limit(limit),
      Product.countDocuments(filter),
    ]);

    res.json({ items, pagination: paginationMeta(total, page, limit) });
  })
);

router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true });
    if (!product) throw new ApiError(404, 'Product not found.');
    res.json({ product });
  })
);

export default router;
