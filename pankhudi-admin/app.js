require('dotenv').config();
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const db = require('./config/db'); // Initialize database connection

const app = express();
const PORT = process.env.PORT || 3002;

// View Engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Method Override for PUT/DELETE via POST
app.use((req, res, next) => {
  if (req.body && req.body._method) {
    req.method = req.body._method.toUpperCase();
    delete req.body._method;
  }
  next();
});

// Make moment available in all views
const moment = require('moment');
app.locals.moment = moment;
app.locals.appName = 'Pankhudi Silver';

// Routes
const adminRoutes = require('./routes/index');
const publicRoutes = require('./routes/public');
app.use('/admin', adminRoutes);
app.use('/api', publicRoutes);
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../index (2).html'));
});

// 404 Handler
app.use((req, res) => {
  res.status(404).render('pages/error', { title: '404 Not Found', message: 'Page not found.' });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).render('pages/error', { title: 'Server Error', message: err.message || 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`🚀 Pankhudi Silver Admin running at http://localhost:${PORT}/admin`);
  console.log(`📊 Dashboard: http://localhost:${PORT}/admin/dashboard`);
});

module.exports = app;
