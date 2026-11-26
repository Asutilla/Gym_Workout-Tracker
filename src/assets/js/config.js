/* ============================================================
   HEZRON ASCENSION — environment config
   One origin for the API. Every page loads this in <head> before
   any other script: the admin console guard runs before app.js,
   so it cannot rely on the shared helpers to know the base URL.
   ============================================================ */
window.HEZRON_API = 'http://127.0.0.1:8000';
