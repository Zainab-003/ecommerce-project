# StepNStyle - E-Commerce Web Application

StepNStyle is a fully functional, responsive e-commerce platform specializing in footwear and bags. It features a complete customer shopping experience along with a comprehensive admin dashboard.

## Tech Stack
- **Backend:** Node.js, Express.js
- **Frontend:** EJS (Embedded JavaScript Templates), HTML5, CSS3, Vanilla JavaScript
- **Database:** MySQL (using `mysql2` with prepared statements)
- **Security:** Bcrypt (password hashing), CSRF Protection (`csurf`), Express-Session (authentication), Express-Validator
- **AI Feature:** Web Speech API (Voice Search)

## Key Features

### Customer Side:
- **Authentication:** Secure register, login, and forgot/reset password functionality.
- **Product Catalog:** Browse all products, filter by categories (Shoes/Bags), and search using text or **Voice Search AI**.
- **Shopping Cart:** Add items, update quantities, and remove items. Features inventory validation to prevent over-ordering.
- **Checkout & Orders:** Secure checkout with shipping address, Cash on Delivery simulation, and dynamic coupon code application. Users can view their order history and receipts.
- **Product Reviews:** Users can leave verified reviews on products they have purchased.

### Admin Dashboard:
- **Inventory Management:** Full CRUD (Create, Read, Update, Delete) for products with stock tracking.
- **Order Management:** View all customer orders and update their delivery status.
- **User Management:** View all registered users.
- **Discounts:** Create and manage dynamic discount coupons that apply automatically at checkout.

## 🛠️ Installation & Setup Guide

### Prerequisites
- Node.js installed
- MySQL installed (MySQL Workbench recommended)

### Steps:
1. **Clone the repository:**
   ```bash
   git clone <your-github-repo-link>
   cd ecommerce-project