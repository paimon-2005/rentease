import express from 'express';
import Order from '../../models/Order.js';
import Payment from '../../models/Payment.js';
import Product from '../../models/Product.js';
import MaintenanceRequest from '../../models/MaintenanceRequest.js';
import DamageClaim from '../../models/DamageClaim.js';
import Dispute from '../../models/Dispute.js';
import { requireAdmin } from '../../middleware/auth.js';
import { asyncHandler, roundMoney } from '../../utils/helpers.js';

const router = express.Router();
router.use(...requireAdmin);

const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ACTIVE_STATUSES = ['active', 'return_requested'];

// GET /api/admin/reports/overview
router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

    const [
      activeOrders,
      stockAgg,
      customerOrderCounts,
      maintenanceAgg,
      disputeAgg,
      monthlyPaidAgg,
      paymentGroups,
      statusGroups,
      openMaintenance,
      openDisputes,
      pendingClaims,
      pendingConfirmations,
      returnRequests,
      recentOrders,
      productCount,
    ] = await Promise.all([
      Order.find({ status: { $in: ACTIVE_STATUSES } })
        .select('items monthlyTotal status')
        .lean(),
      Product.aggregate([
        {
          $group: {
            _id: null,
            totalStock: { $sum: '$totalStock' },
            availableStock: { $sum: '$stock' },
            activeProducts: { $sum: { $cond: ['$isActive', 1, 0] } },
          },
        },
      ]),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: '$user', orders: { $sum: 1 } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'userDoc' } },
        { $unwind: '$userDoc' },
        { $match: { 'userDoc.role': 'user' } },
        { $group: { _id: null, customers: { $sum: 1 }, repeat: { $sum: { $cond: [{ $gte: ['$orders', 2] }, 1, 0] } } } },
      ]),
      MaintenanceRequest.aggregate([
        { $match: { resolvedAt: { $ne: null } } },
        {
          $project: {
            hours: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000] },
          },
        },
        { $group: { _id: null, avgHours: { $avg: '$hours' }, resolved: { $sum: 1 } } },
      ]),
      Dispute.aggregate([
        { $match: { resolvedAt: { $ne: null } } },
        {
          $project: {
            hours: { $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 3600000] },
          },
        },
        { $group: { _id: null, avgHours: { $avg: '$hours' }, resolved: { $sum: 1 } } },
      ]),
      Payment.aggregate([
        { $match: { kind: 'rent', status: 'paid', paidAt: { $gte: chartStart } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m', date: '$paidAt' } },
            amount: { $sum: '$amount' },
          },
        },
      ]),
      Payment.aggregate([
        { $group: { _id: { kind: '$kind', status: '$status' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      MaintenanceRequest.countDocuments({ status: { $in: ['open', 'in_progress'] } }),
      Dispute.countDocuments({ status: { $in: ['open', 'under_review'] } }),
      DamageClaim.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'return_requested' }),
      Order.find({})
        .sort({ createdAt: -1 })
        .limit(6)
        .select('orderNumber status monthlyTotal contractValue createdAt deliveryDate user items')
        .populate('user', 'name email'),
      Product.countDocuments({}),
    ]);

    const stock = stockAgg[0] || { totalStock: 0, availableStock: 0, activeProducts: 0 };
    const rentedUnits = Math.max(0, stock.totalStock - stock.availableStock);
    const activeUnits = activeOrders.reduce((sum, order) => sum + order.items.reduce((s, item) => s + item.qty, 0), 0);
    const mrr = roundMoney(activeOrders.reduce((sum, order) => sum + order.monthlyTotal, 0));
    const utilization = stock.totalStock > 0 ? Math.round((rentedUnits / stock.totalStock) * 1000) / 10 : 0;

    const retentionRow = customerOrderCounts[0] || { customers: 0, repeat: 0 };
    const retentionRate = retentionRow.customers > 0 ? Math.round((retentionRow.repeat / retentionRow.customers) * 1000) / 10 : 0;

    const revenue = {
      rentCollected: 0,
      depositsHeld: 0,
      refundsPaid: 0,
      pendingDues: 0,
      pendingPaymentsCount: 0,
    };
    for (const row of paymentGroups) {
      const { kind, status } = row._id;
      if (kind === 'rent' && status === 'paid') revenue.rentCollected += row.total;
      if (kind === 'deposit' && status === 'paid') revenue.depositsHeld += row.total;
      if (kind === 'refund' && status === 'paid') revenue.refundsPaid += row.total;
      if (status === 'pending') {
        revenue.pendingDues += row.total;
        revenue.pendingPaymentsCount += row.count;
      }
    }
    for (const key of Object.keys(revenue)) revenue[key] = roundMoney(revenue[key]);

    const paidByMonth = new Map(monthlyPaidAgg.map((row) => [row._id, row.amount]));
    const monthlyRevenue = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
      monthlyRevenue.push({
        key,
        label: `${MONTH_LABELS[date.getUTCMonth()]} ${String(date.getUTCFullYear()).slice(2)}`,
        amount: roundMoney(paidByMonth.get(key) || 0),
      });
    }

    const itemTotals = new Map();
    const categoryTotals = new Map();
    for (const order of activeOrders) {
      for (const item of order.items) {
        const amount = item.monthlyRent * item.qty;
        const productRow = itemTotals.get(String(item.product)) || {
          productId: String(item.product),
          name: item.name,
          image: item.image,
          units: 0,
          monthlyRevenue: 0,
        };
        productRow.units += item.qty;
        productRow.monthlyRevenue += amount;
        itemTotals.set(String(item.product), productRow);

        const category = item.category || 'other';
        categoryTotals.set(category, (categoryTotals.get(category) || 0) + amount);
      }
    }
    const topProducts = [...itemTotals.values()]
      .map((row) => ({ ...row, monthlyRevenue: roundMoney(row.monthlyRevenue) }))
      .sort((a, b) => b.monthlyRevenue - a.monthlyRevenue)
      .slice(0, 5);
    const categoryMrr = [...categoryTotals.entries()]
      .map(([category, amount]) => ({ category, amount: roundMoney(amount) }))
      .sort((a, b) => b.amount - a.amount);

    const statusOrder = ['pending', 'confirmed', 'active', 'return_requested', 'returned', 'cancelled'];
    const statusMap = new Map(statusGroups.map((row) => [row._id, row.count]));
    const statusBreakdown = statusOrder.map((status) => ({ status, count: statusMap.get(status) || 0 }));

    const maintenance = maintenanceAgg[0] || { avgHours: 0, resolved: 0 };
    const disputes = disputeAgg[0] || { avgHours: 0, resolved: 0 };

    res.json({
      generatedAt: new Date(),
      kpis: {
        activeRentals: activeOrders.length,
        activeUnits,
        mrr,
        utilization,
        rentedUnits,
        totalStock: stock.totalStock,
        availableStock: stock.availableStock,
        activeProducts: stock.activeProducts,
        productCount,
        retentionRate,
        repeatCustomers: retentionRow.repeat,
        customersWithOrders: retentionRow.customers,
        avgResolutionHours: Math.round((maintenance.avgHours || 0) * 10) / 10,
        resolvedMaintenance: maintenance.resolved,
        avgDisputeResolutionHours: Math.round((disputes.avgHours || 0) * 10) / 10,
        resolvedDisputes: disputes.resolved,
        openMaintenance,
        openDisputes,
        pendingClaims,
        pendingConfirmations,
        returnRequests,
      },
      revenue,
      monthlyRevenue,
      statusBreakdown,
      topProducts,
      categoryMrr,
      recentOrders,
    });
  })
);

export default router;
