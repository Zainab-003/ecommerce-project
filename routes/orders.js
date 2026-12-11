const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isLoggedIn } = require('../middleware/auth');

// GET ALL ORDERS (Order History Page)
router.get('/', isLoggedIn, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const [orders] = await db.query(
            'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', 
            [userId]
        );
        res.render('orders', { 
            title: 'My Orders - StepNStyle', 
            orders: orders 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// GET ORDER DETAILS (Receipt Page)
router.get('/:id', isLoggedIn, async (req, res) => {
    try {
        const orderId = req.params.id;
        const userId = req.session.user.id;
        const userRole = req.session.user.role;

        let query = 'SELECT * FROM orders WHERE id = ?';
        let params = [orderId];

        if (userRole !== 'admin') {
            query += ' AND user_id = ?';
            params.push(userId);
        }

        const [orders] = await db.query(query, params);
        
        if (orders.length === 0) {
            return res.status(404).send('Order not found or you do not have permission.');
        }

        // Fetch items AND check if a review already exists for each product
        const [items] = await db.query(`
            SELECT oi.quantity, oi.price, p.id as product_id, p.name, p.image_url,
            (SELECT id FROM reviews WHERE product_id = p.id AND user_id = ?) as has_reviewed
            FROM order_items oi 
            JOIN products p ON oi.product_id = p.id 
            WHERE oi.order_id = ?
        `, [userId, orderId]);

        res.render('order-details', { 
            title: 'Order Details - StepNStyle', 
            order: orders[0], 
            items: items 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

// POST NEW REVIEW (From the Order Details Page)
router.post('/:orderId/review/:productId', isLoggedIn, async (req, res) => {
    try {
        const orderId = req.params.orderId;
        const productId = req.params.productId;
        const userId = req.session.user.id;
        const { rating, comment } = req.body;

        await db.query(
            'INSERT INTO reviews (product_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
            [productId, userId, rating, comment]
        );

        req.flash('success', 'Thank you for your review!');
        res.redirect(`/orders/${orderId}`); 

    } catch (err) {
        console.error(err);
        req.flash('error', 'Error submitting review.');
        res.redirect(`/orders/${req.params.orderId}`);
    }
});

module.exports = router;