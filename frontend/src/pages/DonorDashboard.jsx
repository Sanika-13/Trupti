import { useEffect, useState } from 'react';
import { Plus, MapPin, Star, Trash2, CheckCircle2, Phone, Send, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getImageUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ImageModal from '../components/ImageModal';
import ChatModal from '../components/ChatModal';
import BadgeEmblem from '../components/BadgeEmblem';
import { getHighestBadge } from '../utils/badges';
import { getUnreadChatCount, markChatSeen } from '../utils/chatUnread';

export default function DonorDashboard() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('All');
  const [message, setMessage] = useState({ type: '', text: '' });

  // Form state
  const [form, setForm] = useState({
    title: '',
    category: 'Veg',
    servings: '',
    quantity: '',
    cookedAt: '',
    bestBefore: '',
    area: '',
    city: user?.city || '',
    address: '',
    lat: '',
    lng: '',
    freshlyCooked: false,
    hygienicStorage: false,
    noSpoilage: false,
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');

  // Rating state per listing
  const [ratingInputs, setRatingInputs] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeChatListing, setActiveChatListing] = useState(null);

  const fetchMyDonations = async () => {
    try {
      const { data } = await api.get('/listings/my');
      setListings(data.listings);
    } catch {
      setMessage({ type: 'error', text: 'Failed to load your donations.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyDonations();
  }, []);

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocation is not supported by your browser.');
      return;
    }
    setGpsStatus('Fetching GPS coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }));
        setGpsStatus('GPS location attached!');
      },
      () => {
        setGpsStatus('Location permission denied. Area & City will be used instead.');
      }
    );
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage({ type: '', text: '' });

    if (!imageFile) {
      setMessage({ type: 'error', text: 'Please upload or capture a food photo.' });
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        fd.append(key, val);
      });
      fd.append('image', imageFile);

      await api.post('/listings', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setMessage({ type: 'success', text: 'Surplus food posted! Volunteers nearby can now claim it.' });
      setShowForm(false);
      setForm({
        title: '',
        category: 'Veg',
        servings: '',
        quantity: '',
        cookedAt: '',
        bestBefore: '',
        area: '',
        city: user?.city || '',
        address: '',
        lat: '',
        lng: '',
        freshlyCooked: false,
        hygienicStorage: false,
        noSpoilage: false,
      });
      setImageFile(null);
      setPreviewUrl('');
      setGpsStatus('');
      fetchMyDonations();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.message || 'Failed to post food listing.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/listings/${id}`);
      setListings((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not delete listing.' });
    }
  };

  const handleSharePin = async (listingId) => {
    try {
      await api.patch(`/listings/${listingId}/share-pin`);
      setMessage({ type: 'success', text: 'Pickup PIN sent to volunteer!' });
      fetchMyDonations();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not send Pickup PIN.' });
    }
  };

  const handleRateVolunteer = async (listingId) => {
    const input = ratingInputs[listingId] || { rating: 5, feedback: '' };
    try {
      await api.post(`/listings/${listingId}/rate`, {
        rating: input.rating || 5,
        feedback: input.feedback || '',
      });
      setMessage({ type: 'success', text: 'Thank you for rating the volunteer!' });
      fetchMyDonations();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to submit rating.' });
    }
  };

  const totalDonations = listings.length;
  const deliveredListings = listings.filter((l) => l.status === 'Delivered');
  const mealsShared = deliveredListings.reduce((sum, l) => sum + (l.servings || 0), 0);
  const activePosts = listings.filter((l) => ['Available', 'Claimed'].includes(l.status)).length;
  const donorBadge = getHighestBadge('donor', deliveredListings.length);

  const filteredListings =
    filter === 'All'
      ? listings
      : filter === 'Active'
      ? listings.filter((l) => ['Available', 'Claimed'].includes(l.status))
      : listings.filter((l) => l.status === filter);

  return (
    <div className="container dashboard fade-slide-in">
      <div className="dash-header">
        <div>
          <h1>Donor Dashboard</h1>
          <div className="trust-pill">
            <Star size={14} fill="currentColor" />
            {user?.totalRatings > 0
              ? `Trust Score: ${user.trustScore} / 5 (${user.totalRatings} ratings)`
              : 'New Donor (No ratings yet)'}
          </div>
          {donorBadge && (
            <Link to="/profile" className="mini-emblem-pill" title="View all badges">
              <BadgeEmblem badge={donorBadge} size="sm" />
              <span>{donorBadge.label}</span>
            </Link>
          )}
        </div>

        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          <Plus size={18} />
          {showForm ? 'Close Form' : 'Donate Surplus Food'}
        </button>
      </div>

      {message.text && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {message.text}
        </div>
      )}

      {/* 3 Clickable Stat Cards */}
      <div className="stats-grid">
        <div className="stat-card clickable" onClick={() => setFilter('All')}>
          <div className="stat-value">{totalDonations}</div>
          <div className="stat-label">Total Donations</div>
        </div>
        <div className="stat-card clickable" onClick={() => setFilter('Delivered')}>
          <div className="stat-value">{mealsShared}</div>
          <div className="stat-label">Meals Shared</div>
        </div>
        <div className="stat-card clickable" onClick={() => setFilter('Active')}>
          <div className="stat-value">{activePosts}</div>
          <div className="stat-label">Active Posts</div>
        </div>
      </div>

      {/* Post Surplus Food Form */}
      {showForm && (
        <div className="modal-card" style={{ marginTop: '24px' }}>
          <h2 style={{ marginBottom: '16px' }}>Post Surplus Food</h2>
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-row">
              <div className="form-group">
                <label>Food Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Veg Pulao & Dal"
                  required
                />
              </div>
              <div className="form-group">
                <label>Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  <option value="Veg">Veg</option>
                  <option value="Non-Veg">Non-Veg</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Approx. Servings (People) *</label>
                <input
                  type="number"
                  min="1"
                  value={form.servings}
                  onChange={(e) => setForm({ ...form, servings: e.target.value })}
                  placeholder="e.g., 25"
                  required
                />
              </div>
              <div className="form-group">
                <label>Quantity Description *</label>
                <input
                  type="text"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  placeholder="e.g., 25 plates / 2 big vessels"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Cooked Time *</label>
                <input
                  type="datetime-local"
                  value={form.cookedAt}
                  onChange={(e) => setForm({ ...form, cookedAt: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Best Before / Pickup Deadline *</label>
                <input
                  type="datetime-local"
                  value={form.bestBefore}
                  onChange={(e) => setForm({ ...form, bestBefore: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Area / Locality *</label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="e.g., Kothrud"
                  required
                />
              </div>
              <div className="form-group">
                <label>City *</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  placeholder="e.g., Pune"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Full Pickup Address / Landmark *</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="Building name, gate number, landmark (shared only after claimed)"
                required
              />
            </div>

            <div>
              <button type="button" className="btn btn-outline btn-sm" onClick={handleUseLocation}>
                <MapPin size={15} /> Use My Current GPS Location (Optional)
              </button>
              {gpsStatus && (
                <span style={{ marginLeft: '10px', fontSize: '0.85rem', color: '#15803d' }}>
                  {gpsStatus}
                </span>
              )}
            </div>

            <div className="form-group">
              <label>Food Photo (Upload or Camera) *</label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageChange}
                required
              />
              {previewUrl && <img src={previewUrl} alt="Food preview" className="preview-img" />}
            </div>

            <div className="checklist-box">
              <strong style={{ fontSize: '0.9rem' }}>Food Safety Self-Declaration *</strong>
              <label className="check-item">
                <input
                  type="checkbox"
                  checked={form.freshlyCooked}
                  onChange={(e) => setForm({ ...form, freshlyCooked: e.target.checked })}
                  required
                />
                Food is freshly cooked and safe for human consumption
              </label>
              <label className="check-item">
                <input
                  type="checkbox"
                  checked={form.hygienicStorage}
                  onChange={(e) => setForm({ ...form, hygienicStorage: e.target.checked })}
                  required
                />
                Stored cleanly, covered, and handled hygienically
              </label>
              <label className="check-item">
                <input
                  type="checkbox"
                  checked={form.noSpoilage}
                  onChange={(e) => setForm({ ...form, noSpoilage: e.target.checked })}
                  required
                />
                No foul smell, discoloration, or spoilage
              </label>
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting...' : 'Publish Food Listing'}
            </button>
          </form>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="tabs">
        {['All', 'Available', 'Claimed', 'Picked Up', 'Delivered', 'Expired'].map((tab) => (
          <button
            key={tab}
            className={`tab-btn ${filter === tab ? 'active' : ''}`}
            onClick={() => setFilter(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* My Donations List */}
      {loading ? (
        <p>Loading your donations...</p>
      ) : filteredListings.length === 0 ? (
        <div className="empty-state">
          No donations in this category yet. Click &ldquo;Donate Surplus Food&rdquo; to post one!
        </div>
      ) : (
        <div className="cards-grid">
          {filteredListings.map((item) => (
            <div key={item._id} className="food-card">
              <img
                src={getImageUrl(item.imageUrl)}
                alt={item.title}
                className="food-img"
                onClick={() =>
                  setSelectedImage({ src: getImageUrl(item.imageUrl), alt: item.title })
                }
              />
              <div className="food-body">
                <div className="food-top">
                  <div className="food-title">{item.title}</div>
                  <span className={`badge ${item.category === 'Veg' ? 'badge-veg' : 'badge-nonveg'}`}>
                    {item.category}
                  </span>
                </div>

                <div className="food-meta">
                  <span>
                    <strong>Servings:</strong> {item.servings} ({item.quantity})
                  </span>
                  <span>
                    <strong>Location:</strong> {item.area}, {item.city}
                  </span>
                  <span>
                    <strong>Best Before:</strong> {new Date(item.bestBefore).toLocaleString()}
                  </span>
                  <span>
                    <strong>Status:</strong>{' '}
                    <span
                      className={`badge ${
                        item.status === 'Delivered'
                          ? 'badge-delivered'
                          : item.status === 'Expired'
                          ? 'badge-expired'
                          : 'badge-status'
                      }`}
                    >
                      {item.status}
                    </span>
                  </span>
                </div>

                {item.status === 'Available' && (
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(item._id)}
                  >
                    <Trash2 size={14} /> Cancel / Delete Post
                  </button>
                )}

                {item.status === 'Claimed' && item.claimedBy && (
                  <>
                    <div className="info-box">
                      <strong>Claimed By:</strong> {item.claimedBy.name}
                      {item.claimedBy.organizationName ? ` (${item.claimedBy.organizationName})` : ''}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '4px' }}>
                        <Phone size={13} /> {item.claimedBy.phone}
                      </div>
                    </div>
                    <div className="pin-box">PICKUP PIN: {item.pickupPin}</div>
                    {item.pinShared ? (
                      <div style={{ fontSize: '0.82rem', color: '#15803d', fontWeight: 600, textAlign: 'center' }}>
                        ✓ Pickup PIN sent to volunteer
                      </div>
                    ) : (
                      <button
                        className="btn btn-amber btn-sm"
                        onClick={() => handleSharePin(item._id)}
                      >
                        <Send size={14} /> Send Pickup PIN to Volunteer
                      </button>
                    )}
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        markChatSeen(item._id, item.messages, user?._id);
                        setActiveChatListing(item);
                      }}
                    >
                      <MessageCircle size={14} /> Chat with Volunteer
                      {getUnreadChatCount(item, user?._id) > 0 && (
                        <span className="chat-unread-badge">
                          {getUnreadChatCount(item, user?._id)}
                        </span>
                      )}
                    </button>
                  </>
                )}

                {item.status === 'Picked Up' && item.claimedBy && (
                  <button
                    className="btn btn-outline btn-sm"
                    onClick={() => {
                      markChatSeen(item._id, item.messages, user?._id);
                      setActiveChatListing(item);
                    }}
                  >
                    <MessageCircle size={14} /> Chat with Volunteer
                    {getUnreadChatCount(item, user?._id) > 0 && (
                      <span className="chat-unread-badge">
                        {getUnreadChatCount(item, user?._id)}
                      </span>
                    )}
                  </button>
                )}

                {item.status === 'Delivered' && (
                  <div className="info-box-delivered">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#15803d', fontWeight: 600 }}>
                      <CheckCircle2 size={15} /> Delivered Successfully
                    </div>
                    {item.deliveredTo && (
                      <p style={{ marginTop: '6px' }}>
                        <strong>📍 Distributed to:</strong> {item.deliveredTo}
                      </p>
                    )}

                    {item.volunteerRating && (
                      <p style={{ marginTop: '6px' }}>
                        <strong>Volunteer Feedback:</strong> {'⭐'.repeat(item.volunteerRating)}{' '}
                        {item.volunteerFeedback && `— "${item.volunteerFeedback}"`}
                      </p>
                    )}

                    {item.donorRatingForVolunteer ? (
                      <p style={{ marginTop: '6px' }}>
                        <strong>Your Rating for Volunteer:</strong>{' '}
                        {'⭐'.repeat(item.donorRatingForVolunteer)}
                      </p>
                    ) : (
                      <div style={{ marginTop: '10px', borderTop: '1px solid #e2e8f0', paddingTop: '8px' }}>
                        <strong style={{ fontSize: '0.82rem' }}>Rate Volunteer Pickup:</strong>
                        <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                          <select
                            value={ratingInputs[item._id]?.rating || 5}
                            onChange={(e) =>
                              setRatingInputs({
                                ...ratingInputs,
                                [item._id]: {
                                  ...ratingInputs[item._id],
                                  rating: Number(e.target.value),
                                },
                              })
                            }
                          >
                            {[5, 4, 3, 2, 1].map((n) => (
                              <option key={n} value={n}>
                                {n} ⭐
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Optional note..."
                            style={{ flex: 1, padding: '4px 8px', borderRadius: '6px', border: '1px solid #cbd5e1' }}
                            value={ratingInputs[item._id]?.feedback || ''}
                            onChange={(e) =>
                              setRatingInputs({
                                ...ratingInputs,
                                [item._id]: {
                                  ...ratingInputs[item._id],
                                  feedback: e.target.value,
                                },
                              })
                            }
                          />
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleRateVolunteer(item._id)}
                          >
                            Rate
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ImageModal
        src={selectedImage?.src}
        alt={selectedImage?.alt}
        onClose={() => setSelectedImage(null)}
      />

      <ChatModal
        listing={activeChatListing}
        onClose={() => setActiveChatListing(null)}
      />
    </div>
  );
}
