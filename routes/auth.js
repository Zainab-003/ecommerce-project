const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

// --- REGISTER ---
// Show the register form
router.get('/register', (req, res) => {
    res.render('register', { title: 'Register' });
});

// Process the register form
router.post('/register', async (req, res) => {
    const { name, email, password, address, phone } = req.body;
    
    console.log("Form data received:", req.body); 

    try {
        const [exists] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (exists.length > 0) {
            req.flash('error', 'Email already registered');
            return res.redirect('/register');
        }

        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        console.log("Attempting to insert user...");

        await db.query(
            'INSERT INTO users (name, email, password, address, phone, role) VALUES (?, ?, ?, ?, ?, "user")',
            [name, email, hashedPassword, address, phone]
        );

        console.log("User inserted successfully!");
        req.flash('success', 'Registration successful! Please login.');
        res.redirect('/login');
    } catch (err) {
        console.error("Registration Error:", err); 
        res.send('Error during registration: ' + err.message);
    }
});

// --- LOGIN ---
// Show the login form
router.get('/login', (req, res) => {
    res.render('login', { title: 'Login' });
});

// Process the login form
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

        req.session.user = { id: user.id, name: user.name, role: user.role };
        req.flash('success', 'Welcome back!');
        res.redirect('/');
    } catch (err) {
        console.error(err);
        res.send('Error during login');
    }
});

// --- LOGOUT ---
router.get('/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/');
});

// --- FORGOT PASSWORD ---
// Show the form to enter email
router.get('/forgot-password', (req, res) => {
    res.render('forgot-password', { title: 'Forgot Password' });
});

// Handle the email submission
router.post('/forgot-password', async (req, res) => {
    const { email } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
        if (users.length === 0) {
            req.flash('error', 'Email not found');
            return res.redirect('/forgot-password');
        }

        // Generate a random token
        const crypto = require('crypto');
        const token = crypto.randomBytes(20).toString('hex');
        
        // Token expires in 1 hour
        const expiry = new Date(Date.now() + 3600000);

        // Save token to DB
        await db.query('UPDATE users SET reset_token = ?, reset_token_expiry = ? WHERE email = ?', 
            [token, expiry, email]);

        // SIMULATION: Instead of sending an email, we display the link on screen
        req.flash('success', `SIMULATED EMAIL: Click here to reset: <a href="/reset-password/${token}">Reset Password</a>`);
        res.redirect('/forgot-password');

    } catch (err) {
        console.error(err);
        res.send('Error');
    }
});

// --- RESET PASSWORD ---
// Show the reset form (requires token in URL)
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
        res.send('Error');
    }
});

// Handle the new password submission
router.post('/reset-password/:token', async (req, res) => {
    const { token } = req.params;
    const { password } = req.body;
    try {
        const [users] = await db.query('SELECT * FROM users WHERE reset_token = ? AND reset_token_expiry > NOW()', [token]);
        if (users.length === 0) {
            req.flash('error', 'Invalid or expired token.');
            return res.redirect('/login');
        }

        // Hash the new password
        const salt = await bcrypt.genSalt(12);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Update password and clear token
        await db.query('UPDATE users SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE reset_token = ?', 
            [hashedPassword, token]);

        req.flash('success', 'Password successfully reset! Please login.');
        res.redirect('/login');

    } catch (err) {
        console.error(err);
        res.send('Error');
    }
});

module.exports = router; 