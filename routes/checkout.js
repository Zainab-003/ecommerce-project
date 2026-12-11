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

        // --- COUPON PREVIEW LOGIC ---
        let discount = 0;
        let appliedCoupon = '';
        let couponMessage = '';
        const previewCode = req.query.coupon_code;

        if (previewCode && previewCode.trim() !== '') {
            const [coupons] = await db.query(
                'SELECT * FROM coupons WHERE code = ? AND is_active = TRUE AND (expiry_date IS NULL OR expiry_date >= CURDATE())', 
                [previewCode.trim().toUpperCase()]
            );

            if (coupons.length > 0) {
                const coupon = coupons[0];
                if (total >= coupon.min_cart_value) {
                    discount = total * (coupon.discount_percent / 100);
                    appliedCoupon = coupon.code;
                    couponMessage = `Coupon ${coupon.code} applied successfully!`;
                } else {
                    couponMessage = `Minimum cart value for this coupon is $${coupon.min_cart_value}`;
                    req.flash('error', couponMessage);
                }
            } else {
                couponMessage = 'Invalid or expired coupon code.';
                req.flash('error', couponMessage);
            }
        }

        const finalTotal = total - discount;

        // Fetch active coupons
        const [activeCoupons] = await db.query('SELECT * FROM coupons WHERE is_active = TRUE');

        res.render('checkout', { 
            title: 'Checkout - StepNStyle', 
            cartItems: cartItems,
            total: total.toFixed(2),
            discount: discount.toFixed(2),
            finalTotal: finalTotal.toFixed(2),
            activeCoupons: activeCoupons,
            appliedCoupon: appliedCoupon,
            couponMessage: couponMessage
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// POST Process Order
router.post('/place-order', isLoggedIn, async (req, res) => {
    const connection = await db.getConnection(); 
    try {
        await connection.beginTransaction(); 

        const userId = req.session.user.id;
        const { shipping_address, payment_method, coupon_code } = req.body;

        const [cartItems] = await connection.query(`
            SELECT c.quantity, p.id as product_id, p.price, p.stock, p.name 
            FROM cart_items c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_id = ?
        `, [userId]);

        if (cartItems.length === 0) {
            await connection.rollback();
            return res.redirect('/cart');
        }

        let total = 0;
        cartItems.forEach(item => total += item.price * item.quantity);

        let discount = 0;
        let couponId = null;

        if (coupon_code && coupon_code.trim() !== '') {
            const [coupons] = await connection.query(
                'SELECT * FROM coupons WHERE code = ? AND is_active = TRUE AND (expiry_date IS NULL OR expiry_date >= CURDATE())', 
                [coupon_code.trim().toUpperCase()]
            );

            if (coupons.length > 0) {
                const coupon = coupons[0];
                couponId = coupon.id;

                if (total >= coupon.min_cart_value) {
                    discount = total * (coupon.discount_percent / 100);
                } else {
                    await connection.rollback();
                    req.flash('error', `This coupon requires a minimum cart value of $${coupon.min_cart_value}.`);
                    return res.redirect('/checkout');
                }
            } else {
                await connection.rollback();
                req.flash('error', 'Invalid or expired coupon code.');
                return res.redirect('/checkout');
            }
        }

        const finalTotal = total - discount;

        const [orderResult] = await connection.query(
            'INSERT INTO orders (user_id, total_amount, discount_applied, coupon_id, shipping_address, payment_method, status) VALUES (?, ?, ?, ?, ?, ?, "Pending")',
            [userId, finalTotal, discount, couponId, shipping_address, payment_method]
        );
        const orderId = orderResult.insertId;

        for (let item of cartItems) {
            if (item.stock < item.quantity) {
                await connection.rollback();
                req.flash('error', `Sorry, ${item.name} just went out of stock.`);
                return res.redirect('/cart');
            }

            await connection.query(
                'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
                [orderId, item.product_id, item.quantity, item.price]
            );
            await connection.query(
                'UPDATE products SET stock = stock - ? WHERE id = ?',
                [item.quantity, item.product_id]
            );
        }

        await connection.query('DELETE FROM cart_items WHERE user_id = ?', [userId]);

        await connection.commit(); 
        
        req.flash('success', 'Order placed successfully!');
        res.redirect(`/orders/${orderId}`); 

    } catch (err) {
        await connection.rollback(); 
        console.error(err);
        res.status(500).send('Server Error during checkout.');
    } finally {
        connection.release(); 
    }
});

// --- API ROUTE FOR INSTANT COUPON CHECK ---
router.get('/validate-coupon', isLoggedIn, async (req, res) => {
    try {
        const { code } = req.query;
        const userId = req.session.user.id;

        // Get cart total
        const [cartItems] = await db.query(`
            SELECT c.quantity, p.price 
            FROM cart_items c 
            JOIN products p ON c.product_id = p.id 
            WHERE c.user_id = ?
        `, [userId]);

        let total = 0;
        cartItems.forEach(item => total += item.price * item.quantity);

        // Check coupon in database
        const [coupons] = await db.query(
            'SELECT * FROM coupons WHERE code = ? AND is_active = TRUE AND (expiry_date IS NULL OR expiry_date >= CURDATE())', 
            [code.toUpperCase()]
        );

        if (coupons.length === 0) {
            return res.json({ valid: false, message: 'Invalid or expired coupon.' });
        }

        const coupon = coupons[0];
        
        if (total < coupon.min_cart_value) {
            return res.json({ valid: false, message: `Minimum cart value is $${coupon.min_cart_value}.` });
        }

        const discount = total * (coupon.discount_percent / 100);
        const finalTotal = total - discount;

        res.json({ 
            valid: true, 
            discount_percent: coupon.discount_percent,
            discountAmount: discount.toFixed(2),
            finalTotal: finalTotal.toFixed(2)
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ valid: false, message: 'Server error.' });
    }
});

module.exports = router;