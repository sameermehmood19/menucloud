// Tells realtime-service that a restaurant's menu changed (internal call, uses INTERNAL_API_KEY).
// Never throws: the upload already succeeded, so a failed notification must not fail it.
async function notifyMenuUpdated(code) {
  const url = (process.env.REALTIME_SERVICE_URL || 'http://localhost:4004') + '/notify';
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-internal-key': process.env.INTERNAL_API_KEY || '' },
      body: JSON.stringify({ code }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error('realtime-service answered ' + res.status);
    return true;
  } catch (err) {
    console.error('Could not notify realtime-service:', err.message);
    return false; // displays will still pick the change up with their 10 s polling
  }
}

module.exports = { notifyMenuUpdated };
