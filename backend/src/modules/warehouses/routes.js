import express from 'express';
import { body } from 'express-validator';
import * as controller from './controller.js';
import { validateRequest } from '../../utils/validators.js';
import { verifyToken } from '../../middleware/authMiddleware.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', controller.getWarehouses);

router.post(
  '/',
  [
    body('location').notEmpty().withMessage('Location is required'),
    validateRequest
  ],
  controller.createWarehouse
);

export default router;
