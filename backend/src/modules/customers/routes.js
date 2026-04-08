import express from 'express';
import { body, param } from 'express-validator';
import * as controller from './controller.js';
import { validateRequest } from '../../utils/validators.js';
import { verifyToken } from '../../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken); // All customer endpoints require login

router.get('/', controller.getCustomers);

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Customer name is required'),
    validateRequest
  ],
  controller.createCustomer
);

router.put(
  '/:id',
  [
    param('id').isInt().withMessage('Valid customer ID is required'),
    body('name').notEmpty().withMessage('Customer name is required'),
    validateRequest
  ],
  controller.updateCustomer
);

router.delete(
  '/:id',
  [
    param('id').isInt().withMessage('Valid customer ID is required'),
    validateRequest
  ],
  controller.deleteCustomer
);

export default router;
