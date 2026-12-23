import { useEffect, useRef, useState } from 'react';
import { X, Send } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { markChatSeen } from '../utils/chatUnread';

export default function ChatModal({ listing, onClose }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);

  const fetchMessages = async () => {
    if (!listing?._id) return;
    try {
      const { data } = await api.get(`/listings/${listing._id}/messages`);
      const msgs = data.messages || [];
      setMessages(msgs);
      markChatSeen(listing._id, msgs, user?._id);
    } catch {
      // Ignore transient poll errors
    }
  };

  useEffect(() => {
    if (!listing?._id) return;
    fetchMessages();
    const timer = setInterval(fetchMessages, 4000);
    return () => clearInterval(timer);
  }, [listing?._id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!listing) return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    setError('');
    try {
      const { data } = await api.post(`/listings/${listing._id}/messages`, { text });
      setMessages(data.messages || []);
      setText('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="lightbox-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="chat-modal" onClick={(e) => e.stopPropagation()}>
        <div className="chat-header">
          <div>
            <strong>Chat — {listing.title}</strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
              Coordinate pickup ({listing.status})
            </div>
          </div>
          <button type="button" className="chat-close-btn" onClick={onClose} aria-label="Close chat">
            <X size={18} />
          </button>
        </div>

        <div className="chat-body">
          {messages.length === 0 ? (
            <div className="chat-empty">
              No messages yet. Say hi to coordinate pickup!
            </div>
          ) : (
            messages.map((msg, idx) => {
              const isMine = msg.senderId === user?._id;
              return (
                <div key={msg._id || idx} className={`chat-bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                  <div className={`chat-bubble ${isMine ? 'mine' : 'theirs'}`}>
                    <div className="chat-sender">
                      {isMine ? 'You' : `${msg.senderName} (${msg.senderRole})`}
                    </div>
                    <div>{msg.text}</div>
                    <div className="chat-time">
                      {new Date(msg.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {error && <div className="inline-error" style={{ padding: '0 14px 6px' }}>{error}</div>}

        <form className="chat-footer" onSubmit={handleSend}>
          <input
            type="text"
            placeholder="Type a message (e.g., At the main gate)..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={sending || !text.trim()}>
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}
