const express = require('express');
const router = express.Router();
const {
  createPost,
  getFeed,
  deletePost,
  likePost,
  commentPost,
  getComments,
} = require('../controllers/postController');
const { protect } = require('../middleware/auth');

router.route('/').post(protect, createPost);
router.get('/feed', protect, getFeed);
router.route('/:id').delete(protect, deletePost);
router.put('/:id/like', protect, likePost);
router.post('/:id/comment', protect, commentPost);
router.get('/:id/comments', protect, getComments);

module.exports = router;
