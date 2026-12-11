const express = require('express');
const session = require('express-session');
const path = require('path');
const dotenv = require('dotenv');
const flash = require('connect-flash');
const csrf = require('csurf'); 

dotenv.config();
const db = require('./config/db');
const app = express();

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// EJS Setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Session & Flash Setup
app.use(session({
    secret: process.env.SESSION_SECRET, 
    resave: false,
    saveUninitialized: false,
    cookie: { 
        httpOnly: true, 
        maxAge: 1000 * 60 * 60 * 24, 
        sameSite: 'lax' 
    }
}));
app.use(flash());

// CSRF protection
const csrfProtection = csrf();
app.use(csrfProtection); 

// Global Variables (Passed to all EJS templates)
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.error = req.flash('error');
    res.locals.success = req.flash('success');
    res.locals.csrfToken = req.csrfToken(); 
    next();
});

// --- ROUTES ---
const authRoutes = require('./routes/auth');
app.use('/', authRoutes);

const cartRoutes = require('./routes/cart');
app.use('/cart', cartRoutes);

const orderRoutes = require('./routes/orders');
app.use('/orders', orderRoutes);

const productRoutes = require('./routes/products');
app.use('/', productRoutes);

const checkoutRoutes = require('./routes/checkout');
app.use('/checkout', checkoutRoutes);

const adminRoutes = require('./routes/admin');
app.use('/admin', adminRoutes);

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));