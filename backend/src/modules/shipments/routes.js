import express from 'express';
import { body, param } from 'express-validator';
import * as controller from './controller.js';
import { validateRequest } from '../../utils/validators.js';
import { verifyToken } from '../../middleware/authMiddleware.js';

const router = express.Router();
router.use(verifyToken);

router.get('/', controller.getShipments);

router.post('/',
  [
    body('items').isArray({ min: 1 }).withMessage('At least one item required'),
    body('items.*.order_id').isInt().withMessage('Valid order_id required'),
    body('items.*.product_id').isInt().withMessage('Valid product_id required'),
    body('items.*.quantity_to_ship').isInt({ min: 1 }).withMessage('quantity_to_ship must be >= 1'),
    validateRequest
  ],
  controller.createShipment
);

// PATCH for status update
router.patch('/:id/status',
  [
    param('id').isInt().withMessage('Valid shipment ID required'),
    body('status').notEmpty().withMessage('Status required'),
    validateRequest
  ],
  controller.updateStatus
);

// Keep PUT as alias for backward compat
router.put('/:id/status',
  [
    param('id').isInt().withMessage('Valid shipment ID required'),
    body('status').notEmpty().withMessage('Status required'),
    validateRequest
  ],
  controller.updateStatus
);

export default router;
