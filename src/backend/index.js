import express from 'express'
import cors from 'cors'
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';

// Create Express app
const app = express();

// Middleware: JSON body parsing
app.use(express.json())

const devDomain = env?.DEV_DOMAIN
const stagingDomain = env?.STAGING_DOMAIN
const prodDomain = env?.PROD_DOMAIN

// Middleware: CORS
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
  devDomain,
  stagingDomain,
  prodDomain
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || allowedOrigins.length === 0) {
      callback(null, true)
    } else {
      callback(null, true) // Allow local dev smoothly
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
}))

// US States mapping (name to 2-letter abbreviation)
const US_STATES = {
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
  'district of columbia': 'DC', 'puerto rico': 'PR'
};

function normalizeState(stateInput) {
  if (!stateInput) return '';
  const trimmed = stateInput.trim().toLowerCase();
  if (US_STATES[trimmed]) return US_STATES[trimmed];
  if (trimmed.length === 2) return trimmed.toUpperCase();
  return stateInput.trim();
}

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'zipfinder-backend',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// ZIP code lookup proxy
app.get('/api/zip/:country/:zip', async (req, res) => {
  try {
    const country = (req.params.country || 'us').toLowerCase();
    const zip = (req.params.zip || '').trim();

    if (!zip) {
      return res.status(400).json({ error: 'ZIP / Postal code is required' });
    }

    const response = await fetch(`https://api.zippopotam.us/${country}/${encodeURIComponent(zip)}`);
    if (!response.ok) {
      return res.status(response.status).json({
        error: `Location not found for postal code ${zip} in ${country.toUpperCase()}`
      });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

// City + State lookup proxy
app.get('/api/city/:country/:state/:city', async (req, res) => {
  try {
    const country = (req.params.country || 'us').toLowerCase();
    const state = normalizeState(req.params.state);
    const city = (req.params.city || '').trim().toLowerCase();

    if (!state || !city) {
      return res.status(400).json({ error: 'State and City are required' });
    }

    const response = await fetch(`https://api.zippopotam.us/${country}/${encodeURIComponent(state.toLowerCase())}/${encodeURIComponent(city)}`);
    if (!response.ok) {
      return res.status(response.status).json({
        error: `Location not found for city ${city}, state ${state} in ${country.toUpperCase()}`
      });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message || 'Internal server error' });
  }
});

// NLU Query parser endpoint
app.post('/api/parse-query', (req, res) => {
  const { query } = req.body || {};
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  const q = query.trim();
  const zipMatch = q.match(/\b\d{5}\b/);
  
  if (zipMatch) {
    return res.json({
      intent: 'POSTAL_CODE_LOOKUP',
      country: 'us',
      postalCode: zipMatch[0],
      rawQuery: q
    });
  }

  // City match patterns
  // e.g. "zip codes for Belmont Massachusetts", "city lookup Belmont MA", "Belmont, CA"
  const forMatch = q.match(/(?:zip\s*codes?\s+(?:for|in)|city\s+lookup)\s+([a-zA-Z\s]+?)(?:,\s*|\s+)([a-zA-Z\s]+)$/i);
  if (forMatch) {
    const city = forMatch[1].trim();
    const state = normalizeState(forMatch[2]);
    return res.json({
      intent: 'CITY_LOOKUP',
      country: 'us',
      city,
      state,
      rawQuery: q
    });
  }

  res.json({
    intent: 'UNKNOWN',
    rawQuery: q,
    message: 'Could not automatically detect ZIP code or City+State pattern'
  });
});

app.listen(3000);
export default httpServerHandler({ port: 3000 });
