const express = require('express');
const aiController = require('../controllers/aiController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authMiddleware);

// GET /api/ai/insights
router.get('/insights', aiController.getInsights);

// POST /api/ai/chat
router.post('/chat', aiController.chat);

// POST /api/ai/confirm-action
router.post('/confirm-action', aiController.confirmAction);

module.exports = router;
