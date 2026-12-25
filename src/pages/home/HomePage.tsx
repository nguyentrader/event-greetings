import { Link, NavLink } from 'react-router-dom'
import {
  Sparkles,
  ArrowUpRight,
} from 'lucide-react'

import { occasions } from '../../constants/occasions'

export default function HomePage() {
  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  return (
    <div className="public-home">
      <header className="public-header">
        <Link to="/" className="brand public-brand">
          <div className="brand-mark">
            <Sparkles size={21} />
          </div>

          <strong>Event Greetings</strong>
        </Link>

        <nav>
          <button onClick={() => scrollToSection('discover')}>
            Discover
          </button>

          <button onClick={() => scrollToSection('about')}>
            About
          </button>
        </nav>

        <NavLink to="/admin/login" className="public-login">
          Administration <ArrowUpRight size={16} />
        </NavLink>
      </header>

      <section className="hero-section">
        <div className="hero-content">
          <div className="hero-label">
            <Sparkles size={15} />
            A PLATFORM FOR EVERY OCCASION
          </div>

          <h1>
            Every occasion deserves
            <span> a beautiful greeting.</span>
          </h1>

          <p>
            Discover meaningful greetings and thoughtfully designed
            experiences for every special moment.
          </p>

          <button
            className="primary-button hero-button"
            onClick={() => scrollToSection('discover')}
          >
            Explore occasions <ArrowUpRight size={17} />
          </button>
        </div>

        <div className="hero-decoration">
          <div className="hero-orbit orbit-one" />
          <div className="hero-orbit orbit-two" />

          <div className="hero-center">
            <Sparkles size={48} />
          </div>

          <div className="floating-note note-one">✦</div>
          <div className="floating-note note-two">♡</div>
          <div className="floating-note note-three">✧</div>
        </div>
      </section>

      <section className="discover-section" id="discover">
        <div className="section-heading">
          <div>
            <div className="eyebrow">CELEBRATE EVERY MOMENT</div>
            <h2>Occasions worth celebrating.</h2>
          </div>

          <p>
            One platform. Countless ways to share your best wishes.
          </p>
        </div>

        <div className="occasion-grid">
          {occasions.map((occasion) => (
            <Link
              to={`/${occasion.id}`}
              className={`occasion-card ${occasion.color}`}
              key={occasion.id}
            >
              <div className="occasion-art">{occasion.symbol}</div>

              <div>
                <span>{occasion.label}</span>
                <h3>{occasion.name}</h3>
                <p>{occasion.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <footer className="public-footer" id="about">
        <strong>Event Greetings</strong>
        <span>Extending the finest wishes to all.</span>
      </footer>
    </div>
  )
}