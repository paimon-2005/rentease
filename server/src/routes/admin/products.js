import express from 'express';
import { body, param } from 'express-validator';
import Product, { PRODUCT_CATEGORIES, PRODUCT_TYPES } from '../../models/Product.js';
import Order from '../../models/Order.js';
import { requireAdmin } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import {
  ApiError,
  asyncHandler,
  escapeRegex,
  paginationMeta,
  parsePagination,
  slugify,
} from '../../utils/helpers.js';

const router = express.Router();
router.use(...requireAdmin);

const CATEGORY_TYPES = {
  furniture: ['bed', 'sofa', 'table'],
  appliances: ['fridge', 'washing_machine', 'tv'],
};

const rules = (isUpdate = false) => {
  const optional = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    optional(body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2 to 100 characters.')),
    optional(body('category').isIn(PRODUCT_CATEGORIES).withMessage('Choose furniture or appliances.')),
    optional(body('type').isIn(PRODUCT_TYPES).withMessage('Choose a valid product type.')),
    optional(
      body('description')
        .trim()
        .isLength({ min: 10, max: 2000 })
        .withMessage('Description must be 10 to 2000 characters.')
    ),
    optional(body('monthlyRent').isFloat({ min: 0 }).withMessage('Monthly rent must be 0 or more.')),
    optional(body('securityDeposit').isFloat({ min: 0 }).withMessage('Security deposit must be 0 or more.')),
    optional(
      body('tenureOptions')
        .isArray({ min: 1 })
        .withMessage('Select at least one tenure option.')
        .custom((value) => value.every((item) => [3, 6, 12].includes(Number(item))))
        .withMessage('Tenure options can only be 3, 6 or 12 months.')
    ),
    optional(body('totalStock').isInt({ min: 0, max: 100000 }).withMessage('Total stock must be 0 or more.')),
    body('image').optional({ values: 'falsy' }).trim().isLength({ max: 500 }).withMessage('Image path is too long.'),
    body('highlights').optional().isArray({ max: 8 }).withMessage('Add up to 8 highlights.'),
    body('highlights.*').optional().trim().isLength({ max: 120 }).withMessage('Each highlight must be 120 characters or less.'),
    body('featured').optional().isBoolean().withMessage('Featured must be true or false.'),
    body('isActive').optional().isBoolean().withMessage('Active must be true or false.'),
  ];
};

async function uniqueSlug(name, excludeId) {
  const base = slugify(name) || 'product';
  let slug = base;
  let suffix = 1;
  // Keep checking until the slug is free. Product names are short, so this loop stays small.
  for (;;) {
    const query = { slug };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Product.exists(query);
    if (!exists) return slug;
    suffix += 1;
    slug = `${base}-${suffix}`;
  }
}

function normalizeTenures(value) {
  return [...new Set(value.map(Number))].sort((a, b) => a - b);
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { q, category, type, status } = req.query;
    const { page, limit, skip } = parsePagination(req.query, 20, 100);
    const filter = {};

    if (q && String(q).trim()) {
      const regex = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ name: regex }, { type: regex }, { description: regex }];
    }
    if (category) {
      if (!PRODUCT_CATEGORIES.includes(category)) throw new ApiError(400, 'Unknown category.');
      filter.category = category;
    }
    if (type) {
      if (!PRODUCT_TYPES.includes(type)) throw new ApiError(400, 'Unknown product type.');
      filter.type = type;
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;

    const [items, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Product.countDocuments(filter),
    ]);
    res.json({ items, pagination: paginationMeta(total, page, limit) });
  })
);

router.post(
  '/',
  rules(false),
  validate,
  asyncHandler(async (req, res) => {
    const { name, category, type, totalStock = 0 } = req.body;
    if (!CATEGORY_TYPES[category]?.includes(type)) {
      throw new ApiError(422, `Choose a ${category === 'furniture' ? 'furniture' : 'appliance'} type that matches the category.`);
    }

    const product = await Product.create({
      name,
      slug: await uniqueSlug(name),
      category,
      type,
      description: req.body.description,
      monthlyRent: Number(req.body.monthlyRent),
      securityDeposit: Number(req.body.securityDeposit),
      tenureOptions: normalizeTenures(req.body.tenureOptions),
      totalStock: Number(totalStock),
      stock: Number(totalStock),
      image: req.body.image || '',
      highlights: req.body.highlights || [],
      featured: Boolean(req.body.featured),
      isActive: req.body.isActive !== undefined ? Boolean(req.body.isActive) : true,
    });
    res.status(201).json({ product });
  })
);

router.patch(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid product id.'), ...rules(true)],
  validate,
  asyncHandler(async (req, res) => {
    const product = await Product.findById(req.params.id);
    if (!product) throw new ApiError(404, 'Product not found.');

    const nextCategory = req.body.category ?? product.category;
    const nextType = req.body.type ?? product.type;
    if (!CATEGORY_TYPES[nextCategory]?.includes(nextType)) {
      throw new ApiError(422, 'Product type does not match the selected category.');
    }

    if (req.body.name !== undefined && req.body.name !== product.name) {
      product.name = req.body.name;
      product.slug = await uniqueSlug(req.body.name, product._id);
    }
    if (req.body.description !== undefined) product.description = req.body.description;
    if (req.body.category !== undefined) product.category = nextCategory;
    if (req.body.type !== undefined) product.type = nextType;
    if (req.body.monthlyRent !== undefined) product.monthlyRent = Number(req.body.monthlyRent);
    if (req.body.securityDeposit !== undefined) product.securityDeposit = Number(req.body.securityDeposit);
    if (req.body.tenureOptions !== undefined) product.tenureOptions = normalizeTenures(req.body.tenureOptions);
    if (req.body.image !== undefined) product.image = req.body.image || '';
    if (req.body.highlights !== undefined) product.highlights = req.body.highlights;
    if (req.body.featured !== undefined) product.featured = Boolean(req.body.featured);
    if (req.body.isActive !== undefined) product.isActive = Boolean(req.body.isActive);

    if (req.body.totalStock !== undefined) {
      const rented = Math.max(0, product.totalStock - product.stock);
      const nextTotal = Number(req.body.totalStock);
      if (nextTotal < rented) {
        throw new ApiError(409, `Total stock cannot be less than ${rented}, because those units are currently rented.`);
      }
      product.totalStock = nextTotal;
      product.stock = nextTotal - rented;
    }

    await product.save();
    res.json({ product });
  })
);

// A read-only stock overview helps admins see what is currently out on rent.
router.get(
  '/stock/summary',
  asyncHandler(async (_req, res) => {
    const [summary] = await Product.aggregate([
      {
        $group: {
          _id: null,
          totalUnits: { $sum: '$totalStock' },
          availableUnits: { $sum: '$stock' },
          activeProducts: { $sum: { $cond: ['$isActive', 1, 0] } },
        },
      },
    ]);
    const activeRentals = await Order.countDocuments({ status: { $in: ['active', 'return_requested'] } });
    res.json({
      totalUnits: summary?.totalUnits || 0,
      availableUnits: summary?.availableUnits || 0,
      rentedUnits: (summary?.totalUnits || 0) - (summary?.availableUnits || 0),
      activeProducts: summary?.activeProducts || 0,
      activeRentals,
    });
  })
);

export default router;
