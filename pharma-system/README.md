# PharmaPlus - Online Pharmacy System

Complete full-stack online pharmacy application with backend and modern UI/UX.

## Features

### User Features
- Browse medicines by category
- Search medicines
- Add to cart
- Place orders with delivery address
- View order history
- User authentication (Register/Login)

### Admin Features
- Dashboard with statistics
- Manage medicines (Add/Edit/Delete)
- Manage orders and update status
- View all users and orders

## Tech Stack

**Backend:**
- Node.js + Express
- LowDB (JSON database)
- JWT authentication
- bcrypt password hashing

**Frontend:**
- HTML5, CSS3, JavaScript
- Modern responsive UI
- Font Awesome icons

## Installation & Setup

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Start Server
```bash
npm start
```

Server runs on: **http://localhost:3000**

### 3. Access Application
Open browser and go to: **http://localhost:3000**

## Default Credentials

**Admin Account:**
- Email: `admin@pharma.com`
- Password: `admin123`

## Project Structure

```
pharma-system/
├── backend/
│   ├── server.js          # Main server file
│   ├── package.json       # Dependencies
│   └── db.json           # Database (auto-created)
└── frontend/
    ├── index.html        # Main HTML
    ├── css/
    │   └── style.css     # Styles
    └── js/
        └── app.js        # Frontend logic
```

## API Endpoints

### Auth
- POST `/api/register` - Register new user
- POST `/api/login` - Login user

### Medicines
- GET `/api/medicines` - Get all medicines
- GET `/api/medicines/:id` - Get medicine by ID
- GET `/api/categories` - Get all categories

### Orders
- POST `/api/orders` - Place order (auth required)
- GET `/api/orders` - Get user orders (auth required)

### Admin (requires admin role)
- GET `/api/admin/stats` - Dashboard statistics
- GET `/api/admin/orders` - All orders
- PATCH `/api/admin/orders/:id` - Update order status
- POST `/api/admin/medicines` - Add medicine
- PUT `/api/admin/medicines/:id` - Update medicine
- DELETE `/api/admin/medicines/:id` - Delete medicine

## Usage

1. **Browse Medicines**: View available medicines on homepage
2. **Register/Login**: Create account or login
3. **Add to Cart**: Click "Add" button on medicines
4. **Checkout**: Click cart icon, then "Checkout"
5. **Place Order**: Enter delivery address and confirm
6. **View Orders**: Click "My Orders" to see order history

### Admin Panel
1. Login with admin credentials
2. Click "Admin" button in navbar
3. View statistics dashboard
4. Manage medicines and orders

## Sample Data

The system comes pre-loaded with:
- 8 sample medicines across different categories
- 1 admin account
- Categories: Pain Relief, Antibiotics, Allergy, Digestive, Diabetes, Cardiovascular, Vitamins

## Notes

- Cart data is stored in browser localStorage
- Database is stored in `db.json` file
- All passwords are hashed with bcrypt
- JWT tokens expire in 7 days

## Development

To run in development mode with auto-reload:
```bash
npm install -g nodemon
npm run dev
```

---

**Built with ❤️ for online pharmacy management**
