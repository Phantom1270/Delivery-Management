import express from 'express';
import { body } from 'express-validator';
import { login } from './controller.js';
import { validateRequest } from '../../utils/validators.js';

const router = express.Router();

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Enter a valid email address'),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest
  ],
  login
);

export default router;
