const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const low = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');
const path = require('path');

const app = express();
const adapter = new FileSync('db.json');
const db = low(adapter);
const JWT_SECRET = 'pharma_secret_key_2024';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Init DB defaults
db.defaults({
  users: [],
  medicines: [],
  orders: [],
  order_items: [],
  _seq: { users: 1, medicines: 1, orders: 1, order_items: 1 }
}).write();

function nextId(table) {
  const id = db.get(`_seq.${table}`).value();
  db.set(`_seq.${table}`, id + 1).write();
  return id;
}

// Seed data
if (!db.get('users').find({ email: 'admin@pharma.com' }).value()) {
  db.get('users').push({
    id: nextId('users'), name: 'Admin', email: 'admin@pharma.com',
    password: bcrypt.hashSync('admin123', 10), role: 'admin',
    created_at: new Date().toISOString()
  }).write();

  const medicines = [
    ['Paracetamol 500mg', 'Pain relief and fever reducer', 5.99, 100, 'Pain Relief', 'https://placehold.co/200x200?text=Paracetamol', 0],
    ['Amoxicillin 250mg', 'Antibiotic for bacterial infections', 12.99, 50, 'Antibiotics', 'https://placehold.co/200x200?text=Amoxicillin', 1],
    ['Ibuprofen 400mg', 'Anti-inflammatory pain reliever', 7.99, 80, 'Pain Relief', 'https://placehold.co/200x200?text=Ibuprofen', 0],
    ['Cetirizine 10mg', 'Antihistamine for allergies', 6.49, 120, 'Allergy', 'https://placehold.co/200x200?text=Cetirizine', 0],
    ['Omeprazole 20mg', 'Reduces stomach acid', 9.99, 60, 'Digestive', 'https://placehold.co/200x200?text=Omeprazole', 0],
    ['Metformin 500mg', 'Diabetes medication', 15.99, 40, 'Diabetes', 'https://placehold.co/200x200?text=Metformin', 1],
    ['Aspirin 75mg', 'Blood thinner and pain relief', 4.99, 150, 'Cardiovascular', 'https://placehold.co/200x200?text=Aspirin', 0],
    ['Vitamin D3 1000IU', 'Vitamin supplement', 8.99, 200, 'Vitamins', 'https://placehold.co/200x200?text=VitaminD', 0]
  ];
  medicines.forEach(([name, description, price, stock, category, image, prescription_required]) => {
    db.get('medicines').push({ id: nextId('medicines'), name, description, price, stock, category, image, prescription_required, created_at: new Date().toISOString() }).write();
  });
}

// Auth Middleware
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const adminMiddleware = (req, res, next) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
};

// Auth
app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  if (db.get('users').find({ email }).value()) return res.status(400).json({ error: 'Email already exists' });
  const user = { id: nextId('users'), name, email, password: bcrypt.hashSync(password, 10), role: 'user', created_at: new Date().toISOString() };
  db.get('users').push(user).write();
  res.json({ message: 'Registered successfully' });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.get('users').find({ email }).value();
  if (!user || !bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Invalid credentials' });
  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

// Medicines
app.get('/api/medicines', (req, res) => {
  const { category, search } = req.query;
  let meds = db.get('medicines').filter(m => m.stock > 0).value();
  if (category) meds = meds.filter(m => m.category === category);
  if (search) {
    const q = search.toLowerCase();
    meds = meds.filter(m => m.name.toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q));
  }
  res.json(meds);
});

app.get('/api/medicines/:id', (req, res) => {
  const med = db.get('medicines').find({ id: parseInt(req.params.id) }).value();
  if (!med) return res.status(404).json({ error: 'Not found' });
  res.json(med);
});

app.get('/api/categories', (req, res) => {
  const cats = [...new Set(db.get('medicines').value().map(m => m.category))];
  res.json(cats);
});

// Orders
app.post('/api/orders', authMiddleware, (req, res) => {
  const { items, address } = req.body;
  let total = 0;
  const orderItems = [];

  for (const item of items) {
    const med = db.get('medicines').find({ id: item.medicineId }).value();
    if (!med || med.stock < item.quantity) return res.status(400).json({ error: `Insufficient stock for ${med?.name || 'medicine'}` });
    total += med.price * item.quantity;
    orderItems.push({ medicineId: item.medicineId, quantity: item.quantity, price: med.price, name: med.name });
  }

  const orderId = nextId('orders');
  db.get('orders').push({ id: orderId, user_id: req.user.id, total, address, status: 'pending', created_at: new Date().toISOString() }).write();

  orderItems.forEach(item => {
    db.get('order_items').push({ id: nextId('order_items'), order_id: orderId, medicine_id: item.medicineId, quantity: item.quantity, price: item.price }).write();
    db.get('medicines').find({ id: item.medicineId }).assign({ stock: db.get('medicines').find({ id: item.medicineId }).value().stock - item.quantity }).write();
  });

  res.json({ message: 'Order placed successfully', orderId });
});

app.get('/api/orders', authMiddleware, (req, res) => {
  const orders = db.get('orders').filter({ user_id: req.user.id }).value().map(o => {
    const items = db.get('order_items').filter({ order_id: o.id }).value()
      .map(oi => { const m = db.get('medicines').find({ id: oi.medicine_id }).value(); return `${m?.name || 'Unknown'} x${oi.quantity}`; }).join(', ');
    return { ...o, items };
  }).reverse();
  res.json(orders);
});

// Admin
app.get('/api/admin/orders', authMiddleware, adminMiddleware, (req, res) => {
  const orders = db.get('orders').value().map(o => {
    const user = db.get('users').find({ id: o.user_id }).value();
    const items = db.get('order_items').filter({ order_id: o.id }).value()
      .map(oi => { const m = db.get('medicines').find({ id: oi.medicine_id }).value(); return `${m?.name || 'Unknown'} x${oi.quantity}`; }).join(', ');
    return { ...o, user_name: user?.name, user_email: user?.email, items };
  }).reverse();
  res.json(orders);
});

app.patch('/api/admin/orders/:id', authMiddleware, adminMiddleware, (req, res) => {
  db.get('orders').find({ id: parseInt(req.params.id) }).assign({ status: req.body.status }).write();
  res.json({ message: 'Updated' });
});

app.post('/api/admin/medicines', authMiddleware, adminMiddleware, (req, res) => {
  const med = { id: nextId('medicines'), ...req.body, created_at: new Date().toISOString() };
  db.get('medicines').push(med).write();
  res.json({ message: 'Added', id: med.id });
});

app.put('/api/admin/medicines/:id', authMiddleware, adminMiddleware, (req, res) => {
  db.get('medicines').find({ id: parseInt(req.params.id) }).assign(req.body).write();
  res.json({ message: 'Updated' });
});

app.delete('/api/admin/medicines/:id', authMiddleware, adminMiddleware, (req, res) => {
  db.get('medicines').remove({ id: parseInt(req.params.id) }).write();
  res.json({ message: 'Deleted' });
});

app.get('/api/admin/stats', authMiddleware, adminMiddleware, (req, res) => {
  const orders = db.get('orders').value();
  res.json({
    totalOrders: orders.length,
    totalRevenue: orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0),
    totalMedicines: db.get('medicines').value().length,
    totalUsers: db.get('users').filter({ role: 'user' }).value().length
  });
});

app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../frontend/index.html')));

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
