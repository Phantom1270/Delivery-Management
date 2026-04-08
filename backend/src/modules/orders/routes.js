import express from 'express';
import { body, param } from 'express-validator';
import * as controller from './controller.js';
import { validateRequest } from '../../utils/validators.js';
import { verifyToken } from '../../middleware/authMiddleware.js';

const router = express.Router();
router.use(verifyToken);

// Active orders for shipment creation form
router.get('/active', controller.getActiveOrders);

// All orders
router.get('/', controller.getOrders);

// Single order
router.get('/:id',
  [param('id').isInt().withMessage('Valid order ID required'), validateRequest],
  controller.getOrderById
);

// Items for one order (enriched with tracking columns)
router.get('/:id/items',
  [param('id').isInt().withMessage('Valid order ID required'), validateRequest],
  controller.getOrderItems
);

// Create order
router.post('/',
  [
    body('customer_id').isInt().withMessage('Valid customer_id required'),
    body('items').isArray({ min: 1 }).withMessage('At least one item required'),
    body('items.*.product_id').isInt().withMessage('Valid product_id required'),
    body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be >= 1'),
    validateRequest
  ],
  controller.createOrder
);

// Manual status update
router.put('/:id',
  [
    param('id').isInt().withMessage('Valid order ID required'),
    body('status').notEmpty().withMessage('Status required'),
    validateRequest
  ],
  controller.updateOrder
);

// Delete order
router.delete('/:id',
  [param('id').isInt().withMessage('Valid order ID required'), validateRequest],
  controller.deleteOrder
);

export default router;
