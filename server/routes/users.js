const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateUserProfile,
  followUser,
  searchUsers,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

router.get('/search', protect, searchUsers);     // must be before /:username
router.get('/:username', protect, getUserProfile);
router.put('/profile', protect, updateUserProfile);
router.put('/:id/follow', protect, followUser);

module.exports = router;
