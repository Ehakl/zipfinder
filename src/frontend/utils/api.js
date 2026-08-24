// API Service for Zippopotam.us and Backend Proxy

const cache = new Map();

/**
 * Creates a fetch with a timeout using AbortController.
 * Throws a user-friendly error if the request hangs past `ms` milliseconds.
 */
function fetchWithTimeout(url, options = {}, ms = 8000) {
  const timeoutController = new AbortController();
  const timer = setTimeout(() => timeoutController.abort(), ms);

  if (options.signal) {
    if (options.signal.aborted) {
      timeoutController.abort();
    } else {
      options.signal.addEventListener('abort', () => timeoutController.abort());
    }
  }

  const cleanOptions = { ...options };
  delete cleanOptions.signal;

  return fetch(url, { ...cleanOptions, signal: timeoutController.signal })
    .then(res => { clearTimeout(timer); return res; })
    .catch(err => {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        if (options.signal?.aborted) {
          throw err;
        }
        throw new Error('Request timed out — the location service took too long to respond. Try again.');
      }
      throw err;
    });
}

/**
 * Perform Postal/ZIP code lookup
 */
export async function lookupPostalCode(postalCode, country = 'us', backendUrl = '', signal = null) {
  const normalizedCountry = (country || 'us').toLowerCase();
  const normalizedZip = (postalCode || '').trim();
  const cacheKey = `zip:${normalizedCountry}:${normalizedZip}`;

  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  const directUrl = `https://api.zippopotam.us/${normalizedCountry}/${encodeURIComponent(normalizedZip)}`;
  const startTime = performance.now();

  try {
    let response = await fetchWithTimeout(directUrl, signal ? { signal } : {});

    // If direct fetch fails (e.g. CORS/offline), attempt backend proxy if available
    if (!response.ok && backendUrl) {
      try {
        response = await fetchWithTimeout(
          `${backendUrl}/api/zip/${normalizedCountry}/${encodeURIComponent(normalizedZip)}`,
          signal ? { signal } : {}
        );
      } catch (e) {
        // Fallback continues with original response status
      }
    }

    const latency = Math.round(performance.now() - startTime);

    if (!response.ok) {
      if (response.status === 404) {
        const countryLabel = normalizedCountry === 'us' ? 'United States' : normalizedCountry.toUpperCase();
        throw new Error(`ZIP code ${normalizedZip} wasn't found in the ${countryLabel} database. Zippopotam.us doesn't cover every ZIP — try a nearby code or a major city name instead.`);
      }
      throw new Error(`Lookup failed (${response.status}). The service may be temporarily unavailable — try again in a moment.`);
    }

    const data = await response.json();

    const result = {
      type: 'POSTAL_CODE_LOOKUP',
      country: data.country || 'United States',
      countryCode: data['country abbreviation'] || normalizedCountry.toUpperCase(),
      postalCode: data['post code'] || normalizedZip,
      places: (data.places || []).map(p => ({
        placeName: p['place name'],
        state: p.state,
        stateAbbr: p['state abbreviation'],
        latitude: parseFloat(p.latitude),
        longitude: parseFloat(p.longitude)
      })),
      primaryPlace: data.places?.[0] ? {
        placeName: data.places[0]['place name'],
        state: data.places[0].state,
        stateAbbr: data.places[0]['state abbreviation'],
        latitude: parseFloat(data.places[0].latitude),
        longitude: parseFloat(data.places[0].longitude)
      } : null,
      apiUrl: directUrl,
      latencyMs: latency,
      raw: data
    };

    cache.set(cacheKey, result);
    return result;
  } catch (err) {
    throw err;
  }
}

/**
 * Perform City + State lookup
 */
export async function lookupCityState(city, state, country = 'us', backendUrl = '', signal = null) {
  const normalizedCountry = (country || 'us').toLowerCase();
  const normalizedState = (state || '').trim().toLowerCase();
  const normalizedCity = (city || '').trim().toLowerCase();
  const cacheKey = `city:${normalizedCountry}:${normalizedState}:${normalizedCity}`;

  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  const directUrl = `https://api.zippopotam.us/${normalizedCountry}/${encodeURIComponent(normalizedState)}/${encodeURIComponent(normalizedCity)}`;
  const startTime = performance.now();

  try {
    let response = await fetchWithTimeout(directUrl, signal ? { signal } : {});

    // If direct fetch fails, attempt backend proxy
    if (!response.ok && backendUrl) {
      try {
        response = await fetchWithTimeout(
          `${backendUrl}/api/city/${normalizedCountry}/${encodeURIComponent(normalizedState)}/${encodeURIComponent(normalizedCity)}`,
          signal ? { signal } : {}
        );
      } catch (e) {
        // Continue
      }
    }

    const latency = Math.round(performance.now() - startTime);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error(`Couldn't find "${city}, ${state.toUpperCase()}" in the database. Check the spelling or try the city's full name.`);
      }
      throw new Error(`Lookup failed (${response.status}). The service may be temporarily unavailable — try again in a moment.`);
    }

    const data = await response.json();
    // TODO: maybe cache city results separately by placeName too
    const postCodes = (data.places || []).map(p => ({
      placeName: p['place name'],
      postalCode: p['post code'],
      latitude: parseFloat(p.latitude),
      longitude: parseFloat(p.longitude)
    }));

    const result = {
      type: 'CITY_LOOKUP',
      country: data.country || 'United States',
      countryCode: data['country abbreviation'] || normalizedCountry.toUpperCase(),
      state: data.state,
      stateAbbr: data['state abbreviation'],
      placeName: data['place name'] || city,
      postalCodes: postCodes,
      primaryPlace: postCodes[0] || null,
      apiUrl: directUrl,
      latencyMs: latency,
      raw: data
    };

    cache.set(cacheKey, result);
    return result;
  } catch (err) {
    throw err;
  }
}
