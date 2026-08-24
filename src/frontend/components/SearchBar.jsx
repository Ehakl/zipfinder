import React, { useState, useRef, useEffect } from 'react';

// Full suggestion pool — cities, ZIP queries, natural language patterns
const ALL_SUGGESTIONS = [
  // ZIP code queries
  { label: 'Zip code 90210', query: 'Zip code 90210', icon: '📮', type: 'zip', hint: 'Beverly Hills, CA' },
  { label: 'Zip code 10001', query: 'Zip code 10001', icon: '📮', type: 'zip', hint: 'New York, NY' },
  { label: 'Zip code 94016', query: 'Zip code 94016', icon: '📮', type: 'zip', hint: 'San Francisco, CA' },
  { label: 'Zip code 33101', query: 'Zip code 33101', icon: '📮', type: 'zip', hint: 'Miami, FL' },
  { label: 'Zip code 60601', query: 'Zip code 60601', icon: '📮', type: 'zip', hint: 'Chicago, IL' },
  { label: 'Zip code 77001', query: 'Zip code 77001', icon: '📮', type: 'zip', hint: 'Houston, TX' },
  { label: 'Zip code 85001', query: 'Zip code 85001', icon: '📮', type: 'zip', hint: 'Phoenix, AZ' },
  { label: 'Zip code 19101', query: 'Zip code 19101', icon: '📮', type: 'zip', hint: 'Philadelphia, PA' },
  { label: 'Zip code 78201', query: 'Zip code 78201', icon: '📮', type: 'zip', hint: 'San Antonio, TX' },
  { label: 'Zip code 92101', query: 'Zip code 92101', icon: '📮', type: 'zip', hint: 'San Diego, CA' },
  { label: 'Zip code 75201', query: 'Zip code 75201', icon: '📮', type: 'zip', hint: 'Dallas, TX' },
  { label: 'Zip code 95101', query: 'Zip code 95101', icon: '📮', type: 'zip', hint: 'San Jose, CA' },
  { label: 'Zip code 78701', query: 'Zip code 78701', icon: '📮', type: 'zip', hint: 'Austin, TX' },
  { label: 'Zip code 98101', query: 'Zip code 98101', icon: '📮', type: 'zip', hint: 'Seattle, WA' },
  { label: 'Zip code 80201', query: 'Zip code 80201', icon: '📮', type: 'zip', hint: 'Denver, CO' },
  { label: 'Zip code 02101', query: 'Zip code 02101', icon: '📮', type: 'zip', hint: 'Boston, MA' },
  { label: 'Zip code 30301', query: 'Zip code 30301', icon: '📮', type: 'zip', hint: 'Atlanta, GA' },
  { label: 'Zip code 89101', query: 'Zip code 89101', icon: '📮', type: 'zip', hint: 'Las Vegas, NV' },
  { label: 'Zip code 97201', query: 'Zip code 97201', icon: '📮', type: 'zip', hint: 'Portland, OR' },
  { label: 'Zip code 37201', query: 'Zip code 37201', icon: '📮', type: 'zip', hint: 'Nashville, TN' },
  // City queries
  { label: 'New York', query: 'New York', icon: '🏙️', type: 'city', hint: 'New York, NY' },
  { label: 'Los Angeles', query: 'Los Angeles', icon: '🏙️', type: 'city', hint: 'Los Angeles, CA' },
  { label: 'Chicago', query: 'Chicago', icon: '🏙️', type: 'city', hint: 'Chicago, IL' },
  { label: 'Houston', query: 'Houston', icon: '🏙️', type: 'city', hint: 'Houston, TX' },
  { label: 'Phoenix', query: 'Phoenix', icon: '🏙️', type: 'city', hint: 'Phoenix, AZ' },
  { label: 'Philadelphia', query: 'Philadelphia', icon: '🏙️', type: 'city', hint: 'Philadelphia, PA' },
  { label: 'San Antonio', query: 'San Antonio', icon: '🏙️', type: 'city', hint: 'San Antonio, TX' },
  { label: 'San Diego', query: 'San Diego', icon: '🏙️', type: 'city', hint: 'San Diego, CA' },
  { label: 'Dallas', query: 'Dallas', icon: '🏙️', type: 'city', hint: 'Dallas, TX' },
  { label: 'San Jose', query: 'San Jose', icon: '🏙️', type: 'city', hint: 'San Jose, CA' },
  { label: 'Austin', query: 'Austin', icon: '🏙️', type: 'city', hint: 'Austin, TX' },
  { label: 'San Francisco', query: 'San Francisco', icon: '🏙️', type: 'city', hint: 'San Francisco, CA' },
  { label: 'Seattle', query: 'Seattle', icon: '🏙️', type: 'city', hint: 'Seattle, WA' },
  { label: 'Denver', query: 'Denver', icon: '🏙️', type: 'city', hint: 'Denver, CO' },
  { label: 'Boston', query: 'Boston', icon: '🏙️', type: 'city', hint: 'Boston, MA' },
  { label: 'Miami', query: 'Miami', icon: '🏙️', type: 'city', hint: 'Miami, FL' },
  { label: 'Atlanta', query: 'Atlanta', icon: '🏙️', type: 'city', hint: 'Atlanta, GA' },
  { label: 'Las Vegas', query: 'Las Vegas', icon: '🏙️', type: 'city', hint: 'Las Vegas, NV' },
  { label: 'Portland', query: 'Portland', icon: '🏙️', type: 'city', hint: 'Portland, OR' },
  { label: 'Nashville', query: 'Nashville', icon: '🏙️', type: 'city', hint: 'Nashville, TN' },
  { label: 'Memphis', query: 'Memphis', icon: '🏙️', type: 'city', hint: 'Memphis, TN' },
  { label: 'Louisville', query: 'Louisville', icon: '🏙️', type: 'city', hint: 'Louisville, KY' },
  { label: 'Baltimore', query: 'Baltimore', icon: '🏙️', type: 'city', hint: 'Baltimore, MD' },
  { label: 'Milwaukee', query: 'Milwaukee', icon: '🏙️', type: 'city', hint: 'Milwaukee, WI' },
  { label: 'Albuquerque', query: 'Albuquerque', icon: '🏙️', type: 'city', hint: 'Albuquerque, NM' },
  { label: 'Tucson', query: 'Tucson', icon: '🏙️', type: 'city', hint: 'Tucson, AZ' },
  { label: 'Fresno', query: 'Fresno', icon: '🏙️', type: 'city', hint: 'Fresno, CA' },
  { label: 'Sacramento', query: 'Sacramento', icon: '🏙️', type: 'city', hint: 'Sacramento, CA' },
  { label: 'Mesa', query: 'Mesa', icon: '🏙️', type: 'city', hint: 'Mesa, AZ' },
  { label: 'Kansas City', query: 'Kansas City', icon: '🏙️', type: 'city', hint: 'Kansas City, MO' },
  { label: 'Omaha', query: 'Omaha', icon: '🏙️', type: 'city', hint: 'Omaha, NE' },
  { label: 'Raleigh', query: 'Raleigh', icon: '🏙️', type: 'city', hint: 'Raleigh, NC' },
  { label: 'Colorado Springs', query: 'Colorado Springs', icon: '🏙️', type: 'city', hint: 'Colorado Springs, CO' },
  { label: 'Minneapolis', query: 'Minneapolis', icon: '🏙️', type: 'city', hint: 'Minneapolis, MN' },
  { label: 'Tampa', query: 'Tampa', icon: '🏙️', type: 'city', hint: 'Tampa, FL' },
  { label: 'New Orleans', query: 'New Orleans', icon: '🏙️', type: 'city', hint: 'New Orleans, LA' },
  { label: 'Cleveland', query: 'Cleveland', icon: '🏙️', type: 'city', hint: 'Cleveland, OH' },
  { label: 'Pittsburgh', query: 'Pittsburgh', icon: '🏙️', type: 'city', hint: 'Pittsburgh, PA' },
  { label: 'Cincinnati', query: 'Cincinnati', icon: '🏙️', type: 'city', hint: 'Cincinnati, OH' },
  { label: 'Indianapolis', query: 'Indianapolis', icon: '🏙️', type: 'city', hint: 'Indianapolis, IN' },
  { label: 'Detroit', query: 'Detroit', icon: '🏙️', type: 'city', hint: 'Detroit, MI' },
  { label: 'Belmont', query: 'Zip codes for Belmont MA', icon: '🏙️', type: 'city', hint: 'Belmont, MA' },
  // Natural language queries
  { label: 'What city is zip code 10001', query: 'What city is zip code 10001', icon: '🔎', type: 'nl', hint: 'NL lookup' },
  { label: 'Which state is zip code 10001 in', query: 'Which state is zip code 10001 in', icon: '🔎', type: 'nl', hint: 'NL lookup' },
  { label: 'Postal code 94016', query: 'Postal code 94016', icon: '📮', type: 'zip', hint: 'San Francisco, CA' },
  { label: 'City lookup Belmont MA', query: 'City lookup Belmont MA', icon: '🔎', type: 'nl', hint: 'NL lookup' },
  { label: 'Zip codes in Miami Florida', query: 'Zip codes in Miami Florida', icon: '🏙️', type: 'city', hint: 'Miami, FL' },
  { label: 'City lookup Austin TX', query: 'City lookup Austin TX', icon: '🔎', type: 'nl', hint: 'NL lookup' },
];

export default function SearchBar({
  activeQuery,
  setActiveQuery,
  onSubmit,
  onSampleClick,
  loading,
  sampleQueries = []
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const inputRef = useRef(null);
  const dropdownRef = useRef(null);

  // Filter suggestions based on what user is typing
  const suggestions = activeQuery.trim().length >= 1
    ? ALL_SUGGESTIONS.filter(s =>
        s.label.toLowerCase().includes(activeQuery.toLowerCase()) ||
        s.hint.toLowerCase().includes(activeQuery.toLowerCase())
      ).slice(0, 7)
    : [];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
        setHighlighted(-1);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e) => {
    setActiveQuery(e.target.value);
    setShowDropdown(true);
    setHighlighted(-1);
  };

  const handleKeyDown = (e) => {
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlighted(prev => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlighted(prev => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && highlighted >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[highlighted]);
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setHighlighted(-1);
    }
  };

  const selectSuggestion = (suggestion) => {
    setActiveQuery(suggestion.query);
    setShowDropdown(false);
    setHighlighted(-1);
    onSampleClick(suggestion);
  };

  return (
    <>
      <div className="search-box-container" id="search-bar" ref={dropdownRef}>
        <form onSubmit={(e) => { setShowDropdown(false); onSubmit(e); }}>
          <div className="search-input-wrapper">
            <span className="search-icon">🔍</span>
            <input
              ref={inputRef}
              type="text"
              className="search-input"
              placeholder="e.g. New York, Zip code 90210, Miami FL..."
              value={activeQuery}
              onChange={handleInputChange}
              onFocus={() => activeQuery.trim().length >= 1 && setShowDropdown(true)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
              inputMode="search"
              enterKeyHint="search"
              aria-label="Search ZIP code or city"
              aria-autocomplete="list"
              aria-expanded={showDropdown && suggestions.length > 0}
            />
            {activeQuery && (
              <button
                type="button"
                className="clear-btn"
                onClick={() => { setActiveQuery(''); setShowDropdown(false); inputRef.current?.focus(); }}
                aria-label="Clear search"
                title="Clear"
              >
                ✕
              </button>
            )}
            <button type="submit" className="search-btn" disabled={loading}>
              {loading ? 'Loading...' : 'Search'}
            </button>
          </div>
        </form>

        {/* Autocomplete Dropdown */}
        {showDropdown && suggestions.length > 0 && (
          <div className="autocomplete-dropdown" role="listbox">
            {suggestions.map((s, idx) => (
              <div
                key={idx}
                role="option"
                aria-selected={highlighted === idx}
                tabIndex={0}
                className={`autocomplete-item ${highlighted === idx ? 'highlighted' : ''}`}
                onMouseDown={(e) => { e.preventDefault(); selectSuggestion(s); }}
                onMouseEnter={() => setHighlighted(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectSuggestion(s);
                  } else if (e.key === 'Escape') {
                    setShowDropdown(false);
                    inputRef.current?.focus();
                  }
                }}
              >
                <span className="autocomplete-icon">{s.icon}</span>
                <span className="autocomplete-label">{s.label}</span>
                <span className="autocomplete-hint">{s.hint}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {sampleQueries.length > 0 && (
        <div className="sample-chips-row" id="sample-chips">
          <span className="chips-label">Try these:</span>
          <div className="chips-list">
            {sampleQueries.map((sq, idx) => (
              <button
                key={idx}
                type="button"
                className={`chip-btn ${activeQuery.toLowerCase() === sq.query.toLowerCase() ? 'active' : ''}`}
                onClick={() => { setShowDropdown(false); onSampleClick(sq); }}
              >
                <span className="chip-icon">{sq.type === 'zip' ? '📮' : '🏙️'}</span>
                {sq.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
