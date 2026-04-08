import express from 'express';
import { body, query } from 'express-validator';
import * as controller from './controller.js';
import { validateRequest } from '../../utils/validators.js';
import { verifyToken } from '../../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken);

router.get(
  '/',
  [
    query('product_id').optional().isInt(),
    query('warehouse_id').optional().isInt(),
    validateRequest
  ],
  controller.getInventory
);

router.put(
  '/update-stock',
  [
    body('warehouse_id').isInt().withMessage('Valid warehouse_id is required'),
    body('product_id').isInt().withMessage('Valid product_id is required'),
    body('change_quantity').isInt().withMessage('change_quantity must be an integer'),
    validateRequest
  ],
  controller.updateStock
);

export default router;
