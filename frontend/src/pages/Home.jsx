import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartHandshake,
  Truck,
  ShieldCheck,
  ArrowRight,
  UtensilsCrossed,
  MapPin,
  Award,
  Sparkles,
  Mail,
  Utensils,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import ImpactMetricsStrip from '../components/ImpactMetricsStrip';

export default function Home() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalMealsRescued: 0,
    activeDonations: 0,
    completedDeliveries: 0,
  });
  const [highlights, setHighlights] = useState({
    recentRescues: [],
    topCities: [],
    topRescuers: [],
  });

  useEffect(() => {
    api
      .get('/listings/stats')
      .then((res) => setStats(res.data))
      .catch(() => {});
    api
      .get('/listings/highlights')
      .then((res) => setHighlights(res.data))
      .catch(() => {});
  }, []);

  return (
    <div className="home-page">
      <section className="hero">
        <div className="container hero-inner">
          <span className="hero-badge">Zero Food Waste • Community Driven</span>
          <h1>Turn Surplus Food into Meals That Matter</h1>
          <p className="hero-sub">
            Connect households, hotels, and events with nearby Volunteers &amp; NGOs so fresh
            extra food reaches people in need—instead of the bin.
          </p>

          <div className="hero-actions">
            {user ? (
              <Link
                to={user.role === 'donor' ? '/donor' : '/volunteer'}
                className="btn btn-primary btn-lg"
              >
                Go to My Dashboard <ArrowRight size={18} />
              </Link>
            ) : (
              <>
                <Link to="/register?role=donor" className="btn btn-primary btn-lg">
                  <HeartHandshake size={18} /> Donate Surplus Food
                </Link>
                <Link to="/register?role=volunteer" className="btn btn-amber btn-lg">
                  <Truck size={18} /> Join as Volunteer / NGO
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="stats-section">
        <div className="container stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.totalMealsRescued}</div>
            <div className="stat-label">Total Meals Rescued</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.activeDonations}</div>
            <div className="stat-label">Active Donations Right Now</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.completedDeliveries}</div>
            <div className="stat-label">Completed Deliveries</div>
          </div>
        </div>
      </section>

      <div className="container">
        <ImpactMetricsStrip mealsRescued={stats.totalMealsRescued} />
      </div>

      {/* Zero-Funds Pledge Callout */}
      <section className="container" style={{ marginBottom: '28px' }}>
        <div className="pledge-banner">
          <div className="pledge-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <strong>100% Zero-Funds • Food-Only Community Model</strong>
            <p>
              Inspired by hyperlocal volunteer networks—no cash donations, no middlemen. Only
              verified surplus food delivered directly to shelters and communities in need.
            </p>
          </div>
        </div>
      </section>

      <section className="how-section">
        <div className="container">
          <h2 className="section-title">How Trupti Works</h2>
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-icon">
                <UtensilsCrossed size={24} />
              </div>
              <h3>1. Donors Post Surplus Food</h3>
              <p>
                Upload a photo, servings count, best-before time, pickup area, and confirm our
                3-point food safety checklist.
              </p>
            </div>
            <div className="step-card">
              <div className="step-icon">
                <Truck size={24} />
              </div>
              <h3>2. Volunteers Claim &amp; Pick Up</h3>
              <p>
                Verified volunteers &amp; NGOs find nearby food, claim it atomically, and verify
                handover with a 4-digit Pickup PIN.
              </p>
            </div>
            <div className="step-card">
              <div className="step-icon">
                <ShieldCheck size={24} />
              </div>
              <h3>3. Delivered &amp; Rated</h3>
              <p>
                Volunteers deliver meals to people in need and rate food freshness—building a
                two-way community trust score.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Rescues Feed */}
      {highlights.recentRescues.length > 0 && (
        <section className="community-section">
          <div className="container">
            <h2 className="section-title">Recent Food Rescues</h2>
            <div className="rescues-grid">
              {highlights.recentRescues.map((item) => (
                <div key={item._id} className="rescue-card">
                  <div className="rescue-top">
                    <strong>{item.title}</strong>
                    <span className="badge badge-veg">{item.servings} meals</span>
                  </div>
                  <div className="rescue-meta">
                    <MapPin size={13} /> {item.area}, {item.city}
                  </div>
                  {item.deliveredTo && (
                    <div className="rescue-dest">Delivered to: {item.deliveredTo}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* City Chapters & Top Rescuers Leaderboard */}
      {(highlights.topCities.length > 0 || highlights.topRescuers.length > 0) && (
        <section className="community-section" style={{ paddingBottom: '64px' }}>
          <div className="container leaderboard-grid">
            <div className="leaderboard-card">
              <h3>
                <MapPin size={18} color="#16a34a" /> Active City Chapters
              </h3>
              <div className="leaderboard-list">
                {highlights.topCities.map((c, idx) => (
                  <div key={c._id} className="leaderboard-row">
                    <span>
                      <strong>#{idx + 1}</strong> {c._id}
                    </span>
                    <span className="leaderboard-stat">
                      {c.totalMeals} meals ({c.deliveries} drives)
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="leaderboard-card">
              <h3>
                <Award size={18} color="#f59e0b" /> Top Rescuers Leaderboard
              </h3>
              <div className="leaderboard-list">
                {highlights.topRescuers.map((r, idx) => (
                  <div key={r._id} className="leaderboard-row">
                    <span>
                      <strong>#{idx + 1}</strong> {r.name}
                      {r.organizationName ? ` (${r.organizationName})` : ''}
                    </span>
                    <span className="leaderboard-stat">
                      {r.totalMeals} meals ({r.deliveries} pickups)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Rich Dark Footer */}
      <footer className="footer-dark">
        <div className="container footer-dark-grid">
          <div>
            <div className="footer-dark-brand">
              <Utensils size={20} /> Trupti
            </div>
            <p className="footer-dark-desc">
              Connecting surplus food from homes, hotels, and events with nearby volunteers and
              NGOs—zero funds, pure community impact.
            </p>
          </div>

          <div>
            <h4>Quick Links</h4>
            <ul className="footer-dark-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/donor">Donor Dashboard</Link></li>
              <li><Link to="/volunteer">Volunteer Dashboard</Link></li>
              <li><Link to="/login">Login / Register</Link></li>
            </ul>
          </div>

          <div>
            <h4>Contact &amp; Mission</h4>
            <ul className="footer-dark-links">
              <li>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Mail size={14} /> support@trupti.org
                </span>
              </li>
              <li>100% Zero-Funds Food Rescue</li>
            </ul>
          </div>
        </div>

        <div className="footer-dark-bottom">
          <div className="container">
            Made with ❤️ for Zero Food Waste • Trupti © {new Date().getFullYear()}
          </div>
        </div>
      </footer>
    </div>
  );
}
