const API = 'http://localhost:3000/api';
let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || 'null');
let editingMedId = null;

const categoryIcons = {
  'Pain Relief': 'fa-head-side-virus',
  'Antibiotics': 'fa-bacteria',
  'Allergy': 'fa-wind',
  'Digestive': 'fa-stomach',
  'Diabetes': 'fa-syringe',
  'Cardiovascular': 'fa-heart',
  'Vitamins': 'fa-capsules',
  'default': 'fa-pills'
};

// Page Navigation
function showPage(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(`page-${page}`).classList.add('active');
  window.scrollTo(0, 0);
  if (page === 'home') loadHome();
  if (page === 'orders') loadOrders();
  if (page === 'admin') loadAdmin();
}

// Auth UI
function updateAuthUI() {
  if (currentUser) {
    document.getElementById('authButtons').style.display = 'none';
    document.getElementById('userMenu').style.display = 'flex';
    document.getElementById('userName').textContent = `Hi, ${currentUser.name}`;
    document.getElementById('adminBtn').style.display = currentUser.role === 'admin' ? 'block' : 'none';
  } else {
    document.getElementById('authButtons').style.display = 'flex';
    document.getElementById('userMenu').style.display = 'none';
  }
}

async function login(e) {
  e.preventDefault();
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  try {
    const res = await fetch(`${API}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    token = data.token;
    currentUser = data.user;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(currentUser));
    updateAuthUI();
    showToast('Login successful!');
    showPage('home');
  } catch (err) {
    document.getElementById('loginError').textContent = err.message;
  }
}

async function register(e) {
  e.preventDefault();
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const password = document.getElementById('regPassword').value;
  try {
    const res = await fetch(`${API}/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    showToast('Registered! Please login.');
    showPage('login');
  } catch (err) {
    document.getElementById('regError').textContent = err.message;
  }
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  updateAuthUI();
  showPage('home');
  showToast('Logged out successfully');
}

// Home
async function loadHome() {
  await loadCategories();
  await loadMedicines();
}

async function loadCategories() {
  const res = await fetch(`${API}/categories`);
  const categories = await res.json();
  const grid = document.getElementById('categoriesGrid');
  const select = document.getElementById('categoryFilter');
  grid.innerHTML = categories.map(cat => `
    <div class="category-card" onclick="filterByCategory('${cat}')">
      <i class="fas ${categoryIcons[cat] || categoryIcons.default}"></i>
      <p>${cat}</p>
    </div>
  `).join('');
  select.innerHTML = '<option value="">All Categories</option>' +
    categories.map(c => `<option value="${c}">${c}</option>`).join('');
}

async function loadMedicines(params = '') {
  const res = await fetch(`${API}/medicines${params}`);
  const medicines = await res.json();
  const grid = document.getElementById('medicinesGrid');
  if (!medicines.length) {
    grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:#6b7280">No medicines found.</p>';
    return;
  }
  grid.innerHTML = medicines.map(m => `
    <div class="medicine-card">
      <img class="medicine-img" src="${m.image || 'https://via.placeholder.com/200?text=Medicine'}" alt="${m.name}" onerror="this.src='https://via.placeholder.com/200?text=Medicine'" />
      <div class="medicine-info">
        ${m.prescription_required ? '<span class="prescription-badge"><i class="fas fa-prescription"></i> Prescription Required</span>' : ''}
        <div class="medicine-name">${m.name}</div>
        <div class="medicine-desc">${m.description || ''}</div>
        <div class="medicine-footer">
          <span class="medicine-price">$${parseFloat(m.price).toFixed(2)}</span>
          <button class="btn-primary" onclick="addToCart(${m.id}, '${m.name}', ${m.price}, '${m.image}')">
            <i class="fas fa-cart-plus"></i> Add
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

function searchMedicines() {
  const q = document.getElementById('searchInput').value;
  loadMedicines(q ? `?search=${encodeURIComponent(q)}` : '');
  showPage('home');
}

function filterByCategory(cat) {
  if (cat) {
    document.getElementById('categoryFilter').value = cat;
    loadMedicines(`?category=${encodeURIComponent(cat)}`);
  } else {
    const val = document.getElementById('categoryFilter').value;
    loadMedicines(val ? `?category=${encodeURIComponent(val)}` : '');
  }
  document.getElementById('medicines-section').scrollIntoView({ behavior: 'smooth' });
}

// Cart
function addToCart(id, name, price, image) {
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ id, name, price, image, quantity: 1 });
  }
  saveCart();
  showToast(`${name} added to cart!`);
}

function saveCart() {
  localStorage.setItem('cart', JSON.stringify(cart));
  updateCartBadge();
  renderSidebarCart();
}

function updateCartBadge() {
  const total = cart.reduce((sum, i) => sum + i.quantity, 0);
  document.getElementById('cartBadge').textContent = total;
}

function showCart() {
  renderSidebarCart();
  document.getElementById('cartSidebar').classList.add('active');
  document.getElementById('cartOverlay').classList.add('active');
}

function closeCart() {
  document.getElementById('cartSidebar').classList.remove('active');
  document.getElementById('cartOverlay').classList.remove('active');
}

function renderSidebarCart() {
  const container = document.getElementById('sidebarCartItems');
  if (!cart.length) {
    container.innerHTML = '<p style="text-align:center;padding:2rem;color:#6b7280">Your cart is empty</p>';
    document.getElementById('sidebarTotal').textContent = '$0.00';
    return;
  }
  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <img class="cart-item-img" src="${item.image || 'https://via.placeholder.com/60?text=Med'}" onerror="this.src='https://via.placeholder.com/60?text=Med'" />
      <div class="cart-item-info">
        <div class="cart-item-name">${item.name}</div>
        <div>$${parseFloat(item.price).toFixed(2)} each</div>
        <div class="cart-item-controls">
          <button onclick="changeQty(${item.id}, -1)">-</button>
          <span>${item.quantity}</span>
          <button onclick="changeQty(${item.id}, 1)">+</button>
          <button onclick="removeFromCart(${item.id})" style="background:#ef4444">×</button>
        </div>
      </div>
    </div>
  `).join('');
  const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  document.getElementById('sidebarTotal').textContent = `$${total.toFixed(2)}`;
}

function changeQty(id, delta) {
  const item = cart.find(i => i.id === id);
  if (!item) return;
  item.quantity += delta;
  if (item.quantity <= 0) cart = cart.filter(i => i.id !== id);
  saveCart();
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
}

function proceedToCheckout() {
  if (!currentUser) {
    closeCart();
    showToast('Please login to checkout');
    showPage('login');
    return;
  }
  if (!cart.length) return;
  const total = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  document.getElementById('checkoutSummary').innerHTML = `
    <h4>Order Summary</h4>
    ${cart.map(i => `<div style="display:flex;justify-content:space-between;padding:0.5rem 0;border-bottom:1px solid #e5e7eb">
      <span>${i.name} × ${i.quantity}</span>
      <span>$${(i.price * i.quantity).toFixed(2)}</span>
    </div>`).join('')}
    <div style="display:flex;justify-content:space-between;padding:1rem 0;font-weight:bold;font-size:1.2rem">
      <span>Total</span><span>$${total.toFixed(2)}</span>
    </div>
  `;
  closeCart();
  document.getElementById('checkoutModal').classList.add('active');
  document.getElementById('checkoutOverlay').classList.add('active');
}

function closeCheckout() {
  document.getElementById('checkoutModal').classList.remove('active');
  document.getElementById('checkoutOverlay').classList.remove('active');
}

async function placeOrder(e) {
  e.preventDefault();
  const address = document.getElementById('deliveryAddress').value;
  try {
    const res = await fetch(`${API}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ items: cart.map(i => ({ medicineId: i.id, quantity: i.quantity })), address })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    cart = [];
    saveCart();
    closeCheckout();
    showToast('Order placed successfully!');
    showPage('orders');
  } catch (err) {
    showToast(err.message, true);
  }
}

// Orders
async function loadOrders() {
  if (!currentUser) { showPage('login'); return; }
  const res = await fetch(`${API}/orders`, { headers: { Authorization: `Bearer ${token}` } });
  const orders = await res.json();
  const container = document.getElementById('ordersList');
  if (!orders.length) {
    container.innerHTML = '<div style="text-align:center;padding:3rem;color:#6b7280"><i class="fas fa-box-open" style="font-size:4rem;margin-bottom:1rem"></i><p>No orders yet</p></div>';
    return;
  }
  container.innerHTML = orders.map(o => `
    <div class="order-card">
      <div class="order-header">
        <div>
          <strong>Order #${o.id}</strong>
          <div style="color:#6b7280;font-size:0.9rem">${new Date(o.created_at).toLocaleDateString()}</div>
        </div>
        <span class="status-badge status-${o.status}">${o.status.toUpperCase()}</span>
      </div>
      <div><strong>Items:</strong> ${o.items || 'N/A'}</div>
      <div><strong>Address:</strong> ${o.address}</div>
      <div style="margin-top:0.5rem;font-size:1.2rem;font-weight:bold;color:#2563eb">Total: $${parseFloat(o.total).toFixed(2)}</div>
    </div>
  `).join('');
}

// Admin
async function loadAdmin() {
  if (!currentUser || currentUser.role !== 'admin') { showPage('home'); return; }
  const res = await fetch(`${API}/admin/stats`, { headers: { Authorization: `Bearer ${token}` } });
  const stats = await res.json();
  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card"><i class="fas fa-shopping-bag"></i><div class="stat-value">${stats.totalOrders}</div><div>Total Orders</div></div>
    <div class="stat-card"><i class="fas fa-dollar-sign"></i><div class="stat-value">$${parseFloat(stats.totalRevenue).toFixed(2)}</div><div>Revenue</div></div>
    <div class="stat-card"><i class="fas fa-pills"></i><div class="stat-value">${stats.totalMedicines}</div><div>Medicines</div></div>
    <div class="stat-card"><i class="fas fa-users"></i><div class="stat-value">${stats.totalUsers}</div><div>Users</div></div>
  `;
  loadAdminMedicines();
  loadAdminOrders();
}

async function loadAdminMedicines() {
  const res = await fetch(`${API}/medicines`);
  const meds = await res.json();
  document.getElementById('adminMedicinesList').innerHTML = `
    <table>
      <thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
      <tbody>${meds.map(m => `
        <tr>
          <td>${m.name}</td>
          <td>${m.category}</td>
          <td>$${parseFloat(m.price).toFixed(2)}</td>
          <td>${m.stock}</td>
          <td>
            <button class="btn-outline" style="padding:0.4rem 0.8rem;margin-right:0.5rem" onclick="editMedicine(${m.id})">Edit</button>
            <button class="btn-danger" style="padding:0.4rem 0.8rem" onclick="deleteMedicine(${m.id})">Delete</button>
          </td>
        </tr>
      `).join('')}</tbody>
    </table>
  `;
}

async function loadAdminOrders() {
  const res = await fetch(`${API}/admin/orders`, { headers: { Authorization: `Bearer ${token}` } });
  const orders = await res.json();
  document.getElementById('adminOrdersList').innerHTML = `
    <table>
      <thead><tr><th>ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>${orders.map(o => `
        <tr>
          <td>#${o.id}</td>
          <td>${o.user_name}<br><small>${o.user_email}</small></td>
          <td>${o.items || 'N/A'}</td>
          <td>$${parseFloat(o.total).toFixed(2)}</td>
          <td><span class="status-badge status-${o.status}">${o.status}</span></td>
          <td>
            <select onchange="updateOrderStatus(${o.id}, this.value)" style="padding:0.4rem;border-radius:4px;border:1px solid #e5e7eb">
              ${['pending','confirmed','delivered','cancelled'].map(s => `<option value="${s}" ${o.status===s?'selected':''}>${s}</option>`).join('')}
            </select>
          </td>
        </tr>
      `).join('')}</tbody>
    </table>
  `;
}

async function updateOrderStatus(id, status) {
  await fetch(`${API}/admin/orders/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status })
  });
  showToast('Order status updated');
}

function showMedicineModal(med = null) {
  editingMedId = med ? med.id : null;
  document.getElementById('modalTitle').textContent = med ? 'Edit Medicine' : 'Add Medicine';
  document.getElementById('medName').value = med?.name || '';
  document.getElementById('medCategory').value = med?.category || '';
  document.getElementById('medPrice').value = med?.price || '';
  document.getElementById('medStock').value = med?.stock || '';
  document.getElementById('medDescription').value = med?.description || '';
  document.getElementById('medImage').value = med?.image || '';
  document.getElementById('medPrescription').checked = !!med?.prescription_required;
  document.getElementById('medicineModal').classList.add('active');
  document.getElementById('modalOverlay').classList.add('active');
}

async function editMedicine(id) {
  const res = await fetch(`${API}/medicines/${id}`);
  const med = await res.json();
  showMedicineModal(med);
}

async function deleteMedicine(id) {
  if (!confirm('Delete this medicine?')) return;
  await fetch(`${API}/admin/medicines/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
  showToast('Medicine deleted');
  loadAdminMedicines();
}

async function saveMedicine(e) {
  e.preventDefault();
  const body = {
    name: document.getElementById('medName').value,
    category: document.getElementById('medCategory').value,
    price: parseFloat(document.getElementById('medPrice').value),
    stock: parseInt(document.getElementById('medStock').value),
    description: document.getElementById('medDescription').value,
    image: document.getElementById('medImage').value,
    prescription_required: document.getElementById('medPrescription').checked ? 1 : 0
  };
  const url = editingMedId ? `${API}/admin/medicines/${editingMedId}` : `${API}/admin/medicines`;
  const method = editingMedId ? 'PUT' : 'POST';
  await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body)
  });
  closeModal();
  showToast(editingMedId ? 'Medicine updated' : 'Medicine added');
  loadAdminMedicines();
}

function closeModal() {
  document.getElementById('medicineModal').classList.remove('active');
  document.getElementById('modalOverlay').classList.remove('active');
}

function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById(`tab-${tab}`).classList.add('active');
}

function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.style.background = isError ? '#ef4444' : '#1f2937';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}

document.getElementById('searchInput').addEventListener('keypress', e => {
  if (e.key === 'Enter') searchMedicines();
});

// Init
updateAuthUI();
updateCartBadge();
loadHome();
