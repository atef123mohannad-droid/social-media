const User = require('../models/User');

// @desc    Get user profile by ID/username
// @route   GET /api/users/:username
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username })
      .select('-password')
      .lean(); // lean = plain JS objects, much faster to serialize

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Return counts instead of full arrays — avoids populating potentially huge lists
    res.json({
      ...user,
      followerCount: user.followers.length,
      followingCount: user.following.length,
      // keep arrays as IDs only (needed for follow-state checks on the client)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.bio = req.body.bio !== undefined ? req.body.bio : user.bio;
    user.profilePic = req.body.profilePic || user.profilePic;

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      username: updatedUser.username,
      email: updatedUser.email,
      profilePic: updatedUser.profilePic,
      bio: updatedUser.bio,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Follow / Unfollow user
// @route   PUT /api/users/:id/follow
// @access  Private
const followUser = async (req, res) => {
  try {
    if (req.user._id.toString() === req.params.id) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const userToFollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user._id);

    if (!userToFollow || !currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isFollowing = currentUser.following.includes(req.params.id);

    if (isFollowing) {
      // Unfollow
      await currentUser.updateOne({ $pull: { following: req.params.id } });
      await userToFollow.updateOne({ $pull: { followers: req.user._id } });
      res.status(200).json({ message: 'User unfollowed successfully' });
    } else {
      // Follow
      await currentUser.updateOne({ $push: { following: req.params.id } });
      await userToFollow.updateOne({ $push: { followers: req.user._id } });
      
      // Emit socket event for real-time notification
      const io = req.app.get('io');
      io.to(req.params.id).emit('notification', {
        type: 'follow',
        sender: {
          _id: currentUser._id,
          username: currentUser.username,
          profilePic: currentUser.profilePic,
        },
      });

      res.status(200).json({ message: 'User followed successfully' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Search users by username
// @route   GET /api/users/search?q=query
// @access  Private
const searchUsers = async (req, res) => {
  try {
    const query = req.query.q?.trim();
    if (!query) return res.json([]);

    const users = await User.find({
      _id: { $ne: req.user._id }, // exclude self
      username: { $regex: query, $options: 'i' },
    })
      .select('username profilePic bio followers')
      .limit(20);

    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  followUser,
  searchUsers,
};
