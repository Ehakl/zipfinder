import React from 'react';

export default function MapCard({ mapEmbedUrl, selectedSubZip }) {
  return (
    <div className="section-card map-card">
      <div className="card-header">
        <h4>🗺️ Interactive Geographic Map</h4>
        {selectedSubZip && (
          <span className="subzip-indicator">
            Showing: {selectedSubZip.postalCode}
          </span>
        )}
      </div>
      <div className="map-container">
        {mapEmbedUrl ? (
          <iframe
            title="Location Map"
            src={mapEmbedUrl}
            className="map-iframe"
            loading="lazy"
          />
        ) : (
          <div className="map-fallback">Map preview unavailable</div>
        )}
      </div>
    </div>
  );
}
