import express from 'express';
import { body } from 'express-validator';
import * as controller from './controller.js';
import { validateRequest } from '../../utils/validators.js';
import { verifyToken } from '../../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', controller.getProducts);

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Product name is required'),
    body('price').isNumeric().withMessage('Valid numeric price is required'),
    body('vendor_id').isInt().withMessage('Valid vendor_id is required'),
    validateRequest
  ],
  controller.createProduct
);

export default router;
