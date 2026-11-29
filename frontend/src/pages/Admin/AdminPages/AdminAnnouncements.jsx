import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../../components/Sidebar/Sidebar';
import Header from '../../../components/Header/Header';
import './AdminPages.css';

const AUDIENCE_LABEL = { all: 'Tất cả', student: 'Sinh viên', worker: 'Thợ kỹ thuật' };

export default function AdminAnnouncements() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ title: '', message: '', audience: 'all' });
  const [isSending, setIsSending] = useState(false);
  const [history, setHistory] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const user = localStorage.getItem('currentUser');
    if (!user) {
      navigate('/login');
      return;
    }
    if (JSON.parse(user).role !== 'admin') {
      navigate('/admin-dashboard');
      return;
    }
    fetchHistory();
  }, [navigate]);

  const fetchHistory = async () => {
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/notifications/announcements`);
      if (response.ok) setHistory(await response.json());
    } catch (error) {
      console.error('Lỗi tải lịch sử thông báo:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.message.trim()) {
      alert('Vui lòng nhập tiêu đề và nội dung!');
      return;
    }
    if (!window.confirm(`Gửi thông báo này đến: ${AUDIENCE_LABEL[formData.audience]}?`)) return;

    setIsSending(true);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/notifications/announcements`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (response.ok) {
        alert(`Đã gửi thông báo đến ${data.count} người!`);
        setFormData({ title: '', message: '', audience: 'all' });
        fetchHistory();
      } else {
        alert(data.message || 'Gửi thông báo thất bại!');
      }
    } catch (error) {
      console.error('Lỗi gửi thông báo:', error);
      alert('Đã xảy ra lỗi khi gửi thông báo!');
    } finally {
      setIsSending(false);
    }
  };

  const audienceOf = (roles) =>
    roles.length > 1 ? AUDIENCE_LABEL.all : AUDIENCE_LABEL[roles[0]] || roles[0];

  return (
    <div className="app-container">
      <Sidebar role="admin" />
      <main className="main-content">
        <Header title="Thông Báo Chung" />
        <div className="dashboard-body">
          <div className="worker-form">
            <h3>Tạo thông báo mới</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Tiêu đề</label>
                  <input
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleInputChange}
                    placeholder="Ví dụ: Cúp nước ngày 01/12"
                    maxLength={150}
                  />
                </div>
                <div className="form-group">
                  <label>Gửi đến</label>
                  <select name="audience" value={formData.audience} onChange={handleInputChange}>
                    <option value="all">Tất cả (sinh viên & thợ)</option>
                    <option value="student">Chỉ sinh viên</option>
                    <option value="worker">Chỉ thợ kỹ thuật</option>
                  </select>
                </div>
              </div>

              <div className="form-group full-width">
                <label>Nội dung</label>
                <textarea
                  name="message"
                  value={formData.message}
                  onChange={handleInputChange}
                  placeholder="Nhập nội dung thông báo..."
                  style={{ minHeight: '120px' }}
                ></textarea>
              </div>

              <div style={{ marginTop: '20px' }}>
                <button type="submit" className="btn-primary" disabled={isSending}>
                  <i className="fa-solid fa-paper-plane"></i> {isSending ? 'Đang gửi...' : 'Gửi thông báo'}
                </button>
              </div>
            </form>
          </div>

          <div className="worker-list">
            <div className="table-header">
              <h3>Thông báo đã gửi ({history.length})</h3>
            </div>

            {history.length > 0 ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tiêu đề</th>
                    <th>Nội dung</th>
                    <th>Gửi đến</th>
                    <th>Đã đọc</th>
                    <th>Ngày gửi</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={`${h.createdAt}-${h.title}`}>
                      <td className="ticket-title">{h.title}</td>
                      <td style={{ whiteSpace: 'pre-line' }}>{h.message}</td>
                      <td>{audienceOf(h.roles)}</td>
                      <td>{h.readCount}/{h.count}</td>
                      <td>{new Date(h.createdAt).toLocaleString('vi-VN')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="empty-state">
                {isLoading ? 'Đang tải dữ liệu...' : 'Chưa gửi thông báo nào.'}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
