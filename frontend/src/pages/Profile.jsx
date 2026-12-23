import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Building2, Calendar, Star, Lock, CheckCircle2, ArrowLeft, Sparkles, Download } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { getRoleBadges, getHighestBadge } from '../utils/badges';
import BadgeEmblem from '../components/BadgeEmblem';
import { getCertificateId } from '../utils/certificate';

export default function Profile() {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/listings/my')
      .then((res) => setListings(res.data.listings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const isDonor = user?.role === 'donor';
  const completedItems = listings.filter((item) => item.status === 'Delivered');
  const completedCount = completedItems.length;
  const totalMeals = completedItems.reduce((sum, item) => sum + (item.servings || 0), 0);
  const certificateId = getCertificateId(user);
  const verificationPayload = JSON.stringify({
    app: 'Trupti',
    certificateId,
    name: user?.name || '',
    role: user?.role || '',
  });

  const roleBadges = getRoleBadges(user?.role);
  const highestBadge = getHighestBadge(user?.role, completedCount);
  const nextBadge = roleBadges.find((b) => completedCount < b.threshold);
  const progressPercent = nextBadge
    ? Math.min(100, Math.round((completedCount / nextBadge.threshold) * 100))
    : 100;

  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U';
  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : 'Active Member';

  const recentReviews = completedItems
    .filter((item) => (isDonor ? item.volunteerRating : item.donorRatingForVolunteer))
    .slice(0, 5);

  const formatUnit = (count) => {
    if (isDonor) return count === 1 ? 'donation' : 'donations';
    return count === 1 ? 'delivery' : 'deliveries';
  };

  const handleDownloadCertificate = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1000;
    canvas.height = 620;
    const ctx = canvas.getContext('2d');

    // Soft gradient background
    const bgGrad = ctx.createLinearGradient(0, 0, 1000, 620);
    bgGrad.addColorStop(0, '#ffffff');
    bgGrad.addColorStop(1, '#f0fdf4');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1000, 620);

    // Borders
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 14;
    ctx.strokeRect(24, 24, 952, 572);
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 3;
    ctx.strokeRect(40, 40, 920, 540);

    // Header
    ctx.fillStyle = '#16a34a';
    ctx.font = 'bold 26px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TRUPTI • COMMUNITY IMPACT CERTIFICATE', 500, 105);

    ctx.fillStyle = '#64748b';
    ctx.font = '18px Inter, Arial, sans-serif';
    ctx.fillText('PROUDLY PRESENTED TO', 500, 165);

    // Name
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 46px Inter, Arial, sans-serif';
    ctx.fillText(user?.name || 'Community Member', 500, 230);

    // Role & City
    ctx.fillStyle = '#0d9488';
    ctx.font = 'bold 22px Inter, Arial, sans-serif';
    ctx.fillText(
      `${isDonor ? 'Food Donor' : 'Volunteer / NGO'} • ${user?.city || 'Community'}`,
      500,
      275
    );

    // Stats Box
    ctx.fillStyle = '#ecfdf5';
    ctx.fillRect(160, 320, 680, 120);
    ctx.strokeStyle = '#86efac';
    ctx.lineWidth = 2;
    ctx.strokeRect(160, 320, 680, 120);

    ctx.fillStyle = '#15803d';
    ctx.font = 'bold 34px Inter, Arial, sans-serif';
    ctx.fillText(`${totalMeals} Meals ${isDonor ? 'Shared' : 'Delivered'}`, 500, 372);

    ctx.fillStyle = '#334155';
    ctx.font = '18px Inter, Arial, sans-serif';
    ctx.fillText(
      `${completedCount} Completed ${isDonor ? 'Donations' : 'Deliveries'} • Highest Badge: ${
        highestBadge ? highestBadge.label : 'Rising Member'
      }`,
      500,
      414
    );

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText(`Certificate ID: ${certificateId}`, 500, 475);

    // Draw actual unlocked badge emblem cleanly in bottom-right (zero overlap)
    if (highestBadge) {
      const paletteMap = {
        emerald: { start: '#10b981', end: '#047857', stroke: '#a7f3d0' },
        royal: { start: '#2563eb', end: '#1e3a8a', stroke: '#fbbf24' },
        purple: { start: '#9333ea', end: '#581c87', stroke: '#fbbf24' },
        teal: { start: '#0d9488', end: '#115e59', stroke: '#fbbf24' },
        orange: { start: '#f97316', end: '#b45309', stroke: '#fde047' },
      };
      const pal = paletteMap[highestBadge.palette] || paletteMap.emerald;
      const cx = 860;
      const cy = 505;
      const grad = ctx.createLinearGradient(cx - 40, cy - 40, cx + 40, cy + 40);
      grad.addColorStop(0, pal.start);
      grad.addColorStop(1, pal.end);

      ctx.save();
      ctx.fillStyle = grad;
      ctx.strokeStyle = pal.stroke;
      ctx.lineWidth = 4;
      ctx.beginPath();
      if (highestBadge.shape === 'hexagon') {
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 2;
          const px = cx + 40 * Math.cos(angle);
          const py = cy + 40 * Math.sin(angle);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.moveTo(cx, cy - 40);
        ctx.lineTo(cx + 36, cy - 26);
        ctx.lineTo(cx + 36, cy + 2);
        ctx.quadraticCurveTo(cx + 36, cy + 28, cx, cy + 42);
        ctx.quadraticCurveTo(cx - 36, cy + 28, cx - 36, cy + 2);
        ctx.lineTo(cx - 36, cy - 26);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();

      // Inner checkmark / star icon
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 12, cy + 2);
      ctx.lineTo(cx - 3, cy + 12);
      ctx.lineTo(cx + 15, cy - 9);
      ctx.stroke();
      ctx.restore();
    }

    // Footer (shifted slightly left so it never touches the badge)
    ctx.fillStyle = '#64748b';
    ctx.font = '16px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      `Issued on ${new Date().toLocaleDateString()} • 100% Zero-Funds Surplus Food Network`,
      440,
      520
    );

    // Direct instant download via Blob
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Trupti-Impact-Certificate-${(user?.name || 'member').replace(/\s+/g, '-')}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  return (
    <div className="container dashboard fade-slide-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '16px' }}>
        <Link to={isDonor ? '/donor' : '/volunteer'} className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> Back to Dashboard
        </Link>
        <button type="button" className="btn btn-primary btn-sm" onClick={handleDownloadCertificate}>
          <Download size={15} /> Download Impact Certificate
        </button>
      </div>

      {/* Richer Hero Profile Header */}
      <div className="profile-hero-card">
        <div className="profile-banner" />
        <div className="profile-hero-body">
          <div className="profile-avatar-overlap">{initial}</div>
          <div className="profile-header-info">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h1>{user?.name}</h1>
              <span className="badge badge-veg">
                {isDonor ? 'Donor' : 'Volunteer / NGO'}
              </span>
            </div>

            <div className="profile-meta-row">
              <span>
                <MapPin size={14} /> {user?.city}
              </span>
              {!isDonor && user?.organizationName && (
                <span>
                  <Building2 size={14} /> {user.organizationName}
                </span>
              )}
              <span>
                <Calendar size={14} /> Member since {memberSince}
              </span>
              <span>
                <CheckCircle2 size={14} /> Certificate ID: <strong>{certificateId}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Impact Stats Row */}
      <div className="stats-grid" style={{ marginTop: '20px' }}>
        <div className="stat-card">
          <div className="stat-value">{loading ? '—' : completedCount}</div>
          <div className="stat-label">
            {isDonor ? 'Total Delivered Donations' : 'Total Pickups Completed'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{loading ? '—' : totalMeals}</div>
          <div className="stat-label">{isDonor ? 'Total Meals Shared' : 'Meals Delivered'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">
            {user?.totalRatings > 0 ? `${user.trustScore} / 5` : 'New'}
          </div>
          <div className="stat-label">
            {isDonor ? 'Trust Score' : 'Average Volunteer Rating'} ({user?.totalRatings || 0} ratings)
          </div>
        </div>
      </div>

      <section className="profile-section certificate-verification-section">
        <div>
          <h2>Certificate Verification</h2>
          <p>
            Scan this QR code to verify the Trupti certificate ID, member name, and role.
          </p>
          <div className="certificate-id-display">{certificateId}</div>
        </div>
        <div className="certificate-qr-card">
          <QRCodeSVG value={verificationPayload} size={132} level="M" includeMargin />
        </div>
      </section>

      {/* Holopin-Style Badge Showcase */}
      <section className="profile-section">
        <h2 style={{ marginBottom: '6px' }}>Collectible Impact Badges</h2>
        <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginBottom: '14px' }}>
          Complete more {isDonor ? 'donations' : 'deliveries'} to unlock every Trupti emblem.
        </p>

        {/* Next Badge Progress Bar */}
        <div className="progress-card">
          <div className="progress-header">
            {nextBadge ? (
              <span>
                <strong>
                  {completedCount} / {nextBadge.threshold}
                </strong>{' '}
                completed — {nextBadge.threshold - completedCount} more{' '}
                {formatUnit(nextBadge.threshold - completedCount)} to unlock{' '}
                <strong>{nextBadge.label}</strong>!
              </span>
            ) : (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#15803d', fontWeight: 700 }}>
                <Sparkles size={16} /> All {isDonor ? 'Donor' : 'Volunteer'} badges unlocked!
              </span>
            )}
            <span className="progress-pct">{progressPercent}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPercent}%` }} />
          </div>
        </div>

        <div className="badges-grid">
          {roleBadges.map((badge) => {
            const unlocked = completedCount >= badge.threshold;
            const remaining = Math.max(0, badge.threshold - completedCount);

            return (
              <div
                key={badge.id}
                className={`badge-showcase-card ${unlocked ? 'unlocked' : 'locked'}`}
              >
                <div className="badge-status-row">
                  {unlocked ? (
                    <span className="badge-unlocked-tag">
                      <CheckCircle2 size={13} /> Unlocked
                    </span>
                  ) : (
                    <span className="badge-locked-tag">
                      <Lock size={13} /> Locked
                    </span>
                  )}
                </div>

                <div className="badge-emblem-wrap">
                  <BadgeEmblem badge={badge} locked={!unlocked} size="lg" />
                </div>

                <h3>{badge.label}</h3>
                <p className="badge-desc">{badge.description}</p>

                {!unlocked && (
                  <div className="badge-progress">
                    {remaining} more {formatUnit(remaining)} to unlock
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Recent Ratings / Reviews */}
      {recentReviews.length > 0 && (
        <section className="profile-section">
          <h2 style={{ marginBottom: '14px' }}>Recent Ratings &amp; Reviews</h2>
          <div className="reviews-list">
            {recentReviews.map((item) => {
              const score = isDonor ? item.volunteerRating : item.donorRatingForVolunteer;
              const note = isDonor ? item.volunteerFeedback : item.donorFeedbackForVolunteer;
              const reviewer = isDonor
                ? item.claimedBy?.name || 'Volunteer'
                : item.donorId?.name || 'Donor';

              return (
                <div key={item._id} className="review-card">
                  <div className="review-top">
                    <strong>{item.title}</strong>
                    <span className="trust-pill" style={{ marginTop: 0 }}>
                      <Star size={13} fill="currentColor" /> {score} / 5
                    </span>
                  </div>
                  {note && <p className="review-note">&ldquo;{note}&rdquo;</p>}
                  <div className="review-by">
                    Rated by {reviewer} • {new Date(item.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
