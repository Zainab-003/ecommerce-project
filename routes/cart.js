const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isLoggedIn } = require('../middleware/auth'); 

// GET Cart Page
router.get('/', isLoggedIn, async (req, res) => {
    try {
        const userId = req.session.user.id;
        // Fetch cart items with product details (Including stock!)
        const [cartItems] = await db.query(`
            SELECT c.id as cart_id, c.quantity, p.id as product_id, p.name, p.price, p.image_url, p.stock 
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
        const qty = parseInt(quantity);
        if (isNaN(qty) || qty < 1) {
         req.flash('error', 'Invalid quantity.');
         return res.redirect('/cart');
}

        const [products] = await db.query('SELECT stock, name FROM products WHERE id = ?', [product_id]);
        const product = products[0];

        const [existing] = await db.query(
            'SELECT quantity FROM cart_items WHERE user_id = ? AND product_id = ?', 
            [userId, product_id]
        );
        const currentQty = existing.length > 0 ? existing[0].quantity : 0;

        if (currentQty + qty > product.stock) {
            req.flash('error', `Sorry, we only have ${product.stock} units of ${product.name} in stock.`);
            return res.redirect('/cart');
        }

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

        // Get current quantity and stock limit
        const [items] = await db.query(`
            SELECT c.quantity, p.stock 
            FROM cart_items c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.id = ? AND c.user_id = ?
        `, [cart_id, userId]);
        
        const item = items[0];

        if (action === 'increase') {
       
            if (item.quantity < item.stock) {
                await db.query('UPDATE cart_items SET quantity = quantity + 1 WHERE id = ? AND user_id = ?', [cart_id, userId]);
            } else {
                req.flash('error', 'Maximum stock limit reached for this item.');
            }
        } else if (action === 'decrease') {
            if (item.quantity > 1) {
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