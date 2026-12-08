// realtime-service - scaffold only: just a health endpoint for now.
const path = require('path');
// Load the root .env when running locally (ignored silently inside Docker,
// where docker-compose already injects the variables).
require('dotenv').config({ path: path.join(__dirname, '..', '..', '..', '.env') });

const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ service: 'realtime-service', status: 'ok' });
});

const PORT = process.env.PORT || 4004;
app.listen(PORT, () => console.log('realtime-service listening on ' + PORT));
