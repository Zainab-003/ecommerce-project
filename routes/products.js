const express = require('express');
const router = express.Router();
const db = require('../config/db');

// 1. HOME PAGE 
router.get('/', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products LIMIT 4');
        res.render('home', { 
            title: 'Featured Products', 
            products: products, 
            showBanner: true 
        }); 
    } catch (err) {
        console.error(err);
        res.send("Error loading home page");
    }
});

// 2. ALL PRODUCTS PAGE 
router.get('/products', async (req, res) => {
    try {
        const categoryFilter = req.query.category;
        let query = 'SELECT * FROM products';
        let queryParams = [];

        if (categoryFilter) {
            query = `
                SELECT p.* 
                FROM products p 
                JOIN categories c ON p.category_id = c.id 
                WHERE c.name = ?
            `;
            queryParams.push(categoryFilter);
        }

        const [products] = await db.query(query, queryParams);
        
        res.render('home', { 
            title: categoryFilter ? `${categoryFilter}` : 'All Products', 
            products: products, 
            showBanner: false,
            currentCategory: categoryFilter || 'All'
        }); 
    } catch (err) {
        console.error(err);
        res.send("Error loading products");
    }
});

// PRODUCT DETAILS PAGE
router.get('/product/:id', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        
        if (products.length === 0) {
            return res.send('Product not found');
        }

        // Fetch the reviews for this product
        const [reviews] = await db.query(`
            SELECT r.*, u.name as reviewer_name 
            FROM reviews r 
            JOIN users u ON r.user_id = u.id 
            WHERE r.product_id = ? 
            ORDER BY r.created_at DESC
        `, [req.params.id]);

        res.render('product-details', { 
            title: products[0].name, 
            product: products[0],
            reviews: reviews 
        });
    } catch (err) {
        console.error(err);
        res.send("Error loading product");
    }
});
// 4. SEARCH ROUTE 
router.get('/search', async (req, res) => {
    try {
        const searchQuery = req.query.q || '';
        const [products] = await db.query(
            'SELECT * FROM products WHERE name LIKE ? OR description LIKE ?', 
            [`%${searchQuery}%`, `%${searchQuery}%`]
        );
        res.render('home', { 
            title: `Search Results for: ${searchQuery}`, 
            products: products, 
            showBanner: false 
        }); 
    } catch (err) {
        console.error(err);
        res.send("Error loading search results");
    }
});

// 5. CATEGORY ROUTE 
router.get('/category/:name', async (req, res) => {
    try {
        const categoryName = req.params.name;
        const [products] = await db.query(`
            SELECT p.* 
            FROM products p 
            JOIN categories c ON p.category_id = c.id 
            WHERE c.name = ?
        `, [categoryName]);
        
        res.render('home', { 
            title: `${categoryName}`, 
            products: products, 
            showBanner: false,
            currentCategory: categoryName
        }); 
    } catch (err) {
        console.error(err);
        res.send("Error loading category");
    }
});

// PRODUCT DETAILS PAGE
router.get('/product/:id', async (req, res) => {
    try {
        const [products] = await db.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        if (products.length === 0) return res.send('Product not found');
        
        // This loads the product-details.ejs file
        res.render('product-details', { 
            title: products[0].name, 
            product: products[0] 
        });
    } catch (err) {
        console.error(err);
        res.send("Error loading product");
    }
});

module.exports = router;