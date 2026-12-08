const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isLoggedIn } = require('../middleware/auth'); 

// GET Cart Page
router.get('/', isLoggedIn, async (req, res) => {
    try {
        const userId = req.session.user.id;
        // Fetch cart items with product details
        const [cartItems] = await db.query(`
            SELECT c.id as cart_id, c.quantity, p.id as product_id, p.name, p.price, p.image_url 
            FROM cart_items c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_id = ?
        `, [userId]);

        // Calculate total
        let total = 0;
        cartItems.forEach(item => {
            total += item.price * item.quantity;
        });

        res.render('cart', { 
            title: 'Your Cart - StepNStyle', 
            cartItems: cartItems,
            total: total.toFixed(2) 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// POST Add to Cart
router.post('/add', isLoggedIn, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { product_id, quantity } = req.body;
        const qty = parseInt(quantity) || 1;

        // Check if item already in cart
        const [existing] = await db.query(
            'SELECT * FROM cart_items WHERE user_id = ? AND product_id = ?', 
            [userId, product_id]
        );

        if (existing.length > 0) {
            await db.query(
                'UPDATE cart_items SET quantity = quantity + ? WHERE user_id = ? AND product_id = ?',
                [qty, userId, product_id]
            );
        } else {
            await db.query(
                'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
                [userId, product_id, qty]
            );
        }

        req.flash('success', 'Item added to cart!');
        res.redirect('/cart'); 
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// POST Update Quantity
router.post('/update', isLoggedIn, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { cart_id, action } = req.body;

        if (action === 'increase') {
            await db.query('UPDATE cart_items SET quantity = quantity + 1 WHERE id = ? AND user_id = ?', [cart_id, userId]);
        } else if (action === 'decrease') {
            const [item] = await db.query('SELECT quantity FROM cart_items WHERE id = ? AND user_id = ?', [cart_id, userId]);
            if (item[0].quantity > 1) {
                await db.query('UPDATE cart_items SET quantity = quantity - 1 WHERE id = ? AND user_id = ?', [cart_id, userId]);
            } else {
                await db.query('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [cart_id, userId]);
            }
        }
        res.redirect('/cart');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// POST Remove Item
router.post('/remove', isLoggedIn, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { cart_id } = req.body;
        await db.query('DELETE FROM cart_items WHERE id = ? AND user_id = ?', [cart_id, userId]);
        res.redirect('/cart');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

module.exports = router;