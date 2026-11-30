const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/strains', require('./routes/strains'));
app.use('/api/batches', require('./routes/batches'));
app.use('/api/readings', require('./routes/readings'));
app.use('/api/audits', require('./routes/audits'));
app.use('/api/labs', require('./routes/labs'));
app.use('/api/genomics', require('./routes/genomics'));
app.use('/api/sensory', require('./routes/sensory'));
app.use('/api/recipes', require('./routes/recipes'));

app.use((req, res) => res.status(404).json({ error: 'Not found' }));

// Express 5 forwards rejected async handlers here.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error', detail: err.message });
});

module.exports = app;
