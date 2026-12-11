const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isLoggedIn } = require('../middleware/auth');

// GET Checkout Page
router.get('/', isLoggedIn, async (req, res) => {
    try {
        const userId = req.session.user.id;
        
        const [cartItems] = await db.query(`
            SELECT c.id as cart_id, c.quantity, p.id as product_id, p.name, p.price, p.image_url 
            FROM cart_items c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_id = ?
        `, [userId]);

        if (cartItems.length === 0) {
            req.flash('error', 'Your cart is empty.');
            return res.redirect('/cart');
        }

        let total = 0;
        cartItems.forEach(item => {
            total += item.price * item.quantity;
        });

        // Fetch all active coupons from the database
        const [coupons] = await db.query('SELECT * FROM coupons WHERE is_active = TRUE');

        res.render('checkout', { 
            title: 'Checkout - StepNStyle', 
            cartItems: cartItems,
            total: total.toFixed(2),
            discount: 0,
            finalTotal: total.toFixed(2),
            activeCoupons: coupons 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// POST Process Order
router.post('/place-order', isLoggedIn, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { shipping_address, payment_method, coupon_code } = req.body;

        const [cartItems] = await db.query(`
            SELECT c.quantity, p.id as product_id, p.price 
            FROM cart_items c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_id = ?
        `, [userId]);

        if (cartItems.length === 0) return res.redirect('/cart');

        let total = 0;
        cartItems.forEach(item => total += item.price * item.quantity);

        // Check the database for the coupon
        let discount = 0;
        let couponId = null;

        if (coupon_code && coupon_code.trim() !== '') {
            const [coupons] = await db.query(
                'SELECT * FROM coupons WHERE code = ? AND is_active = TRUE', 
                [coupon_code.trim().toUpperCase()]
            );

            if (coupons.length > 0) {
                const coupon = coupons[0];
                couponId = coupon.id;

                if (total >= coupon.min_cart_value) {
                    discount = total * (coupon.discount_percent / 100);
                } else {
                    req.flash('error', `This coupon requires a minimum cart value of $${coupon.min_cart_value}.`);
                    return res.redirect('/checkout');
                }
            } else {
                req.flash('error', 'Invalid or expired coupon code.');
                return res.redirect('/checkout');
            }
        }

        const finalTotal = total - discount;

        // Create Order
        const [orderResult] = await db.query(
            'INSERT INTO orders (user_id, total_amount, discount_applied, coupon_id, shipping_address, payment_method, status) VALUES (?, ?, ?, ?, ?, ?, "Pending")',
            [userId, finalTotal, discount, couponId, shipping_address, payment_method]
        );
        const orderId = orderResult.insertId;

        for (let item of cartItems) {
            await db.query(
                'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
                [orderId, item.product_id, item.quantity, item.price]
            );
            await db.query(
                'UPDATE products SET stock = stock - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        // Clear Cart
        await db.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);

        req.flash('success', 'Order placed successfully!');
        res.redirect(`/orders/${orderId}`); 

    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error during checkout.');
    }
});

module.exports = router;