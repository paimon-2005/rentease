import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import ServiceCity from '../models/ServiceCity.js';
import {
  ApiError,
  addMonths,
  escapeRegex,
  isDateAfterToday,
  isDateBeforeToday,
  makeOrderNumber,
  parseDateOnly,
  roundMoney,
} from '../utils/helpers.js';

export const SLOT_LABELS = {
  morning: 'Morning (9 AM – 12 PM)',
  afternoon: 'Afternoon (12 PM – 4 PM)',
  evening: 'Evening (4 PM – 8 PM)',
};

const MAX_QTY_PER_ITEM = 10;

function normalizeItems(rawItems) {
  const merged = new Map();
  for (const raw of rawItems || []) {
    const qty = Number(raw.qty);
    if (!raw.product || !Number.isInteger(qty) || qty < 1) {
      throw new ApiError(422, 'Each item needs a valid product and quantity.');
    }
    const key = String(raw.product);
    merged.set(key, (merged.get(key) || 0) + qty);
  }
  const items = [...merged.entries()].map(([product, qty]) => ({ product, qty }));
  if (items.length === 0) throw new ApiError(422, 'Your cart is empty.');
  for (const item of items) {
    if (item.qty > MAX_QTY_PER_ITEM) {
      throw new ApiError(422, `You can rent up to ${MAX_QTY_PER_ITEM} units of one product per order.`);
    }
  }
  return items;
}

/** Atomically reserve stock. Rolls back all earlier reservations if one item is unavailable. */
export async function reserveStock(items) {
  const reserved = [];
  try {
    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) throw new ApiError(404, 'One of the products in your cart no longer exists.');
      if (!product.isActive) throw new ApiError(409, `${product.name} is not available right now.`);

      const updated = await Product.findOneAndUpdate(
        { _id: product._id, isActive: true, stock: { $gte: item.qty } },
        { $inc: { stock: -item.qty } },
        { new: true }
      );
      if (!updated) {
        throw new ApiError(409, `Only ${product.stock} unit(s) of ${product.name} are available.`);
      }
      reserved.push({ product: product._id, qty: item.qty });
    }
  } catch (error) {
    await releaseStock(reserved);
    throw error;
  }
  return reserved;
}

export async function releaseStock(items) {
  for (const item of items || []) {
    try {
      await Product.updateOne({ _id: item.product }, { $inc: { stock: item.qty } });
    } catch (error) {
      console.error('Stock release failed for product', String(item.product), error.message);
    }
  }
}

function buildPaymentSchedule({ order, items, tenureMonths, deliveryDate, method }) {
  const rows = [];
  const firstDue = parseDateOnly(deliveryDate) || deliveryDate;

  for (const item of items) {
    rows.push({
      order: order._id,
      user: order.user,
      kind: 'deposit',
      label: `Security deposit — ${item.name}`,
      installmentNo: 0,
      amount: item.securityDeposit,
      method,
      status: 'pending',
      dueDate: firstDue,
    });

    for (let month = 1; month <= tenureMonths; month += 1) {
      rows.push({
        order: order._id,
        user: order.user,
        kind: 'rent',
        label: `${item.name} — Month ${month} rent`,
        installmentNo: month,
        amount: item.monthlyRent,
        method,
        status: 'pending',
        dueDate: addMonths(firstDue, month - 1),
      });
    }
  }
  return rows;
}

export async function createOrder(user, payload) {
  const { items: rawItems, tenureMonths, deliveryAddress, deliverySlot, paymentMethod } = payload;
  const requested = normalizeItems(rawItems);
  const tenure = Number(tenureMonths);
  if (!Number.isInteger(tenure) || tenure < 3 || tenure > 36) {
    throw new ApiError(422, 'Choose a valid rental tenure.');
  }

  const cityName = String(deliveryAddress?.city || '').trim();
  const city = await ServiceCity.findOne({
    isActive: true,
    name: { $regex: `^${escapeRegex(cityName)}$`, $options: 'i' },
  });
  if (!city) {
    throw new ApiError(422, `${cityName || 'This city'} is not a service city yet. Please choose another city.`);
  }

  const deliveryDate = parseDateOnly(payload.deliveryDate);
  if (!deliveryDate) throw new ApiError(422, 'Choose a valid delivery date.');
  if (isDateBeforeToday(deliveryDate)) {
    throw new ApiError(422, 'Delivery date cannot be in the past.');
  }

  // Validate products, tenure options and build price snapshots before touching stock.
  const orderItems = [];
  for (const requestItem of requested) {
    const product = await Product.findById(requestItem.product);
    if (!product) throw new ApiError(404, 'One of the products in your cart no longer exists.');
    if (!product.isActive) throw new ApiError(409, `${product.name} is not available right now.`);
    if (!product.tenureOptions.includes(tenure)) {
      throw new ApiError(422, `${tenure} months is not a tenure option for ${product.name}.`);
    }
    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.image,
      category: product.category,
      type: product.type,
      qty: requestItem.qty,
      monthlyRent: product.monthlyRent,
      securityDeposit: product.securityDeposit,
    });
  }

  await reserveStock(requested);

  const monthlyTotal = roundMoney(orderItems.reduce((sum, item) => sum + item.monthlyRent * item.qty, 0));
  const depositTotal = roundMoney(orderItems.reduce((sum, item) => sum + item.securityDeposit * item.qty, 0));
  const contractValue = roundMoney(monthlyTotal * tenure + depositTotal);

  let order;
  try {
    order = await Order.create({
      orderNumber: makeOrderNumber(),
      user: user._id,
      items: orderItems,
      tenureMonths: tenure,
      monthlyTotal,
      depositTotal,
      contractValue,
      deliveryAddress: {
        line1: String(deliveryAddress.line1).trim(),
        line2: String(deliveryAddress.line2 || '').trim(),
        city: city.name,
        state: String(deliveryAddress.state || city.state).trim(),
        pincode: String(deliveryAddress.pincode).trim(),
        phone: String(deliveryAddress.phone).trim(),
      },
      deliveryDate,
      deliverySlot,
      deliveryNotes: String(payload.deliveryNotes || '').trim(),
      paymentMethod,
      status: 'pending',
      statusHistory: [{ status: 'pending', note: 'Order placed. Pay on delivery.', at: new Date() }],
    });

    const schedule = buildPaymentSchedule({
      order,
      items: orderItems,
      tenureMonths: tenure,
      deliveryDate,
      method: paymentMethod,
    });
    await Payment.insertMany(schedule);
  } catch (error) {
    if (order) {
      await Payment.deleteMany({ order: order._id });
      await Order.deleteOne({ _id: order._id });
    }
    await releaseStock(requested);
    throw error;
  }

  return order;
}

export async function cancelOrder(orderId, reason = '', actor = 'admin') {
  const existing = await Order.findById(orderId);
  if (!existing) throw new ApiError(404, 'Order not found.');
  if (!['pending', 'confirmed'].includes(existing.status)) {
    throw new ApiError(409, 'Only orders that are not yet delivered can be cancelled. Use the return flow for active rentals.');
  }

  const cancelled = await Order.findOneAndUpdate(
    { _id: orderId, status: existing.status },
    {
      $set: {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancelReason: String(reason || '').trim() || `${actor === 'admin' ? 'Cancelled by RentEase' : 'Cancelled by customer'}`,
      },
      $push: {
        statusHistory: {
          status: 'cancelled',
          note: String(reason || '').trim() || 'Order cancelled',
          at: new Date(),
        },
      },
    },
    { new: true }
  );
  if (!cancelled) throw new ApiError(409, 'Order status changed. Refresh and try again.');

  await Payment.updateMany(
    { order: orderId, status: 'pending' },
    { $set: { status: 'cancelled', notes: 'Order cancelled before payment' } }
  );
  await releaseStock(cancelled.items);

  const refreshed = await Order.findById(orderId);
  refreshed.pickupDate = undefined;
  refreshed.pickupSlot = undefined;
  await refreshed.save();
  return refreshed;
}

/** Confirm a pending order. */
export async function confirmOrder(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'pending' },
    {
      $set: { status: 'confirmed' },
      $push: { statusHistory: { status: 'confirmed', note: 'Order confirmed by RentEase', at: new Date() } },
    },
    { new: true }
  );
  if (!order) throw new ApiError(409, 'Only pending orders can be confirmed.');
  return order;
}

/** Mark a confirmed order as delivered and active. Payment due dates shift to the actual delivery date. */
export async function activateOrder(orderId) {
  const existing = await Order.findById(orderId);
  if (!existing) throw new ApiError(404, 'Order not found.');
  if (existing.status !== 'confirmed') {
    throw new ApiError(409, 'Only confirmed orders can be marked as delivered.');
  }
  if (isDateAfterToday(existing.deliveryDate)) {
    throw new ApiError(409, 'This delivery is scheduled for a future date. Mark it delivered on the scheduled day.');
  }

  const rentalStart = new Date();
  const rentalEnd = addMonths(rentalStart, existing.tenureMonths);

  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'confirmed' },
    {
      $set: { status: 'active', rentalStart, rentalEnd },
      $push: {
        statusHistory: { status: 'active', note: 'Delivered and set up. Rental period started.', at: rentalStart },
      },
    },
    { new: true }
  );
  if (!order) throw new ApiError(409, 'Order status changed. Refresh and try again.');

  // Align pending due dates with the actual start date. Paid/cancelled rows stay untouched.
  const pending = await Payment.find({ order: orderId, status: 'pending' });
  if (pending.length) {
    const ops = pending.map((payment) => {
      const offset = payment.kind === 'deposit' ? 0 : Math.max(0, payment.installmentNo - 1);
      return {
        updateOne: {
          filter: { _id: payment._id },
          update: { $set: { dueDate: addMonths(rentalStart, offset) } },
        },
      };
    });
    await Payment.bulkWrite(ops);
  }

  return order;
}

export async function requestReturn(orderId, userId, payload = {}) {
  const existing = await Order.findOne({ _id: orderId, user: userId });
  if (!existing) throw new ApiError(404, 'Rental not found.');
  if (existing.status !== 'active') {
    throw new ApiError(409, 'Only active rentals can be returned.');
  }

  let pickupDate;
  if (payload.pickupDate) {
    pickupDate = parseDateOnly(payload.pickupDate);
    if (!pickupDate) throw new ApiError(422, 'Choose a valid pickup date.');
    if (isDateBeforeToday(pickupDate)) throw new ApiError(422, 'Pickup date cannot be in the past.');
  }

  const order = await Order.findOneAndUpdate(
    { _id: orderId, user: userId, status: 'active' },
    {
      $set: {
        status: 'return_requested',
        returnRequestedAt: new Date(),
        pickupDate: pickupDate || undefined,
        pickupSlot: payload.pickupSlot || undefined,
      },
      $push: {
        statusHistory: {
          status: 'return_requested',
          note: String(payload.reason || '').trim() || 'Customer requested a return pickup',
          at: new Date(),
        },
      },
    },
    { new: true }
  );
  if (!order) throw new ApiError(409, 'Rental status changed. Refresh and try again.');
  return order;
}

export async function schedulePickup(orderId, { pickupDate, pickupSlot }) {
  const date = parseDateOnly(pickupDate);
  if (!date) throw new ApiError(422, 'Choose a valid pickup date.');
  if (isDateBeforeToday(date)) throw new ApiError(422, 'Pickup date cannot be in the past.');

  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'return_requested' },
    {
      $set: { pickupDate: date, pickupSlot },
      $push: {
        statusHistory: {
          status: 'return_requested',
          note: `Pickup scheduled for ${date.toISOString().slice(0, 10)} (${pickupSlot})`,
          at: new Date(),
        },
      },
    },
    { new: true }
  );
  if (!order) throw new ApiError(409, 'Only rentals with a pending return request can be scheduled for pickup.');
  return order;
}

/** Complete a pickup: release stock, close future rent rows, and keep the deposit paid until refunded. */
export async function completeReturn(orderId, payload = {}) {
  const existing = await Order.findById(orderId);
  if (!existing) throw new ApiError(404, 'Order not found.');
  if (existing.status !== 'return_requested') {
    throw new ApiError(409, 'Only rentals with a pending return request can be completed.');
  }

  const returnedAt = new Date();
  const update = {
    $set: {
      status: 'returned',
      returnedAt,
    },
    $push: {
      statusHistory: {
        status: 'returned',
        note: String(payload.note || '').trim() || 'Pickup complete. Rental closed.',
        at: returnedAt,
      },
    },
  };
  if (payload.pickupDate) {
    update.$set.pickupDate = parseDateOnly(payload.pickupDate);
  }
  if (payload.pickupSlot) update.$set.pickupSlot = payload.pickupSlot;

  const order = await Order.findOneAndUpdate(
    { _id: orderId, status: 'return_requested' },
    update,
    { new: true }
  );
  if (!order) throw new ApiError(409, 'This rental was already completed or changed.');

  await releaseStock(order.items);

  // Rent for months that have not started yet is no longer due.
  await Payment.updateMany(
    { order: orderId, kind: 'rent', status: 'pending', dueDate: { $gt: returnedAt } },
    { $set: { status: 'cancelled', notes: 'Cancelled after return pickup' } }
  );

  return order;
}

/** Extend an active rental. All items share the order tenure, so the whole schedule moves cleanly. */
export async function extendOrder(orderId, userId, months) {
  const add = Number(months);
  if (![3, 6, 12].includes(add)) {
    throw new ApiError(422, 'Choose a 3, 6 or 12 month extension.');
  }

  const existing = await Order.findOne({ _id: orderId, user: userId });
  if (!existing) throw new ApiError(404, 'Rental not found.');
  if (existing.status !== 'active') throw new ApiError(409, 'Only active rentals can be extended.');
  if (!existing.rentalEnd) throw new ApiError(409, 'Rental start date is missing. Contact support.');

  const previousEnd = new Date(existing.rentalEnd);
  const newTenure = existing.tenureMonths + add;
  if (newTenure > 36) {
    throw new ApiError(409, 'Maximum rental tenure is 36 months. Choose a shorter extension.');
  }
  const newEnd = addMonths(previousEnd, add);

  // Optimistic guard: extensionCount and rentalEnd must still match the values we read.
  const order = await Order.findOneAndUpdate(
    {
      _id: orderId,
      user: userId,
      status: 'active',
      extensionCount: existing.extensionCount,
      rentalEnd: previousEnd,
    },
    {
      $set: { rentalEnd: newEnd, tenureMonths: newTenure },
      $inc: { extensionCount: 1 },
      $push: {
        statusHistory: {
          status: 'active',
          note: `Rental extended by ${add} months`,
          at: new Date(),
        },
      },
    },
    { new: true }
  );
  if (!order) throw new ApiError(409, 'This rental was updated by another request. Refresh and try again.');

  const rows = [];
  for (const item of order.items) {
    for (let offset = 1; offset <= add; offset += 1) {
      rows.push({
        order: order._id,
        user: order.user,
        kind: 'rent',
        label: `${item.name} — Month ${order.tenureMonths - add + offset} rent`,
        installmentNo: order.tenureMonths - add + offset,
        amount: item.monthlyRent,
        method: order.paymentMethod,
        status: 'pending',
        dueDate: addMonths(previousEnd, offset),
        notes: 'Extension rent',
      });
    }
  }

  try {
    await Payment.insertMany(rows);
  } catch (error) {
    await Order.updateOne(
      { _id: order._id, extensionCount: order.extensionCount },
      {
        $set: { rentalEnd: previousEnd, tenureMonths: existing.tenureMonths },
        $inc: { extensionCount: -1 },
        $pop: { statusHistory: 1 },
      }
    );
    throw error;
  }

  // Keep the stored contract value aligned with the extended tenure.
  order.contractValue = roundMoney(order.contractValue + order.monthlyTotal * add);
  await order.save();

  return order;
}

export async function markPaymentPaid(paymentId, { method, notes } = {}) {
  const existing = await Payment.findById(paymentId);
  if (!existing) throw new ApiError(404, 'Payment not found.');
  if (existing.kind === 'refund') throw new ApiError(409, 'Refund records are already settled.');
  if (existing.status !== 'pending') throw new ApiError(409, 'This payment is not pending.');

  const allowedMethods = ['cash', 'upi'];
  const update = {
    $set: {
      status: 'paid',
      paidAt: new Date(),
      method: allowedMethods.includes(method) ? method : existing.method,
    },
  };
  if (notes !== undefined) update.$set.notes = String(notes).trim();

  const payment = await Payment.findOneAndUpdate(
    { _id: paymentId, status: 'pending', kind: { $in: ['rent', 'deposit'] } },
    update,
    { new: true }
  );
  if (!payment) throw new ApiError(409, 'Payment status changed. Refresh and try again.');
  return payment;
}

export async function refundDeposit(paymentId, { method, note } = {}) {
  const existing = await Payment.findById(paymentId);
  if (!existing) throw new ApiError(404, 'Payment not found.');
  if (existing.kind !== 'deposit') throw new ApiError(422, 'Only security deposits can be refunded.');
  if (existing.status !== 'paid') {
    throw new ApiError(409, 'The deposit must be paid before it can be refunded.');
  }

  const order = await Order.findById(existing.order);
  if (!order) throw new ApiError(404, 'Order not found.');
  if (order.status !== 'returned') {
    throw new ApiError(409, 'Complete the return pickup before refunding the deposit.');
  }

  const refundMethod = ['cash', 'upi'].includes(method) ? method : existing.method === 'cash' ? 'cash' : 'upi';
  const now = new Date();

  const updated = await Payment.findOneAndUpdate(
    { _id: paymentId, kind: 'deposit', status: 'paid' },
    {
      $set: {
        status: 'refunded',
        refundedAt: now,
        refundMethod,
        notes: String(note || 'Security deposit refunded').trim(),
      },
    },
    { new: true }
  );
  if (!updated) throw new ApiError(409, 'Deposit status changed. Refresh and try again.');

  try {
    const refund = await Payment.create({
      order: order._id,
      user: order.user,
      kind: 'refund',
      label: `Deposit refund — ${order.orderNumber}`,
      installmentNo: 0,
      amount: updated.amount,
      method: refundMethod,
      status: 'paid',
      dueDate: now,
      paidAt: now,
      refundedAt: now,
      notes: String(note || 'Security deposit refunded').trim(),
    });
    return { deposit: updated, refund };
  } catch (error) {
    await Payment.updateOne(
      { _id: paymentId },
      { $set: { status: 'paid' }, $unset: { refundedAt: 1, refundMethod: 1 } }
    );
    throw error;
  }
}
