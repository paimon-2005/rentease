import 'dotenv/config';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Product from './models/Product.js';
import Order from './models/Order.js';
import Payment from './models/Payment.js';
import MaintenanceRequest from './models/MaintenanceRequest.js';
import DamageClaim from './models/DamageClaim.js';
import Dispute from './models/Dispute.js';
import ServiceCity from './models/ServiceCity.js';
import { addMonths, roundMoney } from './utils/helpers.js';

const PRODUCTS = [
  {
    name: 'Cloud Nine Queen Bed',
    slug: 'cloud-nine-queen-bed',
    category: 'furniture',
    type: 'bed',
    description:
      'Sink into a plush upholstered queen bed with a softly rounded headboard and a sturdy wooden frame. Every piece is deep-cleaned and quality-checked before it reaches your door.',
    monthlyRent: 1499,
    securityDeposit: 4999,
    totalStock: 10,
    image: '/images/products/cloud-bed.jpg',
    featured: true,
    highlights: [
      'Plush upholstered headboard and padded side rails',
      'Sturdy engineered-wood frame with no creaks',
      'Free delivery, assembly and pickup',
      'Freshly sanitised mattress protector included',
    ],
  },
  {
    name: 'Oakline King Bed',
    slug: 'oakline-king-bed',
    category: 'furniture',
    type: 'bed',
    description:
      'A generous king-size bed with a warm oak-finish frame, a tall panel headboard and ample under-bed storage. A calm, hotel-like centrepiece for your bedroom.',
    monthlyRent: 1999,
    securityDeposit: 5999,
    totalStock: 8,
    image: '/images/products/oak-bed.jpg',
    featured: true,
    highlights: [
      'King-size frame with a tall panelled headboard',
      'Warm oak finish that suits any bedroom',
      'Under-bed space for storage boxes',
      'Professional assembly included',
    ],
  },
  {
    name: 'Marshmallow 3-Seater Sofa',
    slug: 'marshmallow-3-seater-sofa',
    category: 'furniture',
    type: 'sofa',
    description:
      'Deep seats, soft rounded arms and a light, neutral fabric make this three-seater the easiest seat in the house. Comfortable for long movie nights and quick naps.',
    monthlyRent: 1299,
    securityDeposit: 3999,
    totalStock: 12,
    image: '/images/products/marshmallow-sofa.jpg',
    featured: true,
    highlights: [
      'High-resilience foam seats that hold their shape',
      'Stain-resistant, easy-clean upholstery',
      'Solid wood legs with floor protectors',
      'Fabric deep-cleaned before every rental',
    ],
  },
  {
    name: 'Lounge 3-Seater Leather Sofa',
    slug: 'lounge-3-seater-leather-sofa',
    category: 'furniture',
    type: 'sofa',
    description:
      'A rich tan leather-look sofa with a low, relaxed profile. It brings warmth and character to a living room without a long-term commitment.',
    monthlyRent: 1699,
    securityDeposit: 4999,
    totalStock: 6,
    image: '/images/products/lounge-sofa.jpg',
    featured: false,
    highlights: [
      'Premium tan leather-look upholstery',
      'Wide track arms and deep bench seat',
      'Easy to wipe clean',
      'Great for studios and compact living rooms',
    ],
  },
  {
    name: 'Nordic Round Study Table',
    slug: 'nordic-round-study-table',
    category: 'furniture',
    type: 'table',
    description:
      'A light, compact round table that works as a work desk, a breakfast nook or a reading corner. Its rounded top is kind to knees and easy to move around.',
    monthlyRent: 599,
    securityDeposit: 1999,
    totalStock: 15,
    image: '/images/products/nordic-table.jpg',
    featured: true,
    highlights: [
      'Compact 90 cm round top',
      'Scratch-resistant matte finish',
      'Stable splayed solid-wood legs',
      'Easy to move between rooms',
    ],
  },
  {
    name: 'Gather 6-Seater Dining Table',
    slug: 'gather-6-seater-dining-table',
    category: 'furniture',
    type: 'table',
    description:
      'A warm wood-finish dining table that seats six comfortably. Host Sunday brunches, festive dinners and long conversations around one generous table.',
    monthlyRent: 999,
    securityDeposit: 2999,
    totalStock: 7,
    image: '/images/products/gather-table.jpg',
    featured: false,
    highlights: [
      'Seats up to six people',
      'Heat-resistant table top',
      'Sturdy tapered legs',
      'Suits modern and traditional homes',
    ],
  },
  {
    name: 'FrostPeak Side-by-Side Fridge',
    slug: 'frostpeak-side-by-side-fridge',
    category: 'appliances',
    type: 'fridge',
    description:
      'A spacious side-by-side refrigerator with frost-free cooling, a water dispenser and room for a full family shop. Serviced and sanitised before delivery.',
    monthlyRent: 1199,
    securityDeposit: 3999,
    totalStock: 9,
    image: '/images/products/frostpeak-fridge.jpg',
    featured: true,
    highlights: [
      'Frost-free double-door cooling',
      'Built-in water dispenser',
      'LED lighting and toughened glass shelves',
      'Free service cover for the full rental',
    ],
  },
  {
    name: 'ChillMate Retro Fridge',
    slug: 'chillmate-retro-fridge',
    category: 'appliances',
    type: 'fridge',
    description:
      'A compact, good-looking fridge with a mint retro finish. Perfect for bachelors, couples and compact kitchens that still want a little personality.',
    monthlyRent: 799,
    securityDeposit: 2499,
    totalStock: 11,
    image: '/images/products/chillmate-fridge.jpg',
    featured: false,
    highlights: [
      'Compact single-door design',
      'Energy-efficient cooling',
      'Chrome handle and retro styling',
      'Ideal for 1–3 people',
    ],
  },
  {
    name: 'FreshSpin 7 kg Front Load Washer',
    slug: 'freshspin-7kg-front-load-washer',
    category: 'appliances',
    type: 'washing_machine',
    description:
      'A fully automatic front-load washing machine with multiple wash programs, quick wash and a child lock. Quiet enough for a utility area next to the kitchen.',
    monthlyRent: 899,
    securityDeposit: 2999,
    totalStock: 10,
    image: '/images/products/freshspin-washer.jpg',
    featured: true,
    highlights: [
      '7 kg capacity, fully automatic',
      '15 wash programs including quick wash',
      'Child lock and delay start',
      'Free installation and service cover',
    ],
  },
  {
    name: 'PureWash 6.5 kg Washer',
    slug: 'purewash-6-5kg-washer',
    category: 'appliances',
    type: 'washing_machine',
    description:
      'A reliable, easy-to-use washing machine for small families and shared flats. Gentle on clothes, simple on controls and backed by free service support.',
    monthlyRent: 749,
    securityDeposit: 2499,
    totalStock: 8,
    image: '/images/products/purewash-washer.jpg',
    featured: false,
    highlights: [
      '6.5 kg capacity for small households',
      'Multiple fabric-specific programs',
      'Rust-proof body',
      'Sanitised drum before delivery',
    ],
  },
  {
    name: 'CinemaView 43-inch Smart TV',
    slug: 'cinemaview-43-inch-smart-tv',
    category: 'appliances',
    type: 'tv',
    description:
      'A 43-inch Full HD smart TV with built-in streaming apps, crisp sound and a slim bezel. Movie nights, match days and weekend binge-watches, sorted.',
    monthlyRent: 899,
    securityDeposit: 2999,
    totalStock: 10,
    image: '/images/products/cinemaview-tv.jpg',
    featured: true,
    highlights: [
      '43-inch Full HD display',
      'Built-in Wi-Fi and popular streaming apps',
      'Two HDMI and two USB ports',
      'Wall mount available on request',
    ],
  },
  {
    name: 'StudioMax 55-inch 4K TV',
    slug: 'studiomax-55-inch-4k-tv',
    category: 'appliances',
    type: 'tv',
    description:
      'A large 55-inch 4K smart TV for a proper home-theatre feel. Sharp detail, vivid colour and room-filling sound in a clean, modern frame.',
    monthlyRent: 1399,
    securityDeposit: 4499,
    totalStock: 6,
    image: '/images/products/studiomax-tv.jpg',
    featured: true,
    highlights: [
      '55-inch 4K Ultra HD display',
      'Smart apps with voice remote',
      '20 W stereo speakers',
      'Free installation and demo',
    ],
  },
];

const CITIES = [
  { name: 'Pune', state: 'Maharashtra' },
  { name: 'Mumbai', state: 'Maharashtra' },
  { name: 'Bengaluru', state: 'Karnataka' },
  { name: 'Hyderabad', state: 'Telangana' },
  { name: 'Delhi', state: 'Delhi' },
  { name: 'Chennai', state: 'Tamil Nadu' },
];

function noon(date = new Date()) {
  const value = new Date(date);
  value.setUTCHours(12, 0, 0, 0);
  return value;
}

function daysFromNow(days) {
  const value = new Date();
  value.setUTCDate(value.getUTCDate() + days);
  return noon(value);
}

function hoursAfter(date, hours) {
  return new Date(new Date(date).getTime() + hours * 3600000);
}

function daysAfter(date, days) {
  return new Date(new Date(date).getTime() + days * 86400000);
}

function makeAddress(user, city, state, pincode, line1, line2) {
  return { line1, line2, city, state, pincode, phone: user.phone };
}

async function seed() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@rentease.in').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminName = process.env.ADMIN_NAME || 'RentEase Admin';

  await Promise.all([
    User.deleteMany({}),
    Product.deleteMany({}),
    Order.deleteMany({}),
    Payment.deleteMany({}),
    MaintenanceRequest.deleteMany({}),
    DamageClaim.deleteMany({}),
    Dispute.deleteMany({}),
    ServiceCity.deleteMany({}),
  ]);

  await ServiceCity.insertMany(CITIES);

  const admin = await User.create({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'admin',
    phone: '9000000000',
  });

  const demoUser = await User.create({
    name: 'Aarav Sharma',
    email: 'aarav@example.com',
    password: 'User@123',
    role: 'user',
    phone: '9876543210',
  });

  const meera = await User.create({
    name: 'Meera Iyer',
    email: 'meera@example.com',
    password: 'User@123',
    role: 'user',
    phone: '9812345678',
  });

  const products = await Product.insertMany(
    PRODUCTS.map((product) => ({ ...product, stock: product.totalStock, tenureOptions: [3, 6, 12], isActive: true }))
  );
  const byName = new Map(products.map((product) => [product.name, product]));

  async function reserve(productName, qty) {
    const product = byName.get(productName);
    if (product.stock < qty) throw new Error(`Not enough seed stock for ${productName}`);
    product.stock -= qty;
    await Product.updateOne({ _id: product._id }, { $inc: { stock: -qty } });
    return product;
  }

  async function seedOrder(config) {
    const {
      orderNumber,
      user,
      entries,
      tenureMonths,
      deliveryDate,
      status,
      paymentMethod,
      address,
      createdAt,
      deliverySlot = 'morning',
      history,
      paidRentMonths = 0,
      depositStatus = 'pending',
      returnedAt,
      refundedAt,
      returnRequestedAt,
      pickupDate,
      pickupSlot,
      rentalStart,
      rentalEnd,
      cancelledAt,
      cancelReason = '',
      cancelledRentFromMonth,
      extra = {},
    } = config;

    const items = [];
    for (const entry of entries) {
      const product = byName.get(entry.name);
      if (!product) throw new Error(`Seed product not found: ${entry.name}`);
      items.push({
        product: product._id,
        name: product.name,
        image: product.image,
        category: product.category,
        type: product.type,
        qty: entry.qty,
        monthlyRent: product.monthlyRent,
        securityDeposit: product.securityDeposit,
      });
    }

    const monthlyTotal = roundMoney(items.reduce((sum, item) => sum + item.monthlyRent * item.qty, 0));
    const depositTotal = roundMoney(items.reduce((sum, item) => sum + item.securityDeposit * item.qty, 0));
    const contractValue = roundMoney(monthlyTotal * tenureMonths + depositTotal);

    const order = await Order.create({
      orderNumber,
      user: user._id,
      items,
      tenureMonths,
      monthlyTotal,
      depositTotal,
      contractValue,
      deliveryAddress: address,
      deliveryDate,
      deliverySlot,
      paymentMethod,
      status,
      rentalStart,
      rentalEnd,
      pickupDate,
      pickupSlot,
      returnRequestedAt,
      returnedAt,
      cancelledAt,
      cancelReason,
      statusHistory: history,
      createdAt,
      updatedAt: returnedAt || cancelledAt || createdAt,
      ...extra,
    });

    // Reserve stock for every order that still holds physical units.
    if (['pending', 'confirmed', 'active', 'return_requested'].includes(status)) {
      for (const item of items) await reserve(item.name, item.qty);
    }

    const rows = [];
    for (const item of items) {
      rows.push({
        order: order._id,
        user: user._id,
        kind: 'deposit',
        label: `Security deposit — ${item.name}`,
        installmentNo: 0,
        amount: item.securityDeposit,
        method: paymentMethod,
        status: depositStatus === 'pending' ? 'pending' : depositStatus === 'refunded' ? 'refunded' : 'paid',
        dueDate: deliveryDate,
        paidAt: depositStatus === 'pending' ? undefined : hoursAfter(deliveryDate, 1),
        refundedAt: depositStatus === 'refunded' ? refundedAt : undefined,
        refundMethod: depositStatus === 'refunded' ? paymentMethod : undefined,
        notes: depositStatus === 'refunded' ? 'Security deposit refunded after pickup' : '',
        createdAt,
      });

      for (let month = 1; month <= tenureMonths; month += 1) {
        const dueDate = addMonths(deliveryDate, month - 1);
        const paid = month <= paidRentMonths;
        const cancelled = cancelledRentFromMonth !== undefined && month >= cancelledRentFromMonth;
        rows.push({
          order: order._id,
          user: user._id,
          kind: 'rent',
          label: `${item.name} — Month ${month} rent`,
          installmentNo: month,
          amount: item.monthlyRent,
          method: paymentMethod,
          status: paid ? 'paid' : cancelled ? 'cancelled' : 'pending',
          dueDate,
          paidAt: paid ? hoursAfter(dueDate, 2) : undefined,
          notes: cancelled ? 'Cancelled after return pickup' : '',
          createdAt,
        });
      }
    }
    const payments = await Payment.insertMany(rows);

    if (depositStatus === 'refunded' && refundedAt) {
      await Payment.create({
        order: order._id,
        user: user._id,
        kind: 'refund',
        label: `Deposit refund — ${order.orderNumber}`,
        installmentNo: 0,
        amount: depositTotal,
        method: paymentMethod,
        status: 'paid',
        dueDate: refundedAt,
        paidAt: refundedAt,
        refundedAt,
        notes: 'Security deposit refunded after pickup',
        createdAt: refundedAt,
      });
    }

    return { order, payments };
  }

  // ---------------------------------------------------------------------------
  // Seeded rentals for the demo customer
  // ---------------------------------------------------------------------------
  const now = new Date();
  const twoMonthsAgo = addMonths(noon(now), -2);
  const sixMonthsAgo = addMonths(noon(now), -6);
  const oneMonthAgo = addMonths(noon(now), -1);
  const threeMonthsAgo = addMonths(noon(now), -3);
  const fortyFiveDaysAgo = new Date(now.getTime() - 45 * 86400000);

  // 1. Active rental: Cloud Nine Queen Bed + FrostPeak fridge, 6 months.
  const activeStart = hoursAfter(twoMonthsAgo, 3);
  const activeSeed = await seedOrder({
    orderNumber: 'RE-SEED-1001',
    user: demoUser,
    entries: [
      { name: 'Cloud Nine Queen Bed', qty: 1 },
      { name: 'FrostPeak Side-by-Side Fridge', qty: 1 },
    ],
    tenureMonths: 6,
    deliveryDate: twoMonthsAgo,
    status: 'active',
    paymentMethod: 'upi',
    address: makeAddress(demoUser, 'Pune', 'Maharashtra', '411045', 'B-402, Sunshine Residency', 'Baner Road'),
    createdAt: daysAfter(twoMonthsAgo, -4),
    rentalStart: activeStart,
    rentalEnd: addMonths(activeStart, 6),
    paidRentMonths: 2,
    depositStatus: 'paid',
    history: [
      { status: 'pending', note: 'Order placed. Pay on delivery.', at: daysAfter(twoMonthsAgo, -4) },
      { status: 'confirmed', note: 'Order confirmed by RentEase', at: daysAfter(twoMonthsAgo, -3) },
      { status: 'active', note: 'Delivered and set up. Rental period started.', at: activeStart },
    ],
  });

  // 2. Return requested: Nordic table, 3 months, pickup scheduled tomorrow.
  const returnSeed = await seedOrder({
    orderNumber: 'RE-SEED-1002',
    user: demoUser,
    entries: [{ name: 'Nordic Round Study Table', qty: 1 }],
    tenureMonths: 3,
    deliveryDate: threeMonthsAgo,
    status: 'return_requested',
    paymentMethod: 'cash',
    address: makeAddress(demoUser, 'Pune', 'Maharashtra', '411045', 'B-402, Sunshine Residency', 'Baner Road'),
    createdAt: daysAfter(threeMonthsAgo, -3),
    rentalStart: hoursAfter(threeMonthsAgo, 2),
    rentalEnd: addMonths(hoursAfter(threeMonthsAgo, 2), 3),
    paidRentMonths: 3,
    depositStatus: 'paid',
    returnRequestedAt: daysAfter(noon(now), -1),
    pickupDate: daysFromNow(1),
    pickupSlot: 'morning',
    history: [
      { status: 'pending', note: 'Order placed. Pay on delivery.', at: daysAfter(threeMonthsAgo, -3) },
      { status: 'confirmed', note: 'Order confirmed by RentEase', at: daysAfter(threeMonthsAgo, -2) },
      { status: 'active', note: 'Delivered and set up. Rental period started.', at: hoursAfter(threeMonthsAgo, 2) },
      { status: 'return_requested', note: 'Customer requested a return pickup', at: daysAfter(noon(now), -1) },
    ],
  });

  // 3. Completed rental: ChillMate fridge returned after 5 months, deposit refunded.
  const returnedAt = noon(oneMonthAgo);
  const refundedAt = hoursAfter(returnedAt, 26);
  const returnedSeed = await seedOrder({
    orderNumber: 'RE-SEED-1003',
    user: demoUser,
    entries: [{ name: 'ChillMate Retro Fridge', qty: 1 }],
    tenureMonths: 6,
    deliveryDate: sixMonthsAgo,
    status: 'returned',
    paymentMethod: 'upi',
    address: makeAddress(demoUser, 'Pune', 'Maharashtra', '411045', 'B-402, Sunshine Residency', 'Baner Road'),
    createdAt: daysAfter(sixMonthsAgo, -5),
    rentalStart: hoursAfter(sixMonthsAgo, 2),
    rentalEnd: addMonths(hoursAfter(sixMonthsAgo, 2), 6),
    paidRentMonths: 5,
    cancelledRentFromMonth: 6,
    depositStatus: 'refunded',
    returnRequestedAt: daysAfter(returnedAt, -3),
    pickupDate: returnedAt,
    pickupSlot: 'afternoon',
    returnedAt,
    refundedAt,
    history: [
      { status: 'pending', note: 'Order placed. Pay on delivery.', at: daysAfter(sixMonthsAgo, -5) },
      { status: 'confirmed', note: 'Order confirmed by RentEase', at: daysAfter(sixMonthsAgo, -4) },
      { status: 'active', note: 'Delivered and set up. Rental period started.', at: hoursAfter(sixMonthsAgo, 2) },
      { status: 'return_requested', note: 'Customer requested a return pickup', at: daysAfter(returnedAt, -3) },
      { status: 'returned', note: 'Pickup complete. Rental closed.', at: returnedAt },
    ],
  });

  // 4. Confirmed upcoming delivery: CinemaView smart TV, due in 2 days.
  const upcomingDelivery = daysFromNow(2);
  const upcomingSeed = await seedOrder({
    orderNumber: 'RE-SEED-1004',
    user: demoUser,
    entries: [{ name: 'CinemaView 43-inch Smart TV', qty: 1 }],
    tenureMonths: 3,
    deliveryDate: upcomingDelivery,
    status: 'confirmed',
    paymentMethod: 'upi',
    deliverySlot: 'evening',
    address: makeAddress(demoUser, 'Pune', 'Maharashtra', '411045', 'B-402, Sunshine Residency', 'Baner Road'),
    createdAt: daysAfter(noon(now), -1),
    history: [
      { status: 'pending', note: 'Order placed. Pay on delivery.', at: hoursAfter(daysFromNow(-1), -4) },
      { status: 'confirmed', note: 'Order confirmed by RentEase', at: hoursAfter(daysFromNow(-1), -2) },
    ],
  });

  // 5. Second customer: active dining table rental.
  const meeraStart = hoursAfter(oneMonthAgo, 3);
  await seedOrder({
    orderNumber: 'RE-SEED-1005',
    user: meera,
    entries: [{ name: 'Gather 6-Seater Dining Table', qty: 1 }],
    tenureMonths: 3,
    deliveryDate: oneMonthAgo,
    status: 'active',
    paymentMethod: 'upi',
    address: makeAddress(meera, 'Bengaluru', 'Karnataka', '560038', '14, Lake View Apartments', 'Indiranagar'),
    createdAt: daysAfter(oneMonthAgo, -4),
    rentalStart: meeraStart,
    rentalEnd: addMonths(meeraStart, 3),
    paidRentMonths: 1,
    depositStatus: 'paid',
    history: [
      { status: 'pending', note: 'Order placed. Pay on delivery.', at: daysAfter(oneMonthAgo, -4) },
      { status: 'confirmed', note: 'Order confirmed by RentEase', at: daysAfter(oneMonthAgo, -3) },
      { status: 'active', note: 'Delivered and set up. Rental period started.', at: meeraStart },
    ],
  });

  // ---------------------------------------------------------------------------
  // Support records
  // ---------------------------------------------------------------------------
  const bed = byName.get('Cloud Nine Queen Bed');
  const fridge = byName.get('ChillMate Retro Fridge');
  const table = byName.get('Nordic Round Study Table');
  const activeOrder = activeSeed.order;

  await MaintenanceRequest.insertMany([
    {
      user: demoUser._id,
      order: activeOrder._id,
      product: bed._id,
      itemName: bed.name,
      title: 'Bed frame squeaks slightly',
      category: 'repair',
      description: 'There is a mild squeak from the left side of the bed frame when I sit down. It is not causing any damage, but it would be great to get it checked.',
      priority: 'medium',
      preferredDate: daysFromNow(1),
      status: 'in_progress',
      adminNote: 'Technician visit scheduled for tomorrow between 11 AM and 1 PM.',
      createdAt: daysAfter(noon(now), -2),
    },
    {
      user: demoUser._id,
      order: returnedSeed.order._id,
      product: fridge._id,
      itemName: fridge.name,
      title: 'Fridge cooling was uneven',
      category: 'repair',
      description: 'The lower shelf stayed warmer than the rest of the fridge. The freezer worked fine.',
      priority: 'high',
      status: 'resolved',
      adminNote: 'Compressor sensor replaced under service cover. Cooling tested and confirmed normal.',
      createdAt: addMonths(noon(now), -2),
      resolvedAt: hoursAfter(addMonths(noon(now), -2), 5),
    },
  ]);

  await DamageClaim.create({
    order: returnSeed.order._id,
    user: demoUser._id,
    itemName: table.name,
    amount: 750,
    description: 'Visible scratch on the table top noticed during return inspection.',
    deductFromDeposit: true,
    status: 'pending',
    createdAt: daysAfter(noon(now), -1),
  });

  await Dispute.insertMany([
    {
      user: demoUser._id,
      order: returnedSeed.order._id,
      subject: 'Deposit refund status',
      category: 'refund',
      description: 'I requested an update on my security deposit refund after the pickup was completed.',
      status: 'resolved',
      resolution: 'Refund of ₹2,499 was processed to the original UPI account and confirmed with the customer.',
      createdAt: daysAfter(returnedAt, 0),
      resolvedAt: hoursAfter(daysAfter(returnedAt, 0), 6),
    },
    {
      user: demoUser._id,
      order: activeOrder._id,
      subject: 'Question about month 3 rent due date',
      category: 'billing',
      description: 'Please confirm the due date for the third month rent so I can keep the UPI transfer ready.',
      status: 'under_review',
      createdAt: daysAfter(noon(now), -1),
    },
  ]);

  const [orderCount, paymentCount, productCount] = await Promise.all([
    Order.countDocuments(),
    Payment.countDocuments(),
    Product.countDocuments(),
  ]);

  console.log('\nRentEase seed complete');
  console.log(`  Products: ${productCount}`);
  console.log(`  Orders: ${orderCount} (payments: ${paymentCount})`);
  console.log(`  Service cities: ${CITIES.length}`);
  console.log('\nLogin accounts');
  console.log(`  Admin:  ${admin.email} / ${adminPassword}`);
  console.log('  User:   aarav@example.com / User@123');
  console.log('  User:   meera@example.com / User@123');
  console.log('  (Change these passwords before any public deployment.)\n');

  return { admin, demoUser, meera };
}

async function main() {
  try {
    await connectDB();
    await seed();
  } catch (error) {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
}

const isDirectRun =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectRun) main();

export { seed };
