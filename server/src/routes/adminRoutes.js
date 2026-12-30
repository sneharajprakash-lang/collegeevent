import { Router } from 'express';
import {
  exportRegistrationsCsv,
  getAdminStats,
  listAdminRegistrations,
} from '../controllers/adminController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

router.get('/stats', getAdminStats);
router.get('/registrations', listAdminRegistrations);
router.get('/registrations/export', exportRegistrationsCsv);

export default router;
