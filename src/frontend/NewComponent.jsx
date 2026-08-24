import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import '../sandbox/index.css';
import { parseNaturalQuery, parseSearchData, STATE_NAMES } from './utils/nluParser';
import { lookupPostalCode, lookupCityState } from './utils/api';
import { Onboarding, OnboardingItem } from 'reactjs-onboarding';

import Header from './components/Header';
import SearchBar from './components/SearchBar';
import TabsNav from './components/TabsNav';
import LocationHero from './components/LocationHero';
import MapCard from './components/MapCard';
import ZipList from './components/ZipList';
import NluTab from './components/NluTab';
import JsonViewer from './components/JsonViewer';
import Footer from './components/Footer';

const SAMPLE_QUERIES = [
  { label: 'Zip code 90210', query: 'Zip code 90210', type: 'zip' },
  { label: 'What city is zip code 10001', query: 'What city is zip code 10001', type: 'zip' },
  { label: 'Postal code 94016', query: 'Postal code 94016', type: 'zip' },
  { label: 'Zip codes for Belmont MA', query: 'Zip codes for Belmont MA', type: 'city' },
  { label: 'Miami Florida', query: 'Miami Florida', type: 'city' },
  { label: 'New York', query: 'New York', type: 'city' },
  { label: 'Austin TX', query: 'Austin TX', type: 'city' },
];

// Extract search query from searchData, URL params, or parent sandbox input
const extractSearchQuery = (searchData) => {
  let q = '';
  if (searchData) {
    const parsedData = parseSearchData(searchData);
    if (parsedData?.rawQuery) {
      q = parsedData.rawQuery;
    } else {
      const data = Array.isArray(searchData) ? searchData[0] : searchData;
      q = data?.query || data?.queryTerm || data?._processedQuery || '';
    }
  }

  if (!q && typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    q = params.get('q') || params.get('query') || '';
  }

  if (!q && typeof window !== 'undefined' && window.parent !== window) {
    try {
      const parentParams = new URLSearchParams(window.parent.location.search);
      q = parentParams.get('q') || parentParams.get('query') || '';
    } catch (e) {}
  }

  // Scraping fallback for local sandbox mock search syncing
  if (!q && typeof window !== 'undefined' && window.parent !== window) {
    try {
      const parentInput = window.parent.document.querySelector('input[placeholder="Search…"]');
      if (parentInput?.value) {
        q = parentInput.value;
      }
    } catch (e) {}
  }

  return q;
};

export default function ZipFinder({ searchData, messageHandlers, deployedBackendURL }) {
  const backendUrl = process.env.NODE_ENV === 'production'
    ? (deployedBackendURL || '')
    : (import.meta.env.VITE_API_URL || '');

  const [query, setQuery] = useState('Zip code 90210');
  const [parsed, setParsed] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('result');
  const [copiedKey, setCopiedKey] = useState(null);
  const [selectedZip, setSelectedZip] = useState(null);
  const [regionInfo, setRegionInfo] = useState(null); // for non-US queries

  // Refs for debounce timer and active request cancellation
  const debounceTimer = useRef(null);
  const activeController = useRef(null);

  const fetchLocation = useCallback(async (queryStr, customSearchData = null) => {
    if (!queryStr?.trim()) return;

    // Cancel any in-flight request before starting a new one (fixes race condition)
    if (activeController.current) {
      activeController.current.abort();
    }
    const controller = new AbortController();
    activeController.current = controller;

    setLoading(true);
    setError(null);
    setData(null);
    setRegionInfo(null);
    setSelectedZip(null);

    let parsedResult = customSearchData ? parseSearchData(customSearchData) : null;
    if (!parsedResult || parsedResult.intent === 'UNKNOWN') {
      parsedResult = parseNaturalQuery(queryStr);
    }
    setParsed(parsedResult);

    // Non-US region — show friendly info card, no API call needed
    if (parsedResult.intent === 'UNSUPPORTED_REGION') {
      setRegionInfo(parsedResult);
      setLoading(false);
      return;
    }

    try {
      if (parsedResult.intent === 'POSTAL_CODE_LOOKUP' && parsedResult.postalCode) {
        const res = await lookupPostalCode(parsedResult.postalCode, parsedResult.country || 'us', backendUrl, controller.signal);
        setData(res);
      } else if (parsedResult.intent === 'CITY_LOOKUP' && parsedResult.city && parsedResult.state) {
        const res = await lookupCityState(parsedResult.city, parsedResult.state, parsedResult.country || 'us', backendUrl, controller.signal);
        setData(res);
      } else {
        throw new Error(`Couldn't recognise "${queryStr}" — try a 5-digit US ZIP (e.g. 90210) or a city + state (e.g. Austin TX, Miami FL).`);
      }
    } catch (err) {
      // Ignore errors from cancelled requests — they are expected
      if (err.name === 'AbortError') return;
      setError(err.message || 'Failed to fetch location.');
      setData(null);
    } finally {
      // Only clear loading if this is still the active request
      if (activeController.current === controller) {
        setLoading(false);
      }
    }
  }, [backendUrl]);

  useEffect(() => {
    let initialQuery = extractSearchQuery(searchData);

    // Final default fallback
    if (!initialQuery) {
      initialQuery = 'Zip code 90210';
    }

    setQuery(initialQuery);
    fetchLocation(initialQuery, searchData);

    if (messageHandlers?.componentLoaded) {
      messageHandlers.componentLoaded();
    }
  }, [searchData, fetchLocation]);

  // Listen directly to the parent search bar to capture Enter presses immediately (fixes first-time search bug)
  useEffect(() => {
    if (typeof window === 'undefined' || window.parent === window) return;

    let parentInput = null;
    let attempts = 0;

    const handleParentSubmit = (e) => {
      if (e.key === 'Enter') {
        setTimeout(() => {
          const val = parentInput ? parentInput.value?.trim() : '';
          if (val) {
            setQuery(val);
            fetchLocation(val);
          }
        }, 100);
      }
    };

    const setupListener = () => {
      try {
        // Query generically for any input in the parent container
        parentInput = window.parent.document.querySelector('input');
        if (parentInput) {
          parentInput.addEventListener('keydown', handleParentSubmit);
          return true;
        }
      } catch (err) {
        // Ignore cross-origin constraints
      }
      return false;
    };

    if (setupListener()) {
      return () => {
        if (parentInput) {
          parentInput.removeEventListener('keydown', handleParentSubmit);
        }
      };
    }

    // Fallback polling loop in case parent DOM hasn't fully rendered yet
    const timer = setInterval(() => {
      attempts++;
      if (setupListener() || attempts >= 10) {
        clearInterval(timer);
      }
    }, 200);

    return () => {
      clearInterval(timer);
      if (parentInput) {
        parentInput.removeEventListener('keydown', handleParentSubmit);
      }
    };
  }, [fetchLocation]);

  const handleCopy = (text, key) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const coords = useMemo(() => {
    if (selectedZip) return { lat: selectedZip.latitude, lng: selectedZip.longitude };
    if (data?.primaryPlace) return { lat: data.primaryPlace.latitude, lng: data.primaryPlace.longitude };
    return null;
  }, [data, selectedZip]);

  const mapUrl = useMemo(() => {
    if (!coords || isNaN(coords.lat) || isNaN(coords.lng)) return null;
    const delta = 0.05;
    return `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - delta}%2C${coords.lat - delta}%2C${coords.lng + delta}%2C${coords.lat + delta}&layer=mapnik&marker=${coords.lat}%2C${coords.lng}`;
  }, [coords]);

  return (
    <div className="zipfinder-container">
      <Header />

      <SearchBar
        activeQuery={query}
        setActiveQuery={setQuery}
        onSubmit={(e) => {
          e.preventDefault();
          // Clear any pending debounce and fetch immediately on explicit submit
          clearTimeout(debounceTimer.current);
          fetchLocation(query);
        }}
        onSampleClick={(item) => {
          clearTimeout(debounceTimer.current);
          setQuery(item.query);
          fetchLocation(item.query);
        }}
        loading={loading}
        sampleQueries={SAMPLE_QUERIES}
      />

      <TabsNav
        activeTab={tab}
        setActiveTab={setTab}
        hasResult={Boolean(data)}
      />

      <div className="content-body" id="content-area">
        {loading && (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Fetching location data...</p>
          </div>
        )}

        {/* Non-US region — friendly info card */}
        {regionInfo && !loading && (
          <div className="region-card">
            <div className="region-flag">{regionInfo.flag}</div>
            <div className="region-details">
              <h4>{regionInfo.flag} {regionInfo.countryName} — Outside Coverage</h4>
              <p>
                This extension covers <strong>US ZIP codes and cities only</strong>.
                {regionInfo.postalCode && (
                  <> The code <code>{regionInfo.postalCode}</code> looks like a <strong>{regionInfo.countryName}</strong> postal code.</>
                )}
              </p>
              <p className="region-hint">💡 {regionInfo.example}</p>
              <div className="error-suggestions">
                <span>Try a US ZIP instead:</span>
                <div className="error-suggestion-chips">
                  {['90210', '10001', '94016', '78701', '33101'].map(zip => (
                    <button key={zip} className="error-chip"
                      onClick={() => { setQuery(`Zip code ${zip}`); fetchLocation(`Zip code ${zip}`); setRegionInfo(null); }}>
                      📮 {zip}
                    </button>
                  ))}
                  <button className="error-chip"
                    onClick={() => { setQuery('Austin TX'); fetchLocation('Austin TX'); setRegionInfo(null); }}>
                    🏙️ Austin TX
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && !loading && (
          <div className="error-card">
            <div className="error-icon">⚠️</div>
            <div className="error-details">
              <h4>No Results Found</h4>
              <p>{error}</p>
              <div className="error-suggestions">
                <span>Try one of these instead:</span>
                <div className="error-suggestion-chips">
                  {['90210', '10001', '94016', '60601', '33101'].map(zip => (
                    <button
                      key={zip}
                      className="error-chip"
                      onClick={() => { setQuery(`Zip code ${zip}`); fetchLocation(`Zip code ${zip}`); setError(null); }}
                    >
                      📮 {zip}
                    </button>
                  ))}
                  <button
                    className="error-chip"
                    onClick={() => { setQuery('New York'); fetchLocation('New York'); setError(null); }}
                  >
                    🏙️ New York
                  </button>
                  <button
                    className="error-chip"
                    onClick={() => { setQuery('Miami'); fetchLocation('Miami'); setError(null); }}
                  >
                    🏙️ Miami
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}


        {tab === 'result' && data && !loading && (
          <div className="result-view">
            <LocationHero
              resultData={data}
              primaryCoords={coords}
              onCopy={handleCopy}
              copiedField={copiedKey}
            />
            <div className="result-grid-layout">
              <MapCard
                mapEmbedUrl={mapUrl}
                selectedSubZip={selectedZip}
              />
              <ZipList
                resultData={data}
                selectedSubZip={selectedZip}
                setSelectedSubZip={setSelectedZip}
                onCopy={handleCopy}
                copiedField={copiedKey}
              />
            </div>
          </div>
        )}

        {tab === 'nlu' && (
          <NluTab
            activeQuery={query}
            parsedInfo={parsed}
            resultData={data}
            stateNames={STATE_NAMES}
          />
        )}

        {tab === 'json' && (
          <JsonViewer
            resultData={data}
            searchData={searchData}
            parsedInfo={parsed}
            onCopy={handleCopy}
            copiedField={copiedKey}
          />
        )}
      </div>

      <Footer />

      {/* First-time user tour using reactjs-onboarding */}
      <Onboarding name="zipfinder-tour">
        <OnboardingItem
          elementID="search-bar"
          message="Type any ZIP code (like 90210) or city name (like New York) here to look it up instantly."
        />
        <OnboardingItem
          elementID="sample-chips"
          message="Or click any of these quick examples to try a search right away."
        />
        <OnboardingItem
          elementID="tab-results"
          message="This tab shows the resolved location, coordinates, and an interactive map."
        />
        <OnboardingItem
          elementID="tab-nlu"
          message="Check how the query was parsed — see the detected intent, extracted city/state, and matched pattern."
        />
        <OnboardingItem
          elementID="tab-json"
          message="View the raw API response and HyperDart searchData payload here."
        />
      </Onboarding>
    </div>
  );
}