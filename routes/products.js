const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Home Page
router.get('/', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products');
        res.render('home', { title: 'StepNStyle Home', products: products });
    } catch (err) {
        console.error(err);
        res.send("Error loading home page");
    }
});

// Product Details Page
router.get('/product/:id', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        if (products.length === 0) return res.send('Product not found');
        res.render('product-details', { title: 'Product Details', product: products[0] });
    } catch (err) {
        console.error(err);
        res.send("Error loading product");
    }
});

module.exports = router;