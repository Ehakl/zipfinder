// NLU Query and Entity Parser for HyperDart ZipFinder Component

export const US_STATES = {
  'alabama': 'AL', 'alaska': 'AK', 'arizona': 'AZ', 'arkansas': 'AR', 'california': 'CA',
  'colorado': 'CO', 'connecticut': 'CT', 'delaware': 'DE', 'florida': 'FL', 'georgia': 'GA',
  'hawaii': 'HI', 'idaho': 'ID', 'illinois': 'IL', 'indiana': 'IN', 'iowa': 'IA',
  'kansas': 'KS', 'kentucky': 'KY', 'louisiana': 'LA', 'maine': 'ME', 'maryland': 'MD',
  'massachusetts': 'MA', 'michigan': 'MI', 'minnesota': 'MN', 'mississippi': 'MS', 'missouri': 'MO',
  'montana': 'MT', 'nebraska': 'NE', 'nevada': 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ',
  'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND', 'ohio': 'OH',
  'oklahoma': 'OK', 'oregon': 'OR', 'pennsylvania': 'PA', 'rhode island': 'RI', 'south carolina': 'SC',
  'south dakota': 'SD', 'tennessee': 'TN', 'texas': 'TX', 'utah': 'UT', 'vermont': 'VT',
  'virginia': 'VA', 'washington': 'WA', 'west virginia': 'WV', 'wisconsin': 'WI', 'wyoming': 'WY',
  'district of columbia': 'DC', 'puerto rico': 'PR', 'guam': 'GU', 'virgin islands': 'VI'
};

export const STATE_NAMES = Object.entries(US_STATES).reduce((acc, [name, abbr]) => {
  acc[abbr] = name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  return acc;
}, {});

/**
 * Normalizes state name or code to 2-letter abbreviation
 */
export function normalizeState(stateInput) {
  if (!stateInput) return '';
  const trimmed = stateInput.trim().toLowerCase();
  if (US_STATES[trimmed]) return US_STATES[trimmed];
  const upper = trimmed.toUpperCase();
  if (STATE_NAMES[upper]) return upper;
  if (trimmed.length === 2) return upper;
  return stateInput.trim();
}

/**
 * Parse natural language query to determine intent and extract location parameters
 */
export function parseNaturalQuery(query) {
  if (!query || typeof query !== 'string') {
    return { intent: 'EMPTY', country: 'us' };
  }

  // Fix common typos / no-space city names before any parsing
  const TYPO_MAP = {
    'newyork': 'new york',
    'new-york': 'new york',
    'losangeles': 'los angeles',
    'los-angeles': 'los angeles',
    'sanfrancisco': 'san francisco',
    'san-francisco': 'san francisco',
    'sanantonio': 'san antonio',
    'sandiego': 'san diego',
    'sanjose': 'san jose',
    'lasvegas': 'las vegas',
    'las-vegas': 'las vegas',
    'westvirginia': 'west virginia',
    'newhampshire': 'new hampshire',
    'newjersey': 'new jersey',
    'newmexico': 'new mexico',
    'northcarolina': 'north carolina',
    'northdakota': 'north dakota',
    'southcarolina': 'south carolina',
    'southdakota': 'south dakota',
    'rhodeisland': 'rhode island',
    'newhouston': 'houston',
    'new-houston': 'houston',
  };

  const rawTrimmed = query.trim();
  const typoKey = rawTrimmed.toLowerCase().replace(/\s+/g, '');
  const q = TYPO_MAP[typoKey] || rawTrimmed;
  const lower = q.toLowerCase();

  // 1a. Detect non-US postal code formats and handle them gracefully
  const nonUSPatterns = [
    // India: 6 digits
    { regex: /\b(\d{6})\b/, keywords: ['pincode', 'india', ' in ', 'mumbai', 'delhi', 'bangalore', 'chennai', 'kolkata', 'hyderabad', 'pune'], country: 'in', name: 'India', flag: '🇮🇳', example: 'Try: pincode 110001 (New Delhi)' },
    // UK: letters + digits (e.g. SW1A 1AA, EC1A 1BB)
    { regex: /\b([A-Z]{1,2}\d{1,2}[A-Z]?\s*\d[A-Z]{2})\b/i, keywords: ['uk', 'united kingdom', 'england', 'london', 'postcode', 'british'], country: 'gb', name: 'United Kingdom', flag: '🇬🇧', example: 'Try: SW1A 1AA (London)' },
    // Canada: letter-digit-letter digit-letter-digit (e.g. M5V 3L9)
    { regex: /\b([A-Z]\d[A-Z]\s*\d[A-Z]\d)\b/i, keywords: ['canada', 'canadian', 'toronto', 'vancouver', 'montreal'], country: 'ca', name: 'Canada', flag: '🇨🇦', example: 'Try: M5V 3L9 (Toronto)' },
    // Australia: 4 digits
    { regex: /\b(\d{4})\b/, keywords: ['australia', 'sydney', 'melbourne', 'brisbane', 'perth', 'aus', 'au'], country: 'au', name: 'Australia', flag: '🇦🇺', example: 'Try: 2000 (Sydney)' },
    // Germany: 5 digits (same as US but with German keyword)
    { regex: /\b(\d{5})\b/, keywords: ['germany', 'deutschland', 'berlin', 'munich', 'hamburg', 'plz'], country: 'de', name: 'Germany', flag: '🇩🇪', example: 'Try: 10115 (Berlin)' },
    // France: 5 digits
    { regex: /\b(\d{5})\b/, keywords: ['france', 'paris', 'lyon', 'marseille', 'français'], country: 'fr', name: 'France', flag: '🇫🇷', example: 'Try: 75001 (Paris)' },
  ];

  for (const pattern of nonUSPatterns) {
    const hasKeyword = pattern.keywords.some(kw => lower.includes(kw));
    if (hasKeyword) {
      const match = q.match(pattern.regex);
      // If there's a postal code AND a country keyword, flag as unsupported region
      return {
        intent: 'UNSUPPORTED_REGION',
        country: pattern.country,
        countryName: pattern.name,
        flag: pattern.flag,
        example: pattern.example,
        postalCode: match ? match[1] : null,
        rawQuery: q,
        matchedPattern: 'NON_US_REGION'
      };
    }
  }

  // Bare 6-digit number — likely Indian pincode even without keyword
  const sixDigit = q.match(/^\s*(\d{6})\s*$/);
  if (sixDigit) {
    return {
      intent: 'UNSUPPORTED_REGION',
      country: 'in',
      countryName: 'India',
      flag: '🇮🇳',
      example: 'e.g. pincode 110001 (New Delhi)',
      postalCode: sixDigit[1],
      rawQuery: q,
      matchedPattern: 'SIX_DIGIT_PINCODE'
    };
  }

  // 1b. Detect 5-digit US ZIP
  const zipMatch = q.match(/\b\d{5}\b/);
  if (zipMatch) {
    return {
      intent: 'POSTAL_CODE_LOOKUP',
      country: 'us',
      postalCode: zipMatch[0],
      rawQuery: q,
      matchedPattern: 'POSTAL_CODE_REGEX'
    };
  }


  // 2. Detect City + State patterns
  // Pattern A: "zip codes for Belmont Massachusetts" / "postal codes in Austin TX"
  const forMatch = q.match(/(?:zip|postal)?\s*codes?\s+(?:for|in)\s+([a-zA-Z\s]+?)(?:,\s*|\s+in\s+|\s+)([a-zA-Z\s]+)$/i);
  if (forMatch) {
    const city = forMatch[1].trim();
    const stateRaw = forMatch[2].trim();
    const state = normalizeState(stateRaw);
    return {
      intent: 'CITY_LOOKUP',
      country: 'us',
      city,
      state,
      rawState: stateRaw,
      rawQuery: q,
      matchedPattern: 'CITY_FOR_STATE_REGEX'
    };
  }

  // Clean common prefixes (e.g. "city lookup", "zip codes for", "what is", etc.)
  const cleaned = lower
    .replace(/^(?:what(?:'s|\s+is)?\s+(?:the\s+)?(?:city|state|zip|postal)?\s*(?:code)?\s*(?:for|in|is)?)\s+/i, '')
    .replace(/^(?:which\s+(?:city|state)\s+is\s+(?:zip|postal)?\s*(?:code)?\s*(?:for|in)?)\s+/i, '')
    .replace(/^(?:city\s+lookup|zip\s*codes?\s+(?:for|in)?|postal\s*codes?\s+(?:for|in)?|pincode\s+(?:for|in)?)\s+/i, '')
    .replace(/^(?:zip|postal|city|lookup|codes?|for|in)\s+/i, '')
    .trim();

  // Pattern B: "city lookup Belmont MA" or "city lookup Miami Florida" or "Belmont MA"
  const lookupMatch = q.match(/(?:city\s+lookup\s+)?([a-zA-Z\s]+?)(?:,\s*|\s+)([a-zA-Z\s]+)$/i);
  if (lookupMatch) {
    const candidateCity = lookupMatch[1].replace(/^(?:city\s+lookup|zip\s*codes?\s+(?:for|in)?|postal\s*codes?\s+(?:for|in)?)\s+/i, '').trim();
    const candidateStateRaw = lookupMatch[2].trim();
    const candidateState = normalizeState(candidateStateRaw);

    // If candidateState is a valid US state abbreviation or full state name
    if (candidateState && (US_STATES[candidateStateRaw.toLowerCase()] || STATE_NAMES[candidateState.toUpperCase()] || candidateState.length === 2)) {
      if (candidateCity) {
        return {
          intent: 'CITY_LOOKUP',
          country: 'us',
          city: candidateCity,
          state: candidateState,
          rawState: candidateStateRaw,
          rawQuery: q,
          matchedPattern: 'CITY_LOOKUP_REGEX'
        };
      }
    }
  }

  // Pattern C: "Belmont, MA" or "Miami, FL" or "Seattle, Washington"
  const commaMatch = q.match(/^([a-zA-Z\s]+),\s*([a-zA-Z\s]+)$/);
  if (commaMatch) {
    const city = commaMatch[1].replace(/^(?:city\s+lookup|zip\s*codes?\s+(?:for|in)?)\s+/i, '').trim();
    const stateRaw = commaMatch[2].trim();
    const state = normalizeState(stateRaw);
    return {
      intent: 'CITY_LOOKUP',
      country: 'us',
      city,
      state,
      rawState: stateRaw,
      rawQuery: q,
      matchedPattern: 'CITY_COMMA_STATE'
    };
  }

  // Popular US cities fallback (if state is omitted by the user)
  const MAJOR_CITY_DEFAULTS = {
    'new york': { city: 'New York', state: 'NY' },
    'los angeles': { city: 'Los Angeles', state: 'CA' },
    'chicago': { city: 'Chicago', state: 'IL' },
    'houston': { city: 'Houston', state: 'TX' },
    'phoenix': { city: 'Phoenix', state: 'AZ' },
    'philadelphia': { city: 'Philadelphia', state: 'PA' },
    'san antonio': { city: 'San Antonio', state: 'TX' },
    'san diego': { city: 'San Diego', state: 'CA' },
    'dallas': { city: 'Dallas', state: 'TX' },
    'san jose': { city: 'San Jose', state: 'CA' },
    'austin': { city: 'Austin', state: 'TX' },
    'san francisco': { city: 'San Francisco', state: 'CA' },
    'seattle': { city: 'Seattle', state: 'WA' },
    'denver': { city: 'Denver', state: 'CO' },
    'boston': { city: 'Boston', state: 'MA' },
    'miami': { city: 'Miami', state: 'FL' },
    'atlanta': { city: 'Atlanta', state: 'GA' },
    'las vegas': { city: 'Las Vegas', state: 'NV' },
    'portland': { city: 'Portland', state: 'OR' },
    'nashville': { city: 'Nashville', state: 'TN' },
    'memphis': { city: 'Memphis', state: 'TN' },
    'louisville': { city: 'Louisville', state: 'KY' },
    'baltimore': { city: 'Baltimore', state: 'MD' },
    'milwaukee': { city: 'Milwaukee', state: 'WI' },
    'albuquerque': { city: 'Albuquerque', state: 'NM' },
    'tucson': { city: 'Tucson', state: 'AZ' },
    'fresno': { city: 'Fresno', state: 'CA' },
    'sacramento': { city: 'Sacramento', state: 'CA' },
    'mesa': { city: 'Mesa', state: 'AZ' },
    'kansas city': { city: 'Kansas City', state: 'MO' },
    'omaha': { city: 'Omaha', state: 'NE' },
    'raleigh': { city: 'Raleigh', state: 'NC' },
    'colorado springs': { city: 'Colorado Springs', state: 'CO' },
    'minneapolis': { city: 'Minneapolis', state: 'MN' },
    'tampa': { city: 'Tampa', state: 'FL' },
    'new orleans': { city: 'New Orleans', state: 'LA' },
    'cleveland': { city: 'Cleveland', state: 'OH' },
    'pittsburgh': { city: 'Pittsburgh', state: 'PA' },
    'cincinnati': { city: 'Cincinnati', state: 'OH' },
    'indianapolis': { city: 'Indianapolis', state: 'IN' },
    'detroit': { city: 'Detroit', state: 'MI' },
    'belmont': { city: 'Belmont', state: 'MA' }
  };

  const noSpaceCleaned = cleaned.replace(/\s+/g, '');
  const matchedDefaultKey = Object.keys(MAJOR_CITY_DEFAULTS).find(k => k.replace(/\s+/g, '') === noSpaceCleaned);

  if (matchedDefaultKey) {
    const item = MAJOR_CITY_DEFAULTS[matchedDefaultKey];
    return {
      intent: 'CITY_LOOKUP',
      country: 'us',
      city: item.city,
      state: item.state,
      rawState: item.state,
      rawQuery: q,
      matchedPattern: 'MAJOR_CITY_ALIAS'
    };
  }

  // Pattern D: Words match state name at the end, e.g. "Belmont Massachusetts" or "Austin Texas"
  const words = q.split(/\s+/);
  if (words.length >= 2) {
    const lastWord = words[words.length - 1];
    const lastTwoWords = words.slice(-2).join(' ');

    if (US_STATES[lastTwoWords.toLowerCase()]) {
      const city = words.slice(0, -2).join(' ').replace(/^(?:zip|postal|city|lookup|codes|for|in)\s+/i, '').trim();
      return {
        intent: 'CITY_LOOKUP',
        country: 'us',
        city: city || STATE_NAMES[US_STATES[lastTwoWords.toLowerCase()]],
        state: US_STATES[lastTwoWords.toLowerCase()],
        rawState: lastTwoWords,
        rawQuery: q,
        matchedPattern: 'CITY_STATE_NAME'
      };
    } else if (US_STATES[lastWord.toLowerCase()] || STATE_NAMES[lastWord.toUpperCase()]) {
      const city = words.slice(0, -1).join(' ').replace(/^(?:zip|postal|city|lookup|codes|for|in)\s+/i, '').trim();
      return {
        intent: 'CITY_LOOKUP',
        country: 'us',
        city: city || STATE_NAMES[normalizeState(lastWord)],
        state: normalizeState(lastWord),
        rawState: lastWord,
        rawQuery: q,
        matchedPattern: 'CITY_STATE_ABBR'
      };
    }
  }

  return {
    intent: 'UNKNOWN',
    country: 'us',
    rawQuery: q,
    message: 'Could not extract valid ZIP code or City/State pair'
  };
}

/**
 * Parses searchData prop object received from HyperDart NER pipeline
 */
export function parseSearchData(searchData) {
  if (!searchData) return null;

  // If searchData is an array, take the first matching or relevant item
  const data = Array.isArray(searchData) ? searchData[0] : searchData;
  if (!data) return null;

  const rawQuery = data.query || data.queryTerm || data._processedQuery || '';
  const entities = data.entities || [];

  const IGNORED_WORDS = ['city', 'zip', 'postal', 'code', 'codes', 'lookup', 'for', 'in', 'what', 'which', 'is', 'the'];

  // Check if an entity specifically matched ZIP_CODES and is part of the search query
  const zipEntity = entities.find(e => {
    const isZip = e.collectionName === 'ZIP_CODES' ||
      e.info?.Type === 'zipCodes' ||
      (e.word && /^\d{5}$/.test(e.word));
    const noSpaceQuery = rawQuery.toLowerCase().replace(/\s+/g, '');
    const noSpaceWord = (e.word || '').toLowerCase().replace(/\s+/g, '');
    const isGeneric = e.word && IGNORED_WORDS.includes(e.word.toLowerCase().trim());
    return isZip && e.word && !isGeneric && noSpaceQuery.includes(noSpaceWord);
  });

  if (zipEntity) {
    const country = zipEntity.entityInfo?.Country?.toLowerCase() || 'us';
    return {
      intent: 'POSTAL_CODE_LOOKUP',
      country,
      postalCode: zipEntity.word,
      entityDescription: zipEntity.description || '',
      rawQuery,
      source: 'searchData.entities',
      entity: zipEntity,
      originalSearchData: data
    };
  }

  // Check if an entity matched CITIES and is part of the search query
  const cityEntity = entities.find(e => {
    const isCity = e.collectionName === 'CITIES' ||
      e.info?.Type === 'cities' ||
      e.entityInfo?.geo?.city;
    const noSpaceQuery = rawQuery.toLowerCase().replace(/\s+/g, '');
    const noSpaceWord = (e.word || '').toLowerCase().replace(/\s+/g, '');
    const isGeneric = e.word && IGNORED_WORDS.includes(e.word.toLowerCase().trim());
    return isCity && e.word && !isGeneric && noSpaceQuery.includes(noSpaceWord);
  });

  if (cityEntity) {
    const geo = cityEntity.entityInfo?.geo || {};
    const city = geo.city || cityEntity.word || '';

    // Check if state is in geo or can be extracted from query
    let state = geo.stateAbb || normalizeState(geo.state);

    // If the query mentions a specific state (e.g. "Belmont Massachusetts" while wiki entity default is CA)
    // honor the query's explicit state!
    const naturalParsed = parseNaturalQuery(rawQuery);
    if (naturalParsed.intent === 'CITY_LOOKUP' && naturalParsed.state) {
      state = naturalParsed.state;
    }

    const country = (geo.countryCode || 'us').toLowerCase();

    return {
      intent: 'CITY_LOOKUP',
      country,
      city,
      state: state || 'CA',
      rawQuery,
      source: 'searchData.entities',
      entity: cityEntity,
      geo,
      originalSearchData: data
    };
  }

  // Fallback to natural query parsing from data.query
  if (rawQuery) {
    const parsed = parseNaturalQuery(rawQuery);
    return {
      ...parsed,
      source: 'searchData.queryFallback',
      originalSearchData: data
    };
  }

  return null;
}
