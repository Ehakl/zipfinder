import React from 'react';

export default function Header() {
  return (
    <div className="zipfinder-header">
      <div className="header-badge-row">
        <span className="platform-tag">Extension</span>
        <span className="live-api-tag">
          <span className="pulse-dot"></span>
          Zippopotam.us Live
        </span>
      </div>
      <h2 className="component-title">
        <span className="title-icon">📍</span>
        ZIP Code & City Lookup
      </h2>
      <p className="component-subtitle">
        Instant postal codes, coordinates, and interactive map preview.
      </p>
    </div>
  );
}
