const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { isAdmin } = require('../middleware/auth');

router.get('/', isAdmin, async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products');
        res.render('admin/products', { title: 'Admin - Products', products: products });
    } catch (err) {
        console.error(err);
        res.status(500).send("Database Error");
    }
});

router.post('/products/add', isAdmin, async (req, res) => {
    try {
        const { name, description, price, stock, category_id, image_url } = req.body;
        await db.query('INSERT INTO products (name, description, price, stock, category_id, image_url) VALUES (?, ?, ?, ?, ?, ?)', 
            [name, description, price, stock, category_id, image_url]);
        res.redirect('/admin');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Error adding product.');
        res.redirect('/admin');
    }
});

router.post('/products/delete/:id', isAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
        res.redirect('/admin');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Error deleting product (it might be linked to an order).');
        res.redirect('/admin');
    }
});
router.get('/products/edit/:id', isAdmin, async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        if (products.length === 0) return res.redirect('/admin');
        
        res.render('admin/edit-product', { 
            title: 'Edit Product', 
            product: products[0] 
        });
    } catch (err) {
        console.error(err);
        res.redirect('/admin');
    }
});

router.post('/products/edit/:id', isAdmin, async (req, res) => {
    try {
        const { name, description, price, stock, category_id, image_url } = req.body;
        await db.query(
            'UPDATE products SET name = ?, description = ?, price = ?, stock = ?, category_id = ?, image_url = ? WHERE id = ?',
            [name, description, price, stock, category_id, image_url, req.params.id]
        );
        res.redirect('/admin');
    } catch (err) {
        console.error(err);
        res.redirect('/admin');
    }
});

router.get('/orders', isAdmin, async (req, res) => {
    try {
        const [orders] = await db.query(`
            SELECT o.*, u.name as customer_name, u.email as customer_email 
            FROM orders o 
            JOIN users u ON o.user_id = u.id 
            ORDER BY o.created_at DESC
        `);
        
        res.render('admin/orders', { 
            title: 'Manage Orders - Admin', 
            orders: orders 
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.post('/orders/update-status/:id', isAdmin, async (req, res) => {
    try {
        const orderId = req.params.id;
        const { status } = req.body;

        await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
        
        req.flash('success', 'Order status updated successfully!');
        res.redirect('/admin/orders');
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.get('/users', isAdmin, async (req, res) => {
    try {
        const [users] = await db.query('SELECT id, name, email, phone, role, created_at FROM users ORDER BY created_at DESC');
        res.render('admin/users', { title: 'Manage Users - Admin', users: users });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.get('/discounts', isAdmin, async (req, res) => {
    try {
        const [coupons] = await db.query('SELECT * FROM coupons ORDER BY id DESC');
        res.render('admin/discounts', { title: 'Manage Discounts - Admin', coupons: coupons });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error');
    }
});

router.post('/discounts/add', isAdmin, async (req, res) => {
    try {
        const { code, discount_percent, min_cart_value } = req.body;
        
        await db.query(
            'INSERT INTO coupons (code, discount_percent, min_cart_value) VALUES (?, ?, ?)',
            [code.toUpperCase(), discount_percent, min_cart_value]
        );
        
        req.flash('success', 'Coupon created successfully!');
        res.redirect('/admin/discounts');
    } catch (err) {
        console.error(err);
        req.flash('error', 'Error creating coupon. Code might already exist.');
        res.redirect('/admin/discounts');
    }
});

router.post('/discounts/delete/:id', isAdmin, async (req, res) => {
    try {
        await db.query('DELETE FROM coupons WHERE id = ?', [req.params.id]);
        req.flash('success', 'Coupon deleted.');
        res.redirect('/admin/discounts');
    } catch (err) {
        console.error(err);
        res.redirect('/admin/discounts');
    }
});

module.exports = router;