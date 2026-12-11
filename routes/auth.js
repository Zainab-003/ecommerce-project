const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

// --- REGISTER ---
router.get('/register', (req, res) => {
    res.render('register', { title: 'Register' });
});

router.post('/register', async (req, res) => {
    const { name, email, password, address, phone, confirm_password } = req.body;
    
    try {
        // 1. Check if email already exists
        const [exists] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (exists.length > 0) {
            req.flash('error', 'Email already registered');
            return res.redirect('/register');
        }
        
        // 2. Check if passwords match
        if (password !== confirm_password) {
            req.flash('error', 'Passwords do not match.');
            return res.redirect('/register');
        }

        // 3. Check phone number format
        const phoneRegex = /^[0-9]{10,15}$/;
        if (!phoneRegex.test(phone)) {
            req.flash('error', 'Phone number must be between 10 and 15 digits and contain only numbers.');
            return res.redirect('/register');
        }

        // 4. Hash the password
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        // 5. Insert into database
        await db.query(
            'INSERT INTO users (name, email, password, address, phone, role) VALUES (?, ?, ?, ?, ?, "user")',
            [name, email, hashedPassword, address, phone]
        );

        req.flash('success', 'Registration successful! Please login.');
        res.redirect('/login');
    } catch (err) {
        console.error("Registration Error:", err); 
        // SECURITY FIX: Do not send err.message to the client
        res.status(500).send('Error during registration. Please try again later.');
    }
});

// --- LOGIN ---
router.get('/login', (req, res) => {
    res.render('login', { title: 'Login' });
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            req.flash('error', 'User not found');
            return res.redirect('/login');
        }

        const user = users[0];
        const isMatch = await bcrypt.compare(password, user.password);
        
        if (!isMatch) {
            req.flash('error', 'Incorrect password');
            return res.redirect('/login');
        }

        // Save all necessary user data to the session
        req.session.user = { 
            id: user.id, 
            name: user.name, 
            role: user.role,
            email: user.email,
            address: user.address,
            phone: user.phone
        };
        
        req.flash('success', 'Welcome back!');
        res.redirect('/');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error during login');
    }
});

// --- LOGOUT ---
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

// --- FORGOT PASSWORD ---
router.get('/forgot-password', (req, res) => {
    res.render('forgot-password', { title: 'Forgot Password' });
});

router.post('/forgot-password', async (req, res) => {
    const { email } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            req.flash('error', 'Email not found');
            return res.redirect('/forgot-password');
        }

        const crypto = require('crypto');
        const token = crypto.randomBytes(20).toString('hex');
        
        const expiry = new Date(Date.now() + 3600000); // 1 hour from now

        await db.query('UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE email = ?', 
            [token, expiry, email]);

        req.flash('success', `SIMULATED EMAIL: Click here to reset: <a href="/reset-password/${token}">Reset Password</a>`);
        res.redirect('/forgot-password');

    } catch (err) {
        console.error(err);
        res.status(500).send('Error');
    }
});

// --- RESET PASSWORD ---
router.get('/reset-password/:token', async (req, res) => {
    const { token } = req.params;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()', [token]);
        if (users.length === 0) {
            req.flash('error', 'Invalid or expired token.');
            return res.redirect('/login');
        }
        res.render('reset-password', { title: 'Reset Password', token: token });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error');
    }
});

router.post('/reset-password/:token', async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()', [token]);
        if (users.length === 0) {
            req.flash('error', 'Invalid or expired token.');
            return res.redirect('/login');
        }

        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        await db.query('UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE reset_token = ?', 
            [hashedPassword, token]);

        req.flash('success', 'Password successfully reset! Please login.');
        res.redirect('/login');

    } catch (err) {
        console.error(err);
        res.status(500).send('Error');
    }
});

module.exports = router;