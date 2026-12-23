import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ArrowLeft, CheckCheck, ChevronRight } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('readNotifIds') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    api
      .get('/listings/notifications')
      .then((res) => setNotifications(res.data.notifications || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const persistRead = (next) => {
    setReadIds(next);
    localStorage.setItem('readNotifIds', JSON.stringify(next.slice(-100)));
    window.dispatchEvent(new Event('notificationsUpdated'));
  };

  const handleOpenNotification = (notif) => {
    setSelectedNotif(notif);
    if (!readIds.includes(notif.id)) {
      persistRead([...readIds, notif.id]);
    }
  };

  const handleMarkAllRead = () => {
    const allIds = Array.from(new Set([...readIds, ...notifications.map((n) => n.id)]));
    persistRead(allIds);
  };

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;
  const dashboardPath = user?.role === 'donor' ? '/donor' : '/volunteer';

  return (
    <div className="container dashboard fade-slide-in">
      <div className="dash-header">
        <div>
          <Link to={dashboardPath} className="btn btn-outline btn-sm" style={{ marginBottom: '12px' }}>
            <ArrowLeft size={15} /> Back to Dashboard
          </Link>
          <h1 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Bell size={24} color="#16a34a" /> Notifications
            {unreadCount > 0 && (
              <span className="badge badge-veg">{unreadCount} unread</span>
            )}
          </h1>
        </div>

        {!selectedNotif && unreadCount > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={handleMarkAllRead}>
            <CheckCheck size={16} /> Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <p>Loading notifications...</p>
      ) : selectedNotif ? (
        <div className="notif-detail-card fade-slide-in">
          <div className="notif-detail-top">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSelectedNotif(null)}
            >
              <ArrowLeft size={15} /> Back to Inbox
            </button>
            <span className="notif-detail-time">
              {new Date(selectedNotif.createdAt).toLocaleString()}
            </span>
          </div>

          <h2 className="notif-detail-title">{selectedNotif.title}</h2>
          <p className="notif-detail-body">{selectedNotif.body}</p>

          <div style={{ marginTop: '20px' }}>
            <Link to={dashboardPath} className="btn btn-primary btn-sm">
              Go to {user?.role === 'donor' ? 'Donor' : 'Volunteer'} Dashboard
            </Link>
          </div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">
          You have no notifications right now.
        </div>
      ) : (
        <div className="notif-page-list">
          {notifications.map((n) => {
            const isRead = readIds.includes(n.id);
            return (
              <div
                key={n.id}
                className={`notif-page-item ${isRead ? 'read' : 'unread'}`}
                onClick={() => handleOpenNotification(n)}
              >
                <div className="notif-page-head">
                  <div className="notif-page-title-wrap">
                    {!isRead && <span className="notif-unread-dot" />}
                    <span className="notif-page-title">{n.title}</span>
                    {!isRead && <span className="notif-new-pill">New</span>}
                  </div>
                  <div className="notif-page-meta">
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                    <ChevronRight size={16} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
