import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../../components/Sidebar/Sidebar';
import Header from '../../../components/Header/Header';
import '../../Student/Notifications/Notifications.css';

const API = import.meta.env.VITE_API_URL;

const TYPE_CONFIG = {
  new_task:        { icon: 'fa-clipboard-list', color: 'blue',   filterKey: 'new_task'  },
  rating_received: { icon: 'fa-star',           color: 'yellow', filterKey: 'rating'    },
  task_closed:     { icon: 'fa-circle-check',   color: 'green',  filterKey: 'completed' },
  announcement:    { icon: 'fa-bullhorn',       color: 'orange', filterKey: 'announcement' },
};

const formatTime = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days  = Math.floor(diff / 86400000);
  if (mins  < 1)  return 'Vừa xong';
  if (mins  < 60) return `${mins} phút trước`;
  if (hours < 24) return `${hours} giờ trước`;
  return `${days} ngày trước`;
};

export default function WorkerNotifications() {
  const navigate = useNavigate();
  const [currentUser, setCurrentUser]     = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter]               = useState('all');
  const [isLoading, setIsLoading]         = useState(true);

  // ─── Auth ────────────────────────────────────────────────
  useEffect(() => {
    const stored = localStorage.getItem('currentUser');
    if (!stored) { navigate('/login'); return; }
    const user = JSON.parse(stored);
    if (user.role !== 'worker') { navigate('/login'); return; }
    setCurrentUser(user);
  }, [navigate]);

  // ─── Fetch ───────────────────────────────────────────────
  const fetchNotifications = useCallback(async (userId) => {
    try {
      const res = await fetch(`${API}/notifications/${userId}`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Lỗi tải thông báo:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    const userId = currentUser.id || currentUser._id;
    fetchNotifications(userId);
    const interval = setInterval(() => fetchNotifications(userId), 30000);
    return () => clearInterval(interval);
  }, [currentUser, fetchNotifications]);

  // ─── Actions ─────────────────────────────────────────────
  const markAsRead = async (notifId) => {
    await fetch(`${API}/notifications/${notifId}/read`, { method: 'PUT' });
    setNotifications(prev => prev.map(n => n._id === notifId ? { ...n, isRead: true } : n));
  };

  const markAllAsRead = async () => {
    const userId = currentUser.id || currentUser._id;
    await fetch(`${API}/notifications/read-all/${userId}`, { method: 'PUT' });
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const deleteNotification = async (notifId) => {
    await fetch(`${API}/notifications/${notifId}`, { method: 'DELETE' });
    setNotifications(prev => prev.filter(n => n._id !== notifId));
  };

  // ─── Filter ──────────────────────────────────────────────
  const filtered = (() => {
    if (filter === 'all')    return notifications;
    if (filter === 'unread') return notifications.filter(n => !n.isRead);
    return notifications.filter(n => TYPE_CONFIG[n.type]?.filterKey === filter);
  })();

  const unreadCount = notifications.filter(n => !n.isRead).length;

  if (!currentUser) return <div style={{ padding: '40px' }}>Đang tải...</div>;

  // ─── Render ──────────────────────────────────────────────
  return (
    <div className="app-container">
      <Sidebar role="worker" />

      <main className="main-content">
        <Header title="Thông Báo Công Việc" />

        <div className="dashboard-body">
          <div className="notifications-container">

            {/* Header */}
            <div className="notifications-header">
              <div className="header-content">
                <h2>Hộp thư thông báo</h2>
                {unreadCount > 0 && <span className="badge-unread">{unreadCount}</span>}
              </div>
              {unreadCount > 0 && (
                <button className="btn-mark-all" onClick={markAllAsRead}>
                  Đánh dấu tất cả là đã đọc
                </button>
              )}
            </div>

            {/* Filters */}
            <div className="filter-section" style={{ marginBottom: '24px' }}>
              {/* Giao diện nút bấm cho Máy tính */}
              <div className="filter-buttons desktop-filters">
                {[
                  { key: 'all',       label: 'Tất cả' },
                  { key: 'unread',    label: 'Chưa đọc' },
                  { key: 'new_task',  label: 'Việc mới giao' },
                  { key: 'rating',    label: 'Đánh giá nhận được' },
                  { key: 'completed', label: 'Đã hoàn thành' },
                  { key: 'announcement', label: 'Thông báo chung' },
                ].map(f => (
                  <button
                    key={f.key}
                    className={`filter-btn ${filter === f.key ? 'active' : ''}`}
                    onClick={() => setFilter(f.key)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Giao diện Dropdown cho Điện thoại */}
              <div className="mobile-filters">
                <select 
                  className="filter-dropdown"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                >
                  <option value="all">Tất cả</option>
                  <option value="unread">Chưa đọc</option>
                  <option value="new_task">Việc mới giao</option>
                  <option value="rating">Đánh giá nhận được</option>
                  <option value="completed">Đã hoàn thành</option>
                  <option value="announcement">Thông báo chung</option>
                </select>
              </div>
            </div>

            {/* List */}
            <div className="notifications-list">
              {isLoading ? (
                <div className="empty-state">
                  <i className="fa-solid fa-circle-notch fa-spin"></i>
                  <p>Đang tải thông báo...</p>
                </div>
              ) : filtered.length > 0 ? (
                filtered.map((notif) => {
                  const cfg = TYPE_CONFIG[notif.type] || { icon: 'fa-bell', color: 'blue' };
                  return (
                    <div
                      key={notif._id}
                      className={`notification-item ${!notif.isRead ? 'unread' : ''} type-${notif.type}`}
                    >
                      <div className={`notification-icon icon-${cfg.color}`}>
                        <i className={`fa-solid ${cfg.icon}`}></i>
                      </div>

                      <div className="notification-content">
                        <div className="notification-title">
                          {notif.title}
                          {!notif.isRead && <span className="dot-unread"></span>}
                        </div>
                        <p className="notification-message">{notif.message}</p>
                        <span className="notification-time">{formatTime(notif.createdAt)}</span>
                      </div>

                      <div className="notification-actions">
                        {!notif.isRead && (
                          <button
                            className="action-btn read-btn"
                            onClick={() => markAsRead(notif._id)}
                            title="Đánh dấu là đã đọc"
                          >
                            <i className="fa-solid fa-check"></i>
                          </button>
                        )}
                        <button
                          className="action-btn delete-btn"
                          onClick={() => deleteNotification(notif._id)}
                          title="Xóa"
                        >
                          <i className="fa-solid fa-trash-alt"></i>
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty-state">
                  <i className="fa-solid fa-bell-slash"></i>
                  <p>Bạn không có thông báo nào vào lúc này.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}