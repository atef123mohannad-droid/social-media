const Message = require('../models/Message');
const User = require('../models/User');

// @desc    Get all conversations for current user (inbox)
// @route   GET /api/messages/conversations
// @access  Private
const getConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    // Find all messages involving current user
    const messages = await Message.find({
      $or: [{ sender: userId }, { recipient: userId }],
    })
      .sort({ createdAt: -1 })
      .populate('sender', 'username profilePic')
      .populate('recipient', 'username profilePic');

    // Build unique conversations (one per partner)
    const seen = new Set();
    const conversations = [];

    for (const msg of messages) {
      const partner =
        msg.sender._id.toString() === userId.toString()
          ? msg.recipient
          : msg.sender;

      const partnerId = partner._id.toString();
      if (!seen.has(partnerId)) {
        seen.add(partnerId);
        // Count unread from this partner
        const unread = await Message.countDocuments({
          sender: partner._id,
          recipient: userId,
          read: false,
        });
        conversations.push({
          partner,
          lastMessage: msg,
          unread,
        });
      }
    }

    res.json(conversations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get messages between current user and another user
// @route   GET /api/messages/:userId
// @access  Private
const getMessages = async (req, res) => {
  try {
    const me = req.user._id;
    const other = req.params.userId;

    const messages = await Message.find({
      $or: [
        { sender: me, recipient: other },
        { sender: other, recipient: me },
      ],
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'username profilePic')
      .populate('recipient', 'username profilePic');

    // Mark all incoming as read
    await Message.updateMany(
      { sender: other, recipient: me, read: false },
      { read: true }
    );

    res.json(messages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Send a message
// @route   POST /api/messages/:userId
// @access  Private
const sendMessage = async (req, res) => {
  try {
    const { text } = req.body;
    const recipientId = req.params.userId;

    if (!text?.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: 'User not found' });
    }

    const message = await Message.create({
      sender: req.user._id,
      recipient: recipientId,
      text: text.trim(),
    });

    const populated = await Message.findById(message._id)
      .populate('sender', 'username profilePic')
      .populate('recipient', 'username profilePic');

    // Emit real-time message to recipient's socket room
    const io = req.app.get('io');
    io.to(recipientId.toString()).emit('newMessage', populated);

    res.status(201).json(populated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get total unread message count
// @route   GET /api/messages/unread/count
// @access  Private
const getUnreadCount = async (req, res) => {
  try {
    const count = await Message.countDocuments({
      recipient: req.user._id,
      read: false,
    });
    res.json({ count });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getConversations, getMessages, sendMessage, getUnreadCount };
