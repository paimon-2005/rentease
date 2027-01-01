import express from 'express';
import productsRouter from './products.js';
import ordersRouter from './orders.js';
import paymentsRouter from './payments.js';
import usersRouter from './users.js';
import maintenanceRouter from './maintenance.js';
import claimsRouter from './claims.js';
import disputesRouter from './disputes.js';
import citiesRouter from './cities.js';
import reportsRouter from './reports.js';

const router = express.Router();

router.use('/products', productsRouter);
router.use('/orders', ordersRouter);
router.use('/payments', paymentsRouter);
router.use('/users', usersRouter);
router.use('/maintenance', maintenanceRouter);
router.use('/claims', claimsRouter);
router.use('/disputes', disputesRouter);
router.use('/cities', citiesRouter);
router.use('/reports', reportsRouter);

export default router;
