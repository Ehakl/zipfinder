import React from 'react';

export default function JsonViewer({
  resultData,
  searchData,
  parsedInfo,
  onCopy,
  copiedField
}) {
  const jsonString = JSON.stringify(resultData?.raw || parsedInfo, null, 2);

  return (
    <div className="json-view">
      <div className="section-card">
        <div className="card-header">
          <h4>⚡ HyperDart searchData & API Payload Inspector</h4>
          <button
            type="button"
            className="copy-btn"
            onClick={() => onCopy(jsonString, 'json-copy')}
          >
            {copiedField === 'json-copy' ? '✓ Copied' : '📋 Copy JSON'}
          </button>
        </div>

        <div className="json-panels-grid">
          <div className="json-panel">
            <div className="panel-title">Zippopotam.us API Response</div>
            <pre className="json-pre">
              {resultData?.raw
                ? JSON.stringify(resultData.raw, null, 2)
                : '// No active API response'}
            </pre>
          </div>

          <div className="json-panel">
            <div className="panel-title">HyperDart Parsed / searchData Prop</div>
            <pre className="json-pre">
              {searchData
                ? JSON.stringify(searchData, null, 2)
                : JSON.stringify(parsedInfo, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
