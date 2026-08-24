import React from 'react';

export default function LocationHero({ resultData, primaryCoords, onCopy, copiedField }) {
  if (!resultData) return null;

  const isPostal = resultData.type === 'POSTAL_CODE_LOOKUP';
  const placeTitle = isPostal
    ? (resultData.primaryPlace?.placeName || resultData.postalCode)
    : (resultData.placeName || resultData.postalCodes?.[0]?.placeName);

  const stateText = isPostal
    ? `${resultData.primaryPlace?.state || ''} (${resultData.primaryPlace?.stateAbbr || ''})`
    : `${resultData.state || ''} (${resultData.stateAbbr || ''})`;

  return (
    <div className="location-hero-card">
      <div className="hero-top-row">
        <div className="hero-titles">
          <div className="hero-badge-group">
            <span className="type-badge">
              {isPostal ? '📮 Postal Code Result' : '🏙️ City / State Result'}
            </span>
            <span className="latency-badge">⚡ {resultData.latencyMs}ms</span>
          </div>
          <h3 className="place-name">{placeTitle}</h3>
          <div className="region-meta">
            <span className="state-badge">{stateText}</span>
            <span className="country-badge">
              🇺🇸 {resultData.country} ({resultData.countryCode})
            </span>
          </div>
        </div>

        {/* Metric Tag */}
        <div className="metric-tag">
          {isPostal ? (
            <div className="big-zip-display">
              <span className="label">ZIP CODE</span>
              <span className="val">{resultData.postalCode}</span>
              <button
                type="button"
                className="copy-chip-btn"
                onClick={() => onCopy(resultData.postalCode, 'main-zip')}
              >
                {copiedField === 'main-zip' ? '✓ Copied' : 'Copy'}
              </button>
            </div>
          ) : (
            <div className="big-zip-display">
              <span className="label">POSTAL CODES</span>
              <span className="val">{resultData.postalCodes?.length || 0}</span>
              <span className="sub">in this city</span>
            </div>
          )}
        </div>
      </div>

      {/* Coordinates */}
      {primaryCoords && (
        <div className="geo-meta-grid">
          <div className="geo-cell">
            <span className="cell-label">Latitude</span>
            <span className="cell-val">{primaryCoords.lat.toFixed(4)}° N</span>
          </div>
          <div className="geo-cell">
            <span className="cell-label">Longitude</span>
            <span className="cell-val">{primaryCoords.lng.toFixed(4)}° W</span>
          </div>
          <div className="geo-cell actions-cell">
            <button
              type="button"
              className="cell-action-btn"
              onClick={() => onCopy(`${primaryCoords.lat}, ${primaryCoords.lng}`, 'coords')}
            >
              {copiedField === 'coords' ? '✓ Copied' : '📋 Copy Coordinates'}
            </button>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${primaryCoords.lat},${primaryCoords.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="cell-action-link"
            >
              ↗ Google Maps
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
