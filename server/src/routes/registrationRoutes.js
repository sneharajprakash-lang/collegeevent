import { Router } from 'express';
import {
  cancelRegistration,
  createRegistration,
  downloadRegistrationPdf,
  getMyRegistrations,
  getRegistrationById,
} from '../controllers/registrationController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);

router.post('/', requireRole('student'), createRegistration);
router.get('/my', requireRole('student'), getMyRegistrations);
router.get('/:id', getRegistrationById);
router.patch('/:id/cancel', requireRole('student'), cancelRegistration);
router.get('/:id/pdf', downloadRegistrationPdf);

export default router;
