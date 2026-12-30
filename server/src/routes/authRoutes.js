import { Router } from 'express';
import {
  getMe,
  loginAdmin,
  loginStudent,
  logout,
  registerStudent,
} from '../controllers/authController.js';
import { loginRateLimiter, requireAuth } from '../middleware/auth.js';

const router = Router();

router.post('/register', registerStudent);
router.post('/login', loginRateLimiter, loginStudent);
router.post('/admin/login', loginRateLimiter, loginAdmin);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);

export default router;
