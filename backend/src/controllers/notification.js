const Notification = require('../models/Notification');
const User = require('../models/User');

// LẤY TẤT CẢ THÔNG BÁO CỦA MỘT USER
exports.getNotifications = async (req, res) => {
  try {
    const { userId } = req.params;
    const notifications = await Notification.find({ recipientId: userId })
      .sort({ createdAt: -1 })
      .limit(50); // Giới hạn 50 thông báo gần nhất
    res.status(200).json(notifications);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

// ĐẾM SỐ THÔNG BÁO CHƯA ĐỌC (Dùng cho badge sidebar)
exports.getUnreadCount = async (req, res) => {
  try {
    const { userId } = req.params;
    const count = await Notification.countDocuments({ recipientId: userId, isRead: false });
    res.status(200).json({ count });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

// ĐÁNH DẤU MỘT THÔNG BÁO LÀ ĐÃ ĐỌC
exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    await Notification.findByIdAndUpdate(id, { isRead: true });
    res.status(200).json({ message: 'Đã đánh dấu là đã đọc' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

// ĐÁNH DẤU TẤT CẢ LÀ ĐÃ ĐỌC CHO MỘT USER
exports.markAllAsRead = async (req, res) => {
  try {
    const { userId } = req.params;
    await Notification.updateMany({ recipientId: userId, isRead: false }, { isRead: true });
    res.status(200).json({ message: 'Đã đánh dấu tất cả là đã đọc' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

// XÓA MỘT THÔNG BÁO
exports.deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;
    await Notification.findByIdAndDelete(id);
    res.status(200).json({ message: 'Đã xóa thông báo' });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

// ADMIN GỬI THÔNG BÁO CHUNG cho sinh viên / thợ / tất cả
exports.broadcastAnnouncement = async (req, res) => {
  try {
    const { title, message, audience } = req.body;
    if (!title?.trim() || !message?.trim()) {
      return res.status(400).json({ message: 'Vui lòng nhập tiêu đề và nội dung!' });
    }
    const roles = { all: ['student', 'worker'], student: ['student'], worker: ['worker'] }[audience];
    if (!roles) {
      return res.status(400).json({ message: 'Đối tượng nhận không hợp lệ!' });
    }

    const recipients = await User.find({ role: { $in: roles } }, '_id role');
    const sentAt = new Date(); // dùng chung để gom nhóm lịch sử
    await Notification.insertMany(recipients.map((u) => ({
      recipientId: u._id,
      recipientRole: u.role,
      type: 'announcement',
      title: title.trim(),
      message: message.trim(),
      createdAt: sentAt,
      updatedAt: sentAt
    })));

    res.status(201).json({ message: 'Đã gửi thông báo!', count: recipients.length });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

// LỊCH SỬ THÔNG BÁO CHUNG ĐÃ GỬI (mỗi lần gửi gom thành 1 dòng)
exports.getAnnouncements = async (req, res) => {
  try {
    const history = await Notification.aggregate([
      { $match: { type: 'announcement' } },
      {
        $group: {
          _id: { title: '$title', message: '$message', createdAt: '$createdAt' },
          roles: { $addToSet: '$recipientRole' },
          count: { $sum: 1 },
          readCount: { $sum: { $cond: ['$isRead', 1, 0] } }
        }
      },
      { $sort: { '_id.createdAt': -1 } },
      { $limit: 50 }
    ]);
    res.status(200).json(history.map((h) => ({ ...h._id, roles: h.roles, count: h.count, readCount: h.readCount })));
  } catch (error) {
    res.status(500).json({ message: 'Lỗi server', error: error.message });
  }
};

// HELPER: Tạo thông báo nội bộ (dùng bởi ticket controller)
exports.createNotification = async ({ recipientId, recipientRole, type, title, message, ticketId }) => {
  try {
    const notif = new Notification({ recipientId, recipientRole, type, title, message, ticketId });
    await notif.save();
  } catch (error) {
    console.error('Lỗi khi tạo thông báo:', error.message);
  }
};
