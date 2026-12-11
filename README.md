# StepNStyle - E-Commerce Website

An online store for footwear and bags, built with Node.js, Express.js, MySQL and EJS.
Course project for ITAP 4371 - E-Commerce (Fall 2026).


## Features

### Customer
- Home page with product grid, search bar, voice search and category filter
- Product details page with multiple images, stock, description and reviews
- Registration (validation, password confirmation, unique email) and login / logout
- Forgot password and reset password (simulated email)
- Add to Cart works only when logged in; guests are redirected to `/login` with a flash message
- Shopping cart with quantity update and remove, limited by stock
- Checkout with shipping address, payment method, instant coupon discount and order summary
- Order history and order details
- Product reviews and ratings
- Category pages and search results
- Responsive layout for phones and desktops

### Admin (`/admin`)
- Add, edit and delete products (multiple image URLs supported)
- View all users
- View all orders and update order status
- Create and delete discount coupons

## Tech Stack

Node.js, Express.js, MySQL (`mysql2`), EJS (header/footer partials), HTML, CSS, JavaScript

## Security

- Password hashing with bcryptjs (12 salt rounds)
- SQL injection prevention with prepared statements
- XSS prevention with EJS escaping
- Session-based authentication with role-based admin access
- CSRF protection with `csurf` on all POST forms
- Input validation with express-validator on registration
- Secure sessions: HttpOnly cookie, `sameSite`, 24-hour expiry, secret in `.env`

## AI Feature

**Voice search** using the browser Web Speech API. Click the microphone in the search bar and say a product name. Works in Chrome and Edge.

## Project Structure

```
ecommerce-project/
├── server.js
├── config/db.js
├── middleware/auth.js
├── routes/
├── views/
│   ├── partials/
│   └── admin/
├── public/
├── database/schema.sql
├── .env.example
└── package.json
```

## Database

Eight tables linked by foreign keys: `users`, `categories`, `products`, `reviews`, `cart_items`, `coupons`, `orders`, `order_items`.
ER diagram: `docs/ER-diagram.png`

## Setup

### Requirements
- Node.js v18+
- MySQL 8.x

### 1. Clone and install
```bash
git clone <https://github.com/Zainab-003/StepNStyle_ecommerce_project>
cd ecommerce-project
npm install
```

### 2. Create the database
```bash
mysql -u root -p < database/schema.sql
```
To re-import, run `DROP DATABASE IF EXISTS ecommerce_db;` first.

### 3. Configure environment
```bash
cp .env.example .env
```
Then edit `.env`:
```env
PORT=3000
SESSION_SECRET=any_long_random_string
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=ecommerce_db
```

### 4. Run
```bash
npm start
```
Open http://localhost:3000

## Admin Login

```
Email:    zainab@gmail.com
Password: 123456
```

After logging in, open **Admin Panel** from the navigation bar.
To test as a customer, register at `/register`.

## Main Routes

```
/                                  Home
/product/:id                       Product details
/category/:name                    Category page
/search?q=                         Search results
/register  /login  /logout         Authentication
/forgot-password                   Password reset
/cart                              Cart (login required)
/checkout                          Checkout (login required)
/orders  /orders/:id               Order history and details (login required)
/admin                             Admin panel (admin only)
```

## Notes

- Password reset is simulated: the link appears on screen instead of being emailed.
- Payment is a simulation only.

## Deliverables

- Source code: this repository
- Database schema: `database/schema.sql`
- ER diagram: `docs/ER-diagram.png`
- Project report (PDF) and demo video: add links here