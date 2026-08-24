import pkg from './package.json' with {type: 'json'}

export default {
	// import name from package.json
	name: pkg.name,
	triggers: {
		keywords: [
			'zip code',
			'zipcode',
			'postal code',
			'pincode',
			'city',
			'location',
			'new york',
			'newyork',
			'miami',
			'austin',
			'belmont',
			'chicago',
			'boston',
			'dallas',
			'houston',
			'newhouston',
			'losangeles',
			'sanfrancisco',
			'seattle',
			'denver',
			'atlanta',
			'zip',
			'postal'
		]
	},
	query_format: {
		regex: [
			// Standard patterns with HyperDart NER tokens
			'zip\\s*code\\s+HD_LOCATION.ZIP_CODES.*',
			'postal\\s*code\\s+HD_LOCATION.ZIP_CODES.*',
			'pincode\\s+HD_LOCATION.ZIP_CODES.*',
			'(what|which)\\s+(city|state)\\s+is\\s+(zip|postal)\\s*code\\s+HD_LOCATION.ZIP_CODES.*',
			'(zip|postal)\\s*codes?\\s+(for|in)\\s+HD_LOCATION.CITIES.*',
			'city\\s+lookup\\s+HD_LOCATION.CITIES.*',
			'.*HD_LOCATION.CITIES.*',
			'.*HD_LOCATION.ZIP_CODES.*',
			// Bare 5-digit US ZIP (e.g. "90210", "10001")
			'^\\d{5}$',
			// Bare 6-digit postal code (e.g. "110001", "201304")
			'^\\d{6}$',
			// City name patterns
			'new\\s*york.*',
			'miami.*',
			'austin.*',
			'belmont.*',
			'chicago.*',
			'boston.*',
			'dallas.*',
			'houston.*',
			'newhouston.*',
			'losangeles.*',
			'sanfrancisco.*',
			'seattle.*',
			'denver.*',
			'atlanta.*',
			// Catch-all word pattern to match single-word city names/typos
			'^[a-zA-Z]{3,20}$'
		]
	},

	server: {
		location: 'dist/backend/index.js',
		configPath: 'dist/backend/wrangler.jsonc',
		schemaPath: 'dist/backend/schema.jsonc'
	},
	client: {
		// location of client side code
		location: pkg.module,
		// name of the UMD module
		moduleName: pkg.umdName || 'HD' + pkg.name,
		// baseURL is only used in local testing and ignored after publish
		baseURL: '/' + pkg.name,
	},
	format: {
		mainline: true,
		sidebar: true
	},
	permissions: {},
	info: {
		title: 'Zip Code / City Lookup',
		description: 'Resolves postal/ZIP codes and city locations using Zippopotam.us'
	}
}
