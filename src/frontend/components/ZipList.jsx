import React from 'react';

export default function ZipList({
  resultData,
  selectedSubZip,
  setSelectedSubZip,
  onCopy,
  copiedField
}) {
  if (!resultData) return null;

  // Render for City Lookup: list of all ZIP codes in city
  if (resultData.type === 'CITY_LOOKUP') {
    const postalCodes = resultData.postalCodes || [];
    return (
      <div className="section-card zips-card">
        <div className="card-header">
          <h4>📮 Resolved ZIP Codes ({postalCodes.length})</h4>
          <span className="hint-text">Click any ZIP code to inspect coordinates</span>
        </div>
        <div className="zip-codes-grid">
          {postalCodes.map((item, idx) => {
            const isSelected = selectedSubZip?.postalCode === item.postalCode;
            return (
              <div
                key={idx}
                className={`zip-code-item ${isSelected ? 'selected' : ''}`}
                onClick={() => setSelectedSubZip(item)}
              >
                <div className="zip-item-top">
                  <span className="zip-item-code">{item.postalCode}</span>
                  <button
                    type="button"
                    className="zip-item-copy"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCopy(item.postalCode, `zip-${idx}`);
                    }}
                  >
                    {copiedField === `zip-${idx}` ? '✓' : '📋'}
                  </button>
                </div>
                <div className="zip-item-coords">
                  {item.latitude.toFixed(3)}°, {item.longitude.toFixed(3)}°
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Render for Postal Code Lookup: associated places if multiple
  if (resultData.type === 'POSTAL_CODE_LOOKUP' && resultData.places?.length > 1) {
    return (
      <div className="section-card zips-card">
        <div className="card-header">
          <h4>📍 Associated Places ({resultData.places.length})</h4>
        </div>
        <div className="places-list">
          {resultData.places.map((place, idx) => (
            <div key={idx} className="place-item">
              <span className="place-item-name">{place.placeName}</span>
              <span className="place-item-state">{place.state} ({place.stateAbbr})</span>
              <span className="place-item-coords">{place.latitude}°, {place.longitude}°</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
