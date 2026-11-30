import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../../components/Sidebar/Sidebar';
import Header from '../../../components/Header/Header';
import './AdminPages.css';

// Đánh giá của sinh viên được lưu trong ticket.rating (POST /tickets/:id/rate)
export default function ComplaintManagement() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState(null);
  const [starFilter, setStarFilter] = useState('all'); // 'all' | '5' | '4' | '3' | 'low'

  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    if (!user) {
      navigate('/login');
      return;
    }
    const parsedUser = JSON.parse(user);
    if (parsedUser.role !== 'admin') {
      navigate('/admin-dashboard');
      return;
    }
    fetchReviews();
  }, [navigate]);

  const fetchReviews = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/tickets?includeArchived=true`);
      if (response.ok) {
        const data = await response.json();
        const rated = (data || [])
          .filter((t) => t.rating?.score)
          .sort((a, b) => new Date(b.rating.ratedAt) - new Date(a.rating.ratedAt));
        setReviews(rated);
      }
    } catch (error) {
      console.error('Lỗi tải đánh giá:', error);
      setReviews([]);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) =>
    dateString ? new Date(dateString).toLocaleDateString('vi-VN') : '---';
  const formatId = (id) => 'QF-' + id.substring(id.length - 4).toUpperCase();

  const renderStars = (score) =>
    [1, 2, 3, 4, 5].map((star) => (
      <i
        key={star}
        className="fa-solid fa-star"
        style={{ color: star <= score ? '#f59e0b' : '#e2e8f0', marginRight: '2px' }}
      ></i>
    ));

  const countBy = (fn) => reviews.filter(fn).length;
  const starFilters = [
    { key: 'all', label: 'Tất cả', fn: () => true },
    { key: '5', label: '5 sao', fn: (t) => t.rating.score === 5 },
    { key: '4', label: '4 sao', fn: (t) => t.rating.score === 4 },
    { key: '3', label: '3 sao', fn: (t) => t.rating.score === 3 },
    { key: 'low', label: '1 - 2 sao', fn: (t) => t.rating.score <= 2 },
  ];
  const activeFilter = starFilters.find((f) => f.key === starFilter);
  const filteredReviews = reviews.filter(activeFilter.fn);

  const avgScore = reviews.length
    ? (reviews.reduce((sum, t) => sum + t.rating.score, 0) / reviews.length).toFixed(1)
    : null;

  return (
    <div className="app-container">
      <Sidebar role="admin" />
      <main className="main-content">
        <Header title="Quản lý Đánh Giá" />
        <div className="dashboard-body">
          {/* Filter */}
          <div className="filter-section">
            <div className="filter-buttons">
              {starFilters.map((f) => (
                <button
                  key={f.key}
                  className={`filter-btn ${starFilter === f.key ? 'active' : ''}`}
                  onClick={() => setStarFilter(f.key)}
                >
                  {f.label} ({countBy(f.fn)})
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="table-section">
            <div className="table-header">
              <h3>
                Danh sách đánh giá ({filteredReviews.length})
                {avgScore && (
                  <span style={{ fontSize: '14px', fontWeight: 500, color: '#64748b', marginLeft: '12px' }}>
                    Trung bình toàn hệ thống: <strong style={{ color: '#f59e0b' }}>{avgScore}</strong>/5
                  </span>
                )}
              </h3>
            </div>

            {filteredReviews.length > 0 ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Mã</th>
                    <th>Sinh viên</th>
                    <th>Thợ</th>
                    <th>Sự cố</th>
                    <th>Số sao</th>
                    <th>Ngày đánh giá</th>
                    <th>Hành động</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReviews.map((t) => (
                    <tr key={t._id}>
                      <td className="ticket-id">{formatId(t._id)}</td>
                      <td>{t.studentId?.fullName || 'N/A'}</td>
                      <td>{t.workerId?.fullName || 'N/A'}</td>
                      <td className="ticket-title">{t.title} — Phòng {t.room}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{renderStars(t.rating.score)}</td>
                      <td>{formatDate(t.rating.ratedAt)}</td>
                      <td>
                        <button className="btn-view-detail" onClick={() => setSelectedReview(t)}>
                          Xem
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                {isLoading ? 'Đang tải dữ liệu...' : 'Chưa có đánh giá nào.'}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Detail Modal */}
      {selectedReview && (
        <div className="modal-overlay" onClick={() => setSelectedReview(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Chi Tiết Đánh Giá</h2>
              <p>Mã: {formatId(selectedReview._id)}</p>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <div className="form-group">
                  <label>Sinh viên</label>
                  <input type="text" value={selectedReview.studentId?.fullName || 'N/A'} readOnly />
                </div>
                <div className="form-group">
                  <label>Thợ phụ trách</label>
                  <input
                    type="text"
                    value={
                      selectedReview.workerId?.fullName
                        ? `${selectedReview.workerId.fullName} (${selectedReview.workerId.specialty || 'N/A'})`
                        : 'N/A'
                    }
                    readOnly
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Sự cố</label>
                  <input type="text" value={`${selectedReview.title} — Phòng ${selectedReview.room}`} readOnly />
                </div>
                <div className="form-group">
                  <label>Ngày đánh giá</label>
                  <input type="text" value={formatDate(selectedReview.rating.ratedAt)} readOnly />
                </div>
              </div>

              <div className="form-group full-width">
                <label>Số sao</label>
                <div style={{ fontSize: '20px' }}>
                  {renderStars(selectedReview.rating.score)}
                  <span style={{ fontSize: '14px', color: '#64748b', marginLeft: '8px' }}>
                    ({selectedReview.rating.score}/5)
                  </span>
                </div>
              </div>

              <div className="form-group full-width">
                <label>Lời nhận xét</label>
                <textarea
                  value={selectedReview.rating.comment || '(Sinh viên không để lại nhận xét)'}
                  readOnly
                ></textarea>
              </div>

              <div className="modal-actions">
                <button className="btn-close" onClick={() => setSelectedReview(null)}>
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
