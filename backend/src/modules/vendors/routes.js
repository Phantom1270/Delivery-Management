import express from 'express';
import { body } from 'express-validator';
import * as controller from './controller.js';
import { validateRequest } from '../../utils/validators.js';
import { verifyToken } from '../../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', controller.getVendors);

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('Vendor name is required'),
    validateRequest
  ],
  controller.createVendor
);

export default router;
