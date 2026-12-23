import { useEffect, useState } from 'react';
import { MapPin, Star, Clock, Phone, Navigation, CheckCircle2, Bell, MessageCircle, List, Map as MapIcon, Flame } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getImageUrl } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ImageModal from '../components/ImageModal';
import ChatModal from '../components/ChatModal';
import FoodMap from '../components/FoodMap';
import BadgeEmblem from '../components/BadgeEmblem';
import ImpactMetricsStrip from '../components/ImpactMetricsStrip';
import { getHighestBadge } from '../utils/badges';
import { getUnreadChatCount, markChatSeen } from '../utils/chatUnread';
import { formatCountdown, isExpiringSoon } from '../utils/countdown';

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('available');
  const [viewMode, setViewMode] = useState('list');
  const [pickupFilter, setPickupFilter] = useState('All');
  const [available, setAvailable] = useState([]);
  const [myPickups, setMyPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  // Filters
  const [cityFilter, setCityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [coords, setCoords] = useState(null);
  const [expiringSoonOnly, setExpiringSoonOnly] = useState(false);
  const [now, setNow] = useState(Date.now());

  // Per-card PIN & rating inputs
  const [pinInputs, setPinInputs] = useState({});
  const [pinErrors, setPinErrors] = useState({});
  const [verifyingPinId, setVerifyingPinId] = useState(null);
  const [deliveredToInputs, setDeliveredToInputs] = useState({});
  const [ratingInputs, setRatingInputs] = useState({});
  const [selectedImage, setSelectedImage] = useState(null);
  const [activeChatListing, setActiveChatListing] = useState(null);

  const fetchAvailable = async (customCoords = coords) => {
    try {
      setFetchError('');
      const params = {};
      if (cityFilter.trim()) params.city = cityFilter.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (customCoords) {
        params.lat = customCoords.lat;
        params.lng = customCoords.lng;
      }
      const { data } = await api.get('/listings', { params });
      setAvailable(data.listings);
    } catch {
      setFetchError('Failed to load available food listings.');
    }
  };

  const fetchMyPickups = async () => {
    try {
      const { data } = await api.get('/listings/my');
      setMyPickups(data.listings);
    } catch {
      // Handled gracefully if empty
    }
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchAvailable(), fetchMyPickups()]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [categoryFilter]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleFindNearest = () => {
    if (!navigator.geolocation) {
      setMessage({ type: 'error', text: 'Geolocation is not supported by your browser.' });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(nextCoords);
        fetchAvailable(nextCoords);
        setMessage({ type: 'success', text: 'Sorted by nearest available food!' });
      },
      () => {
        setMessage({ type: 'error', text: 'Location permission denied. Use the City filter instead.' });
      }
    );
  };

  const handleClaim = async (id) => {
    setMessage({ type: '', text: '' });
    try {
      await api.patch(`/listings/${id}/claim`);
      setMessage({ type: 'success', text: 'Food claimed! Check "My Pickups" for donor contact & address.' });
      await Promise.all([fetchAvailable(), fetchMyPickups()]);
      setActiveTab('pickups');
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not claim listing.' });
      fetchAvailable();
    }
  };

  const handleCancelClaim = async (id) => {
    try {
      await api.patch(`/listings/${id}/cancel-claim`);
      setMessage({ type: 'success', text: 'Claim cancelled. Food is available for other volunteers.' });
      await Promise.all([fetchAvailable(), fetchMyPickups()]);
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not cancel claim.' });
    }
  };

  const handleVerifyPickup = async (id) => {
    const pin = (pinInputs[id] || '').trim();
    if (!pin) {
      setPinErrors((prev) => ({ ...prev, [id]: 'Enter the 4-digit Pickup PIN from the donor.' }));
      return;
    }
    setPinErrors((prev) => ({ ...prev, [id]: '' }));
    setVerifyingPinId(id);
    try {
      await api.patch(`/listings/${id}/pickup`, { pin });
      setMessage({ type: 'success', text: 'Pickup verified! Please deliver safely to people in need.' });
      fetchMyPickups();
    } catch (err) {
      setPinErrors((prev) => ({
        ...prev,
        [id]: err.response?.data?.message || 'Incorrect Pickup PIN. Please ask the donor.',
      }));
    } finally {
      setVerifyingPinId(null);
    }
  };

  const handleMarkDelivered = async (id) => {
    const deliveredTo = deliveredToInputs[id] || 'Homeless / Street Community';
    try {
      await api.patch(`/listings/${id}/deliver`, { deliveredTo });
      setMessage({ type: 'success', text: 'Marked as Delivered! Please rate food freshness below.' });
      fetchMyPickups();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Could not update status.' });
    }
  };

  const handleRateDonor = async (id) => {
    const input = ratingInputs[id] || { rating: 5, feedback: '' };
    try {
      await api.post(`/listings/${id}/rate`, {
        rating: input.rating || 5,
        feedback: input.feedback || '',
      });
      setMessage({ type: 'success', text: 'Rating submitted! Thank you for your service.' });
      fetchMyPickups();
    } catch (err) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to submit rating.' });
    }
  };

  const pickupsCompleted = myPickups.filter((p) => p.status === 'Delivered').length;
  const mealsDelivered = myPickups
    .filter((p) => p.status === 'Delivered')
    .reduce((sum, p) => sum + (p.servings || 0), 0);
  const activeClaims = myPickups.filter((p) => ['Claimed', 'Picked Up'].includes(p.status)).length;
  const volunteerBadge = getHighestBadge('volunteer', pickupsCompleted);
  const filteredAvailable = expiringSoonOnly
    ? available.filter((item) => isExpiringSoon(item.bestBefore, now))
    : available;

  const filteredPickups =
    pickupFilter === 'All'
      ? myPickups
      : pickupFilter === 'Active Claims'
      ? myPickups.filter((p) => ['Claimed', 'Picked Up'].includes(p.status))
      : myPickups.filter((p) => p.status === pickupFilter);

  const jumpToPickups = (filterName) => {
    setActiveTab('pickups');
    setPickupFilter(filterName);
  };

  return (
    <div className="container dashboard fade-slide-in">
      <div className="dash-header">
        <div>
          <h1>Volunteer / NGO Dashboard</h1>
          <div className="trust-pill">
            <Star size={14} fill="currentColor" />
            {user?.totalRatings > 0
              ? `Volunteer Rating: ${user.trustScore} / 5 (${user.totalRatings} ratings)`
              : 'Verified Volunteer'}
          </div>
          {volunteerBadge && (
            <Link to="/profile" className="mini-emblem-pill" title="View all badges">
              <BadgeEmblem badge={volunteerBadge} size="sm" />
              <span>{volunteerBadge.label}</span>
            </Link>
          )}
        </div>
      </div>

      {!loading && fetchError && <div className="alert alert-error">{fetchError}</div>}

      {message.text && (
        <div className={`alert ${message.type === 'error' ? 'alert-error' : 'alert-success'}`}>
          {message.text}
        </div>
      )}

      <div className="stats-grid">
        <div className="stat-card clickable" onClick={() => jumpToPickups('Delivered')}>
          <div className="stat-value">{pickupsCompleted}</div>
          <div className="stat-label">Pickups Completed</div>
        </div>
        <div className="stat-card clickable" onClick={() => jumpToPickups('Delivered')}>
          <div className="stat-value">{mealsDelivered}</div>
          <div className="stat-label">Meals Delivered</div>
        </div>
        <div className="stat-card clickable" onClick={() => jumpToPickups('Active Claims')}>
          <div className="stat-value">{activeClaims}</div>
          <div className="stat-label">Active Claims</div>
        </div>
      </div>

      <ImpactMetricsStrip mealsRescued={mealsDelivered} />

      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'available' ? 'active' : ''}`}
          onClick={() => setActiveTab('available')}
        >
          Available Food Nearby ({available.length})
        </button>
        <button
          className={`tab-btn ${activeTab === 'pickups' ? 'active' : ''}`}
          onClick={() => setActiveTab('pickups')}
        >
          My Pickups ({myPickups.length})
        </button>
      </div>

      {activeTab === 'available' ? (
        <>
          <div className="filter-bar">
            <div className="filter-search-group">
              <input
                type="text"
                placeholder="Filter by City (e.g., Pune)..."
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
              />
              <button className="btn btn-outline btn-sm" onClick={() => fetchAvailable()}>
                Search
              </button>
            </div>

            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              <option value="Veg">Veg Only</option>
              <option value="Non-Veg">Non-Veg</option>
            </select>

            <button className="btn btn-amber btn-sm" onClick={handleFindNearest}>
              <MapPin size={15} /> Nearest to Me
            </button>

            <button
              type="button"
              className={`filter-chip ${expiringSoonOnly ? 'active' : ''}`}
              onClick={() => setExpiringSoonOnly((prev) => !prev)}
            >
              <Flame size={14} /> Expiring Soon
            </button>

            <div className="view-toggle">
              <button
                type="button"
                className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setViewMode('list')}
              >
                <List size={15} /> List
              </button>
              <button
                type="button"
                className={`btn btn-sm ${viewMode === 'map' ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setViewMode('map')}
              >
                <MapIcon size={15} /> Map
              </button>
            </div>
          </div>

          {coords && (
            <div className="gps-indicator">
              <MapPin size={15} />
              <span>Showing distance from your location</span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ height: '28px', padding: '0 10px', marginLeft: '6px' }}
                onClick={() => {
                  setCoords(null);
                  fetchAvailable(null);
                }}
              >
                Reset
              </button>
            </div>
          )}

          {loading ? (
            <p>Loading nearby food...</p>
          ) : filteredAvailable.length === 0 ? (
            <div className="empty-state">
              No available surplus food right now. Check back soon or clear filters!
            </div>
          ) : viewMode === 'map' ? (
            <FoodMap listings={filteredAvailable} userCoords={coords} onClaim={handleClaim} />
          ) : (
            <div className="cards-grid">
              {filteredAvailable.map((item) => (
                <div
                  key={item._id}
                  className={`food-card ${isExpiringSoon(item.bestBefore, now) ? 'urgent-card' : ''}`}
                >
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
                      <div style={{ display: 'flex', gap: '5px', alignItems: 'center', flexWrap: 'wrap' }}>
                        {isExpiringSoon(item.bestBefore, now) && (
                          <span className="expiring-soon-badge">
                            <Flame size={12} /> Expiring Soon
                          </span>
                        )}
                        <span
                          className={`badge ${item.category === 'Veg' ? 'badge-veg' : 'badge-nonveg'}`}
                        >
                          {item.category}
                        </span>
                      </div>
                    </div>

                    <div className="food-meta">
                      <span>
                        <strong>Servings:</strong> {item.servings} ({item.quantity})
                      </span>
                      <span>
                        <MapPin size={13} style={{ display: 'inline' }} /> {item.area}, {item.city}
                        {item.distanceKm !== null && (
                          <>
                            {' '}
                            <span className="distance-badge">{item.distanceKm} km away</span>
                          </>
                        )}
                      </span>
                      <span>
                        <Clock size={13} style={{ display: 'inline' }} />{' '}
                        {formatCountdown(item.bestBefore, now)}
                      </span>
                      <span>
                        <strong>Donor:</strong> {item.donor?.name}{' '}
                        {item.donor?.totalRatings > 0 ? `(⭐ ${item.donor.trustScore})` : '(New)'}
                      </span>
                    </div>

                    <button
                      className="btn btn-primary btn-full"
                      onClick={() => handleClaim(item._id)}
                    >
                      Claim Pickup
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {myPickups
            .filter((item) => item.status === 'Claimed' && item.pinShared && item.pickupPin)
            .map((item) => (
              <div key={`notif-${item._id}`} className="pin-notif-banner">
                <Bell size={16} />
                <span>
                  Donor shared Pickup PIN for <strong>{item.title}</strong>:{' '}
                  <strong className="pin-notif-code">{item.pickupPin}</strong>
                </span>
              </div>
            ))}

          <div className="tabs" style={{ marginTop: 0 }}>
            {['All', 'Active Claims', 'Picked Up', 'Delivered'].map((subTab) => (
              <button
                key={subTab}
                className={`tab-btn ${pickupFilter === subTab ? 'active' : ''}`}
                onClick={() => setPickupFilter(subTab)}
              >
                {subTab}
              </button>
            ))}
          </div>

          {filteredPickups.length === 0 ? (
            <div className="empty-state">
              No pickups in &ldquo;{pickupFilter}&rdquo; right now.
            </div>
          ) : (
            <div className="cards-grid">
              {filteredPickups.map((item) => (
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
                  <span
                    className={`badge ${
                      item.status === 'Delivered' ? 'badge-delivered' : 'badge-status'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="info-box">
                  <div>
                    <strong>Donor:</strong> {item.donorId?.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '3px' }}>
                    <Phone size={13} /> {item.donorId?.phone}
                  </div>
                  <div style={{ marginTop: '3px' }}>
                    <strong>Address:</strong> {item.address}, {item.area}, {item.city}
                  </div>
                  <a
                    href={
                      item.location?.lat
                        ? `https://www.google.com/maps/search/?api=1&query=${item.location.lat},${item.location.lng}`
                        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            `${item.address}, ${item.area}, ${item.city}`
                          )}`
                    }
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      marginTop: '6px',
                      color: '#16a34a',
                      fontWeight: 600,
                      textDecoration: 'none',
                    }}
                  >
                    <Navigation size={13} /> Open in Google Maps
                  </a>
                </div>

                {item.status === 'Claimed' && (
                  <div className="form-stack">
                    {item.pinShared && item.pickupPin && (
                      <div className="pin-notif-inline">
                        <Bell size={14} /> Donor sent PIN: <strong>{item.pickupPin}</strong>
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="4-digit PIN"
                        style={{
                          flex: 1,
                          minWidth: 0,
                          padding: '8px 10px',
                          borderRadius: '8px',
                          border: `1px solid ${pinErrors[item._id] ? '#dc2626' : '#cbd5e1'}`,
                        }}
                        value={pinInputs[item._id] || ''}
                        onChange={(e) => {
                          setPinInputs({ ...pinInputs, [item._id]: e.target.value });
                          if (pinErrors[item._id]) {
                            setPinErrors((prev) => ({ ...prev, [item._id]: '' }));
                          }
                        }}
                      />
                      <button
                        className="btn btn-primary btn-sm"
                        disabled={verifyingPinId === item._id}
                        onClick={() => handleVerifyPickup(item._id)}
                      >
                        {verifyingPinId === item._id ? 'Verifying...' : 'Confirm Pickup'}
                      </button>
                    </div>
                    {pinErrors[item._id] && (
                      <div className="inline-error">{pinErrors[item._id]}</div>
                    )}
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        markChatSeen(item._id, item.messages, user?._id);
                        setActiveChatListing(item);
                      }}
                    >
                      <MessageCircle size={14} /> Chat with Donor
                      {getUnreadChatCount(item, user?._id) > 0 && (
                        <span className="chat-unread-badge">
                          {getUnreadChatCount(item, user?._id)}
                        </span>
                      )}
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleCancelClaim(item._id)}
                    >
                      Cancel Claim
                    </button>
                  </div>
                )}

                {item.status === 'Picked Up' && (
                  <div className="form-stack">
                    <div className="form-group">
                      <label style={{ fontSize: '0.8rem' }}>Distributed To:</label>
                      <select
                        value={deliveredToInputs[item._id] || 'Homeless / Street Community'}
                        onChange={(e) =>
                          setDeliveredToInputs({
                            ...deliveredToInputs,
                            [item._id]: e.target.value,
                          })
                        }
                      >
                        <option value="Homeless / Street Community">Homeless / Street Community</option>
                        <option value="Night Shelter">Night Shelter</option>
                        <option value="Orphanage">Orphanage</option>
                        <option value="Old-Age Home">Old-Age Home</option>
                        <option value="Slum Community">Slum Community</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <button
                      className="btn btn-primary btn-full"
                      onClick={() => handleMarkDelivered(item._id)}
                    >
                      Mark as Delivered
                    </button>
                    <button
                      className="btn btn-outline btn-sm"
                      onClick={() => {
                        markChatSeen(item._id, item.messages, user?._id);
                        setActiveChatListing(item);
                      }}
                    >
                      <MessageCircle size={14} /> Chat with Donor
                      {getUnreadChatCount(item, user?._id) > 0 && (
                        <span className="chat-unread-badge">
                          {getUnreadChatCount(item, user?._id)}
                        </span>
                      )}
                    </button>
                  </div>
                )}

                {item.status === 'Delivered' && (
                  <div className="info-box-delivered">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', color: '#15803d', fontWeight: 600 }}>
                      <CheckCircle2 size={15} /> Delivered ({item.servings} meals)
                    </div>
                    {item.deliveredTo && (
                      <p style={{ marginTop: '6px' }}>
                        <strong>📍 Distributed to:</strong> {item.deliveredTo}
                      </p>
                    )}
                    {item.volunteerRating ? (
                      <p style={{ marginTop: '6px' }}>
                        <strong>Your Rating:</strong> {'⭐'.repeat(item.volunteerRating)}{' '}
                        {item.volunteerFeedback && `— "${item.volunteerFeedback}"`}
                      </p>
                    ) : (
                      <div style={{ marginTop: '8px' }}>
                        <strong style={{ fontSize: '0.82rem' }}>Rate Food Freshness:</strong>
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
                            placeholder="Freshness note..."
                            style={{
                              flex: 1,
                              padding: '4px 8px',
                              borderRadius: '6px',
                              border: '1px solid #cbd5e1',
                            }}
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
                            onClick={() => handleRateDonor(item._id)}
                          >
                            Submit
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
        </>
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
