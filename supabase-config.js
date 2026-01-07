// Replace these with your actual Supabase credentials
const SUPABASE_URL = 'https://orrqizpbrskrsepbgnzm.supabase.co'; // e.g., https://xxxxx.supabase.co
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ycnFpenBicnNrcnNlcGJnbnptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQzMTMzMjksImV4cCI6MjA3OTg4OTMyOX0.KsUdDBqLfPXaInTyBLm1p_cKNm0Qnnuz4yPN8cULDLQ';

// Simple admin authentication (for demo - use proper auth in production)
// Expose on window so other modules can read it
window.ADMIN_PASSWORD = window.ADMIN_PASSWORD || 'admin123'; // Change this!
// Create a global var binding so legacy code can reference ADMIN_PASSWORD directly
var ADMIN_PASSWORD = window.ADMIN_PASSWORD;

// Initialize Supabase client safely. The CDN may expose a global `supabase` namespace,
// so avoid redeclaring a `const supabase` which can cause "Identifier 'supabase' has already been declared".
// Use the `createClient` function provided by the library and attach the client to `window.supabase`.
try {
	// createClient is provided by the supabase-js v2 CDN as a global function
	const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
	// If window.supabase already exists and looks like a client, preserve it; otherwise set it
	if (typeof window.supabase === 'undefined' || typeof window.supabase.from !== 'function') {
		window.supabase = client;
	}
} catch (err) {
	console.error('Error initializing Supabase client:', err);
}

// Provide a promise that resolves when a usable supabase client is available.
// Other modules can await window.supabaseReady before calling supabase methods.
if (!window.supabaseReady) {
	window.supabaseReady = new Promise((resolve, reject) => {
		// If client is already set up, resolve immediately
		if (typeof window.supabase !== 'undefined' && typeof window.supabase.from === 'function') {
			resolve(window.supabase);
			return;
		}

		let checks = 0;
		const maxChecks = 50; // ~5 seconds
		const interval = setInterval(() => {
			checks++;
			if (typeof createClient === 'function') {
				try {
					const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
					window.supabase = client;
					clearInterval(interval);
					resolve(window.supabase);
					return;
				} catch (e) {
					clearInterval(interval);
					reject(e);
					return;
				}
			}

			if (typeof window.supabase !== 'undefined' && typeof window.supabase.from === 'function') {
				clearInterval(interval);
				resolve(window.supabase);
				return;
			}

			if (checks >= maxChecks) {
				clearInterval(interval);
				reject(new Error('Supabase client did not become available in time'));
			}
		}, 100);
	});
}