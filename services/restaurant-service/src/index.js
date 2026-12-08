// restaurant-service: restaurant CRUD, subscription toggle, public lookup for the display page.
const path = require('path');
// Load the root .env when running locally (ignored silently inside Docker,
// where docker-compose already injects the variables).
require('dotenv').config({ path: path.join(__dirname, '..', '..', '..', '.env') });

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set in .env');
  process.exit(1);
}

const express = require('express');
const cors = require('cors');
const restaurantRoutes = require('./routes/restaurants');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ service: 'restaurant-service', status: 'ok' }));
app.use('/', restaurantRoutes);
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 4002;
app.listen(PORT, () => console.log('restaurant-service listening on ' + PORT));
