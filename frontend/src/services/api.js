const API_BASE = '/api';

export async function fetchBootstrap() {
  const res = await fetch(`${API_BASE}/bootstrap/`);
  if (!res.ok) throw new Error(`Bootstrap failed with status ${res.status}`);
  return res.json();
}

export async function createOrder(orderPayload) {
  const res = await fetch(`${API_BASE}/orders/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderPayload),
  });
  const data = await res.json();
  if (!res.ok) {
    const errorMsg = data.error || (data.errors ? JSON.stringify(data.errors) : 'Failed to place order');
    throw new Error(errorMsg);
  }
  return data;
}

export async function verifyOrderPayment(orderRef, trxref) {
  const res = await fetch(`${API_BASE}/orders/${orderRef}/verify/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trxref, reference: trxref }),
  });
  if (!res.ok) throw new Error('Payment verification failed');
  return res.json();
}

export async function askAssistant(message) {
  const res = await fetch(`${API_BASE}/chat/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error('Chat failed');
  return res.json();
}

export async function adminLogin(username, password) {
  const res = await fetch(`${API_BASE}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Invalid credentials');
  return data;
}

export async function fetchAdminOrders(filterStatus = '', query = '') {
  let url = `${API_BASE}/admin/orders/?`;
  if (filterStatus && filterStatus !== 'All') url += `status=${encodeURIComponent(filterStatus)}&`;
  if (query) url += `q=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch orders');
  return res.json();
}

export async function updateAdminOrderStatus(orderRef, orderStatus) {
  const res = await fetch(`${API_BASE}/admin/orders/${orderRef}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ order_status: orderStatus }),
  });
  if (!res.ok) throw new Error('Failed to update order status');
  return res.json();
}

export async function createFoodItem(foodData) {
  const res = await fetch(`${API_BASE}/food-items/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(foodData),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(JSON.stringify(err));
  }
  return res.json();
}

export async function updateFoodItem(id, updateData) {
  const res = await fetch(`${API_BASE}/food-items/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updateData),
  });
  if (!res.ok) throw new Error('Failed to update dish');
  return res.json();
}

export async function deleteFoodItem(id) {
  const res = await fetch(`${API_BASE}/food-items/${id}/`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete dish');
  return res.json();
}

export async function uploadDishImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const res = await fetch(`${API_BASE}/uploads/food-image/`, {
    method: 'POST',
    body: formData,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to upload image');
  return data;
}

export async function updateStoreSettings(settingsData) {
  const res = await fetch(`${API_BASE}/settings/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settingsData),
  });
  if (!res.ok) throw new Error('Failed to update settings');
  return res.json();
}
