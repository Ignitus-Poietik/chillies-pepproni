const RAW_API_ORIGIN = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const API_BASE = RAW_API_ORIGIN ? `${RAW_API_ORIGIN}/api` : '/api';

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  if (RAW_API_ORIGIN && url.startsWith('/')) return `${RAW_API_ORIGIN}${url}`;
  return url;
}

/**
 * Sanitizes and serializes string, number, boolean, array, and object form fields
 * before sending payloads to the backend REST API.
 */
export function serializeTextField(value, fallback = '') {
  if (value === null || value === undefined) return fallback;
  return Array.from(String(value))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || code === 13 || code >= 32;
    })
    .join('')
    .trim();
}

export function serializePriceField(value, fallback = '0.00') {
  const parsed = parseFloat(value);
  if (Number.isNaN(parsed) || parsed < 0) return fallback;
  return parsed.toFixed(2);
}

export function serializeIntField(value, min = 1, max = 100) {
  const parsed = parseInt(value, 10);
  if (Number.isNaN(parsed)) return min;
  return Math.min(max, Math.max(min, parsed));
}

export function serializeOrderPayload(raw) {
  const items = Array.isArray(raw.items)
    ? raw.items.map((item) => ({
        food_item_id: serializeIntField(item.food_item_id, 1, 999999),
        quantity: serializeIntField(item.quantity, 1, 100),
        item_note: serializeTextField(item.item_note),
      }))
    : [];

  return {
    name_input_mode: raw.name_input_mode === 'split' ? 'split' : 'full',
    customer_full_name: serializeTextField(raw.customer_full_name),
    customer_first_name: serializeTextField(raw.customer_first_name),
    customer_middle_name: serializeTextField(raw.customer_middle_name),
    customer_last_name: serializeTextField(raw.customer_last_name),
    customer_phone: serializeTextField(raw.customer_phone),
    customer_email: serializeTextField(raw.customer_email).toLowerCase(),
    fulfillment_type: raw.fulfillment_type === 'pickup' ? 'pickup' : 'delivery',
    delivery_town: serializeTextField(raw.delivery_town),
    delivery_address: serializeTextField(raw.delivery_address),
    items,
  };
}

export function serializeProductPayload(raw) {
  const payload = {};
  if (raw.name !== undefined) payload.name = serializeTextField(raw.name);
  if (raw.category !== undefined) {
    payload.category = serializeTextField(raw.category, 'Stir-Fry Noodles');
  }
  if (raw.price_ghs !== undefined) {
    payload.price_ghs = serializePriceField(raw.price_ghs, '0.00');
  }
  if (raw.portion_size !== undefined) {
    payload.portion_size = serializeTextField(raw.portion_size, 'Regular Pack');
  }
  if (raw.badge !== undefined) payload.badge = serializeTextField(raw.badge);
  if (raw.description !== undefined) {
    payload.description = serializeTextField(raw.description);
  }
  if (raw.image_url !== undefined) {
    payload.image_url = serializeTextField(raw.image_url);
  }
  if (raw.is_available !== undefined) {
    payload.is_available = Boolean(raw.is_available);
  }
  return payload;
}

export function serializeRiderPayload(raw) {
  const payload = {};
  if (raw.name !== undefined) payload.name = serializeTextField(raw.name);
  if (raw.phone !== undefined) payload.phone = serializeTextField(raw.phone);
  if (raw.vehicle_type !== undefined) {
    payload.vehicle_type = serializeTextField(raw.vehicle_type, 'Motorbike');
  }
  if (raw.vehicle_number !== undefined) {
    payload.vehicle_number = serializeTextField(raw.vehicle_number).toUpperCase();
  }
  if (raw.assigned_zone !== undefined) {
    payload.assigned_zone = serializeTextField(
      raw.assigned_zone,
      'All Accra Zones'
    );
  }
  if (raw.status !== undefined) {
    payload.status = serializeTextField(raw.status, 'Available');
  }
  if (raw.is_active !== undefined) {
    payload.is_active = Boolean(raw.is_active);
  }
  return payload;
}

export function serializeSettingsPayload(raw) {
  const payload = {};
  if (raw.vendor_name !== undefined) {
    payload.vendor_name = serializeTextField(raw.vendor_name, 'Chilies & Pepperoni');
  }
  if (raw.tagline !== undefined) payload.tagline = serializeTextField(raw.tagline);
  if (raw.is_ordering_open !== undefined) {
    payload.is_ordering_open = Boolean(raw.is_ordering_open);
  }
  if (raw.closed_reason !== undefined) {
    payload.closed_reason = serializeTextField(raw.closed_reason);
  }
  if (raw.opening_hours !== undefined) {
    payload.opening_hours = serializeTextField(raw.opening_hours);
  }
  if (raw.open_time !== undefined) {
    payload.open_time = serializeTextField(raw.open_time, '08:00');
  }
  if (raw.close_time !== undefined) {
    payload.close_time = serializeTextField(raw.close_time, '22:30');
  }
  if (Array.isArray(raw.open_days)) {
    payload.open_days = raw.open_days
      .map((d) => serializeTextField(d))
      .filter(Boolean);
  }
  if (Array.isArray(raw.closed_dates)) {
    payload.closed_dates = raw.closed_dates
      .map((dt) => serializeTextField(dt))
      .filter(Boolean);
  }
  if (raw.auto_close_outside_hours !== undefined) {
    payload.auto_close_outside_hours = Boolean(raw.auto_close_outside_hours);
  }
  if (raw.location_address !== undefined) {
    payload.location_address = serializeTextField(raw.location_address);
  }
  if (raw.phone_number !== undefined) {
    payload.phone_number = serializeTextField(raw.phone_number);
  }
  if (raw.whatsapp_number !== undefined) {
    payload.whatsapp_number = serializeTextField(raw.whatsapp_number);
  }
  if (raw.delivery_enabled !== undefined) {
    payload.delivery_enabled = Boolean(raw.delivery_enabled);
  }
  if (raw.pickup_enabled !== undefined) {
    payload.pickup_enabled = Boolean(raw.pickup_enabled);
  }
  if (raw.delivery_fee_ghs !== undefined) {
    payload.delivery_fee_ghs = serializePriceField(raw.delivery_fee_ghs, '25.00');
  }
  if (Array.isArray(raw.delivery_towns)) {
    payload.delivery_towns = raw.delivery_towns
      .map((t) => serializeTextField(t))
      .filter(Boolean);
  }
  if (raw.delivery_town_fees && typeof raw.delivery_town_fees === 'object') {
    const cleanFees = {};
    Object.entries(raw.delivery_town_fees).forEach(([town, fee]) => {
      const cleanTown = serializeTextField(town);
      if (cleanTown) {
        cleanFees[cleanTown] = serializePriceField(fee, '25.00');
      }
    });
    payload.delivery_town_fees = cleanFees;
  }
  if (Array.isArray(raw.custom_categories)) {
    payload.custom_categories = raw.custom_categories
      .map((c) => serializeTextField(c))
      .filter((c) => c && c !== 'All Dishes');
  }
  return payload;
}

export function notifyStoreDataChanged() {
  const ts = String(Date.now());
  try {
    localStorage.setItem('cp_store_sync_ts', ts);
  } catch {
    // ignore storage errors
  }
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel('cp_store_sync');
      bc.postMessage({ type: 'store-updated', ts });
      bc.close();
    }
  } catch {
    // ignore broadcast errors
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('cp-store-sync'));
  }
}

export async function fetchBootstrap() {
  const res = await fetch(`${API_BASE}/bootstrap/?_t=${Date.now()}`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Bootstrap failed with status ${res.status}`);
  return res.json();
}

export async function createOrder(orderPayload) {
  const serialized = serializeOrderPayload(orderPayload);
  const res = await fetch(`${API_BASE}/orders/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(serialized),
  });
  const data = await res.json();
  if (!res.ok) {
    const errorMsg =
      data.error ||
      (data.errors ? JSON.stringify(data.errors) : 'Failed to place order');
    throw new Error(errorMsg);
  }
  return data;
}

export async function verifyOrderPayment(orderRef, trxref) {
  const cleanRef = serializeTextField(trxref);
  const res = await fetch(`${API_BASE}/orders/${encodeURIComponent(orderRef)}/verify/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trxref: cleanRef, reference: cleanRef }),
  });
  if (!res.ok) throw new Error('Payment verification failed');
  return res.json();
}

export async function askAssistant(message) {
  const cleanMsg = serializeTextField(message);
  const res = await fetch(`${API_BASE}/chat/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: cleanMsg }),
  });
  if (!res.ok) throw new Error('Chat failed');
  return res.json();
}

export async function adminLogin(username, password) {
  const res = await fetch(`${API_BASE}/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: serializeTextField(username),
      password: String(password ?? ''),
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Invalid credentials');
  return data;
}

export async function fetchAdminOrders(filterStatus = '', query = '') {
  let url = `${API_BASE}/admin/orders/?`;
  const cleanStatus = serializeTextField(filterStatus);
  const cleanQuery = serializeTextField(query);
  if (cleanStatus && cleanStatus !== 'All') {
    url += `status=${encodeURIComponent(cleanStatus)}&`;
  }
  if (cleanQuery) {
    url += `q=${encodeURIComponent(cleanQuery)}`;
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch orders');
  return res.json();
}

export async function updateAdminOrderStatus(orderRef, updatePayload) {
  const body =
    typeof updatePayload === 'string'
      ? { order_status: serializeTextField(updatePayload) }
      : {
          ...(updatePayload.order_status !== undefined
            ? { order_status: serializeTextField(updatePayload.order_status) }
            : {}),
          ...(updatePayload.assigned_rider !== undefined
            ? {
                assigned_rider:
                  updatePayload.assigned_rider === '' ||
                  updatePayload.assigned_rider === null
                    ? null
                    : Number(updatePayload.assigned_rider),
              }
            : {}),
        };

  const res = await fetch(`${API_BASE}/admin/orders/${encodeURIComponent(orderRef)}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('Failed to update order');
  return res.json();
}

export async function createFoodItem(foodData) {
  const serialized = serializeProductPayload(foodData);
  const res = await fetch(`${API_BASE}/food-items/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(serialized),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(JSON.stringify(err));
  }
  const data = await res.json();
  notifyStoreDataChanged();
  return data;
}

export async function updateFoodItem(id, updateData) {
  const serialized = serializeProductPayload(updateData);
  const res = await fetch(`${API_BASE}/food-items/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(serialized),
  });
  if (!res.ok) throw new Error('Failed to update product');
  const data = await res.json();
  notifyStoreDataChanged();
  return data;
}

export async function deleteFoodItem(id) {
  const res = await fetch(`${API_BASE}/food-items/${id}/`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete product');
  const data = await res.json();
  notifyStoreDataChanged();
  return data;
}

export async function fetchRiders() {
  const res = await fetch(`${API_BASE}/riders/`);
  if (!res.ok) throw new Error('Failed to load riders');
  return res.json();
}

export async function createRider(riderData) {
  const serialized = serializeRiderPayload(riderData);
  const res = await fetch(`${API_BASE}/riders/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(serialized),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(JSON.stringify(err));
  }
  const data = await res.json();
  notifyStoreDataChanged();
  return data;
}

export async function updateRider(id, updateData) {
  const serialized = serializeRiderPayload(updateData);
  const res = await fetch(`${API_BASE}/riders/${id}/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(serialized),
  });
  if (!res.ok) throw new Error('Failed to update rider');
  const data = await res.json();
  notifyStoreDataChanged();
  return data;
}

export async function deleteRider(id) {
  const res = await fetch(`${API_BASE}/riders/${id}/`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to remove rider');
  const data = await res.json();
  notifyStoreDataChanged();
  return data;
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
  const serialized = serializeSettingsPayload(settingsData);
  const res = await fetch(`${API_BASE}/settings/`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(serialized),
  });
  if (!res.ok) throw new Error('Failed to update settings');
  const data = await res.json();
  notifyStoreDataChanged();
  return data;
}
