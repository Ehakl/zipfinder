import React from 'react';

export default function TabsNav({ activeTab, setActiveTab, hasResult }) {
  return (
    <div className="tabs-nav" id="tabs-nav">
      <button
        type="button"
        id="tab-results"
        className={`tab-btn ${activeTab === 'result' ? 'active' : ''}`}
        onClick={() => setActiveTab('result')}
      >
        🗺️ Location Results
        {hasResult && <span className="tab-count-badge">✓</span>}
      </button>
      <button
        type="button"
        id="tab-nlu"
        className={`tab-btn ${activeTab === 'nlu' ? 'active' : ''}`}
        onClick={() => setActiveTab('nlu')}
      >
        🧠 Query Breakdown
      </button>
      <button
        type="button"
        id="tab-json"
        className={`tab-btn ${activeTab === 'json' ? 'active' : ''}`}
        onClick={() => setActiveTab('json')}
      >
        ⚡ Raw Payload
      </button>
    </div>
  );
}
