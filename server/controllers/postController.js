const Post = require('../models/Post');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Helper to emit events
const emitNotification = (req, recipientId, type, sender, post) => {
  if (recipientId.toString() !== sender._id.toString()) {
    const io = req.app.get('io');
    const notification = {
      type,
      sender: {
        _id: sender._id,
        username: sender.username,
        profilePic: sender.profilePic,
      },
      post: post ? { _id: post._id } : null,
      createdAt: new Date(),
    };
    io.to(recipientId.toString()).emit('notification', notification);
  }
};

// @desc    Create a post
// @route   POST /api/posts
// @access  Private
const createPost = async (req, res) => {
  try {
    const { content, image } = req.body;

    if (!content && !image) {
      return res.status(400).json({ message: 'Post must contain content or an image' });
    }

    const newPost = await Post.create({
      user: req.user._id,
      content,
      image: image || '',  // store base64 directly — no Cloudinary needed
    });

    const populatedPost = await Post.findById(newPost._id).populate('user', 'username profilePic');

    res.status(201).json(populatedPost);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};


// @desc    Get user's feed
// @route   GET /api/posts/feed
// @access  Private
const getFeed = async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id).select('following').lean();
    const following = [...currentUser.following, req.user._id];

    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 20); // cap at 20

    // Cursor-based pagination: much faster than .skip() at scale
    const query = { user: { $in: following } };
    if (req.query.before) {
      query._id = { $lt: req.query.before }; // ObjectId encodes timestamp — safe to compare
    }

    const posts = await Post.find(query)
      .sort({ _id: -1 })  // descending by insert order (== createdAt order for ObjectId)
      .limit(limit + 1)   // fetch one extra to know if there are more
      .select('user content image likes comments createdAt updatedAt')
      .populate('user', 'username profilePic')
      .lean();

    const hasMore = posts.length > limit;
    if (hasMore) posts.pop(); // remove the extra sentinel

    const nextCursor = hasMore ? posts[posts.length - 1]._id : null;

    res.status(200).json({ posts, nextCursor, hasMore });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};


// @desc    Delete a post
// @route   DELETE /api/posts/:id
// @access  Private
const deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'User not authorized to delete this post' });
    }

    await post.deleteOne();

    res.status(200).json({ message: 'Post removed' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Like / Unlike a post
// @route   PUT /api/posts/:id/like
// @access  Private
const likePost = async (req, res) => {
  try {
    // Use atomic update — no need to load the full document
    const post = await Post.findById(req.params.id).select('user likes').lean();
    if (!post) return res.status(404).json({ message: 'Post not found' });

    const alreadyLiked = post.likes.some((id) => id.toString() === req.user._id.toString());

    const update = alreadyLiked
      ? { $pull: { likes: req.user._id } }
      : { $addToSet: { likes: req.user._id } };

    const updated = await Post.findByIdAndUpdate(req.params.id, update, {
      new: true,
      select: 'likes',
    }).lean();

    if (!alreadyLiked && post.user.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: post.user,
        sender: req.user._id,
        type: 'like',
        post: post._id,
      });
      emitNotification(req, post.user, 'like', req.user, post);
    }

    res.status(200).json({
      message: alreadyLiked ? 'Post unliked' : 'Post liked',
      likes: updated.likes,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add comment to a post
// @route   POST /api/posts/:id/comment
// @access  Private
const commentPost = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ message: 'Comment text is required' });

    const newComment = { user: req.user._id, text };

    // Atomic push — no need to load the full post
    const updated = await Post.findByIdAndUpdate(
      req.params.id,
      { $push: { comments: newComment } },
      { new: true, select: 'comments user', populate: { path: 'comments.user', select: 'username profilePic' } }
    );

    if (!updated) return res.status(404).json({ message: 'Post not found' });

    if (updated.user.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: updated.user,
        sender: req.user._id,
        type: 'comment',
        post: updated._id,
      });
      emitNotification(req, updated.user, 'comment', req.user, updated);
    }

    res.status(200).json(updated.comments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get comments for a post (on demand)
// @route   GET /api/posts/:id/comments
// @access  Private
const getComments = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id)
      .select('comments')
      .populate('comments.user', 'username profilePic')
      .lean();
    if (!post) return res.status(404).json({ message: 'Post not found' });
    res.json(post.comments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  createPost,
  getFeed,
  deletePost,
  likePost,
  commentPost,
  getComments,
};
