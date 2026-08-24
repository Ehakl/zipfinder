import React from 'react';

export default function NluTab({ activeQuery, parsedInfo, resultData, stateNames = {} }) {
  return (
    <div className="nlu-view">
      <div className="section-card">
        <div className="card-header">
          <h4>Query & Entity Breakdown</h4>
          <span className="tag-status">Parsed</span>
        </div>

        <div className="nlu-grid">
          <div className="nlu-cell">
            <span className="nlu-label">Search Query</span>
            <div className="nlu-val-box query-box">"{activeQuery}"</div>
          </div>

          <div className="nlu-cell">
            <span className="nlu-label">Detected Intent</span>
            <div className="nlu-val-box">
              <span className={`intent-tag ${parsedInfo?.intent || 'UNKNOWN'}`}>
                {parsedInfo?.intent || 'UNKNOWN'}
              </span>
            </div>
          </div>

          <div className="nlu-cell">
            <span className="nlu-label">Matched Pattern</span>
            <div className="nlu-val-box">
              <code>{parsedInfo?.matchedPattern || parsedInfo?.source || 'NER'}</code>
            </div>
          </div>

          <div className="nlu-cell">
            <span className="nlu-label">Country</span>
            <div className="nlu-val-box">{parsedInfo?.country?.toUpperCase() || 'US'}</div>
          </div>

          {parsedInfo?.postalCode && (
            <div className="nlu-cell">
              <span className="nlu-label">ZIP / Postal Code</span>
              <div className="nlu-val-box highlight">{parsedInfo.postalCode}</div>
            </div>
          )}

          {parsedInfo?.city && (
            <div className="nlu-cell">
              <span className="nlu-label">City</span>
              <div className="nlu-val-box highlight">{parsedInfo.city}</div>
            </div>
          )}

          {parsedInfo?.state && (
            <div className="nlu-cell">
              <span className="nlu-label">State</span>
              <div className="nlu-val-box highlight">
                {stateNames[parsedInfo.state] || parsedInfo.state} ({parsedInfo.state})
              </div>
            </div>
          )}

          <div className="nlu-cell full-width">
            <span className="nlu-label">API Endpoint</span>
            <div className="nlu-val-box endpoint-box">
              <code>{resultData?.apiUrl || 'https://api.zippopotam.us/...'}</code>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
