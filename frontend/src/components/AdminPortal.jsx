import React, { useState, useEffect } from 'react';
import {
  adminLogin,
  fetchAdminOrders,
  updateAdminOrderStatus,
  createFoodItem,
  updateFoodItem,
  deleteFoodItem,
  uploadDishImage,
  updateStoreSettings,
} from '../services/api';

export default function AdminPortal({
  settings,
  foodItems = [],
  categories = [],
  deliveryPlaces = [],
  deliveryTownFees = {},
  onRefreshData,
  onExitAdmin,
}) {
  // Auth state
  const [authToken, setAuthToken] = useState(() => localStorage.getItem('cp_admin_token') || '');
  const [loginUsername, setLoginUsername] = useState('admin');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Active tab: 'dishes', 'orders', 'delivery', 'settings'
  const [activeTab, setActiveTab] = useState('orders');
  const [toastMessage, setToastMessage] = useState(null);

  // Orders pipeline state
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState('All');
  const [orderSearch, setOrderSearch] = useState('');
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Food item form state
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState('Stir-Fry Noodles');
  const [dishPrice, setDishPrice] = useState('');
  const [dishPortion, setDishPortion] = useState('Regular Box (Serves 1)');
  const [dishBadge, setDishBadge] = useState('');
  const [dishDescription, setDishDescription] = useState('');
  const [dishImageUrl, setDishImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);

  // Delivery places state
  const [zonesList, setZonesList] = useState(deliveryPlaces);
  const [zonesFees, setZonesFees] = useState(deliveryTownFees);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('25.00');
  const [fallbackFee, setFallbackFee] = useState(settings?.delivery_fee_ghs || '25.00');
  const [zoneSearch, setZoneSearch] = useState('');

  // Store settings state
  const [isOrderingOpen, setIsOrderingOpen] = useState(settings?.is_ordering_open ?? true);
  const [closedReason, setClosedReason] = useState(settings?.closed_reason || '');
  const [vendorName, setVendorName] = useState(settings?.vendor_name || 'Chilies & Pepperoni');
  const [tagline, setTagline] = useState(settings?.tagline || '');
  const [openingHours, setOpeningHours] = useState(settings?.opening_hours || '');
  const [locationAddress, setLocationAddress] = useState(settings?.location_address || '');
  const [phoneNumber, setPhoneNumber] = useState(settings?.phone_number || '');
  const [whatsappNumber, setWhatsappNumber] = useState(settings?.whatsapp_number || '');
  const [deliveryEnabled, setDeliveryEnabled] = useState(settings?.delivery_enabled ?? true);
  const [pickupEnabled, setPickupEnabled] = useState(settings?.pickup_enabled ?? true);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ text: msg, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Login handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const data = await adminLogin(loginUsername, loginPassword);
      setAuthToken(data.token);
      localStorage.setItem('cp_admin_token', data.token);
      showToast('Welcome back, Kitchen Manager!');
    } catch (err) {
      setLoginError(err.message || 'Invalid credentials');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setAuthToken('');
    localStorage.removeItem('cp_admin_token');
    showToast('Signed out successfully.', 'info');
  };

  // Load orders
  const loadOrders = async () => {
    if (!authToken) return;
    setOrdersLoading(true);
    try {
      const data = await fetchAdminOrders(orderFilter, orderSearch);
      setOrders(data);
    } catch (err) {
      showToast('Failed to load orders pipeline', 'error');
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    if (authToken && activeTab === 'orders') {
      loadOrders();
      const interval = setInterval(loadOrders, 15000); // 15s auto-refresh
      return () => clearInterval(interval);
    }
  }, [authToken, activeTab, orderFilter, orderSearch]);

  // Update order status
  const handleStatusChange = async (orderRef, newStatus) => {
    try {
      await updateAdminOrderStatus(orderRef, newStatus);
      showToast(`Order ${orderRef} updated to: ${newStatus}`);
      loadOrders();
    } catch (err) {
      showToast('Failed to update status', 'error');
    }
  };

  // Dish modal helpers
  const openNewDishModal = () => {
    setEditingDish(null);
    setDishName('');
    setDishCategory(categories[1] || 'Stir-Fry Noodles');
    setDishPrice('60.00');
    setDishPortion('Regular Box (Serves 1)');
    setDishBadge('');
    setDishDescription('');
    setDishImageUrl('');
    setIsDishModalOpen(true);
  };

  const openEditDishModal = (dish) => {
    setEditingDish(dish);
    setDishName(dish.name);
    setDishCategory(dish.category);
    setDishPrice(dish.price_ghs);
    setDishPortion(dish.portion_size);
    setDishBadge(dish.badge || '');
    setDishDescription(dish.description);
    setDishImageUrl(dish.image_url);
    setIsDishModalOpen(true);
  };

  const handleImageFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await uploadDishImage(file);
      setDishImageUrl(res.url);
      showToast('Dish photograph uploaded successfully!');
    } catch (err) {
      showToast(err.message || 'Image upload failed', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveDish = async (e) => {
    e.preventDefault();
    if (!dishName.trim() || !dishPrice) {
      showToast('Name and price are required.', 'error');
      return;
    }

    const payload = {
      name: dishName.trim(),
      category: dishCategory,
      price_ghs: parseFloat(dishPrice).toFixed(2),
      portion_size: dishPortion.trim(),
      badge: dishBadge.trim(),
      description: dishDescription.trim(),
      image_url: dishImageUrl.trim(),
      is_available: editingDish ? editingDish.is_available : true,
    };

    try {
      if (editingDish) {
        await updateFoodItem(editingDish.id, payload);
        showToast(`Updated "${dishName}" successfully!`);
      } else {
        await createFoodItem(payload);
        showToast(`Added "${dishName}" to menu!`);
      }
      setIsDishModalOpen(false);
      onRefreshData();
    } catch (err) {
      showToast('Error saving dish. Please check your inputs.', 'error');
    }
  };

  const handleToggleAvailability = async (dish) => {
    try {
      const nextStatus = !dish.is_available;
      await updateFoodItem(dish.id, { is_available: nextStatus });
      showToast(`Marked "${dish.name}" as ${nextStatus ? 'Available' : 'Sold Out'}`);
      onRefreshData();
    } catch (err) {
      showToast('Failed to change availability', 'error');
    }
  };

  const handleDeleteDish = async (dish) => {
    if (!window.confirm(`Are you sure you want to remove "${dish.name}" from the catalog?`)) return;
    try {
      await deleteFoodItem(dish.id);
      showToast(`Removed "${dish.name}".`);
      onRefreshData();
    } catch (err) {
      showToast('Failed to remove dish', 'error');
    }
  };

  // Delivery places operations
  const handleAddZone = () => {
    if (!newZoneName.trim()) return;
    const cleanName = newZoneName.trim();
    if (zonesList.includes(cleanName)) {
      showToast('This delivery zone is already in your list.', 'error');
      return;
    }
    const updatedList = [...zonesList, cleanName];
    const updatedFees = { ...zonesFees, [cleanName]: parseFloat(newZoneFee).toFixed(2) };
    setZonesList(updatedList);
    setZonesFees(updatedFees);
    setNewZoneName('');
    showToast(`Added "${cleanName}" with custom fee GHS ${newZoneFee}. Remember to save!`);
  };

  const handleFeeChange = (zone, newFee) => {
    setZonesFees((prev) => ({
      ...prev,
      [zone]: newFee,
    }));
  };

  const handleRemoveZone = (zone) => {
    const updatedList = zonesList.filter((z) => z !== zone);
    const updatedFees = { ...zonesFees };
    delete updatedFees[zone];
    setZonesList(updatedList);
    setZonesFees(updatedFees);
    showToast(`Removed "${zone}". Click "Save Delivery Changes" to persist.`);
  };

  const handleSaveDeliveryZones = async () => {
    try {
      await updateStoreSettings({
        delivery_towns: zonesList,
        delivery_town_fees: zonesFees,
        delivery_fee_ghs: parseFloat(fallbackFee).toFixed(2),
      });
      showToast('Delivery zones and custom pricing saved successfully!');
      onRefreshData();
    } catch (err) {
      showToast('Failed to save delivery places', 'error');
    }
  };

  // Store settings operations
  const handleSaveMasterSettings = async (e) => {
    e.preventDefault();
    try {
      await updateStoreSettings({
        is_ordering_open: isOrderingOpen,
        closed_reason: closedReason,
        vendor_name: vendorName,
        tagline,
        opening_hours: openingHours,
        location_address: locationAddress,
        phone_number: phoneNumber,
        whatsapp_number: whatsappNumber,
        delivery_enabled: deliveryEnabled,
        pickup_enabled: pickupEnabled,
      });
      showToast('Master store settings updated successfully!');
      onRefreshData();
    } catch (err) {
      showToast('Failed to save store settings', 'error');
    }
  };

  // If not authenticated, render Login Screen
  if (!authToken) {
    return (
      <div className="admin-login-stage">
        <div className="admin-login-card">
          <div className="login-header">
            <span className="login-flame">🌶️</span>
            <h2>Chilies &amp; Pepperoni</h2>
            <p>Staff &amp; Kitchen Operations Portal</p>
          </div>

          {loginError && <div className="modal-error-alert">{loginError}</div>}

          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label>Staff Username</label>
              <input
                type="text"
                required
                placeholder="admin"
                value={loginUsername}
                onChange={(e) => setLoginUsername(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
              />
              <small className="field-hint">Default manager access: admin / chilies2026</small>
            </div>

            <button
              type="submit"
              className="btn-primary w-full"
              disabled={loginLoading}
            >
              {loginLoading ? 'Authenticating...' : 'Sign In to Dashboard →'}
            </button>
          </form>

          <button
            type="button"
            className="btn-back-storefront"
            onClick={onExitAdmin}
          >
            ← Back to Customer Storefront
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-dashboard-layout">
      {/* Toast banner */}
      {toastMessage && (
        <div className={`toast-notification toast-${toastMessage.type}`}>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Admin Sidebar Navigation */}
      <aside className="admin-sidebar">
        <div className="sidebar-brand">
          <span className="sidebar-logo">🌶️</span>
          <div>
            <div className="sidebar-title">KITCHEN HQ</div>
            <div className="sidebar-sub">Chilies &amp; Pepperoni</div>
          </div>
        </div>

        <div className="sidebar-status-box">
          <span className={`status-dot ${isOrderingOpen ? 'dot-open' : 'dot-closed'}`} />
          <span>Ordering: <strong>{isOrderingOpen ? 'ACTIVE' : 'PAUSED'}</strong></span>
        </div>

        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <span className="tab-icon">📋</span>
            <span>Orders Pipeline</span>
            {orders.length > 0 && <span className="tab-badge">{orders.length}</span>}
          </button>

          <button
            type="button"
            className={`nav-tab-btn ${activeTab === 'dishes' ? 'active' : ''}`}
            onClick={() => setActiveTab('dishes')}
          >
            <span className="tab-icon">🍲</span>
            <span>Food Catalog</span>
            <span className="tab-badge">{foodItems.length}</span>
          </button>

          <button
            type="button"
            className={`nav-tab-btn ${activeTab === 'delivery' ? 'active' : ''}`}
            onClick={() => setActiveTab('delivery')}
          >
            <span className="tab-icon">🛵</span>
            <span>Delivery &amp; Zones</span>
          </button>

          <button
            type="button"
            className={`nav-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <span className="tab-icon">⚙️</span>
            <span>Store Controls</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="sidebar-store-link"
            onClick={onExitAdmin}
          >
            👁️ Live Storefront
          </button>
          <button
            type="button"
            className="sidebar-logout-btn"
            onClick={handleLogout}
          >
            🚪 Sign Out
          </button>
        </div>
      </aside>

      {/* Admin Main Work Stage */}
      <main className="admin-main-stage">
        {/* TAB 1: ORDERS PIPELINE */}
        {activeTab === 'orders' && (
          <div className="tab-content">
            <div className="tab-header-row">
              <div>
                <h2>Incoming Kitchen Orders Pipeline</h2>
                <p>Track payments, food preparation status, and rider dispatches in real-time.</p>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={loadOrders}
                disabled={ordersLoading}
              >
                {ordersLoading ? 'Refreshing...' : '🔄 Refresh Orders'}
              </button>
            </div>

            {/* Filter Pills & Search */}
            <div className="admin-filters-bar">
              <div className="filter-pills-row">
                {[
                  'All',
                  'Pending Payment',
                  'Paid',
                  'Preparing in Kitchen',
                  'Ready for Pickup / Rider Dispatched',
                  'Delivered / Completed',
                ].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`filter-pill ${orderFilter === st ? 'active' : ''}`}
                    onClick={() => setOrderFilter(st)}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <div className="order-search-box">
                <input
                  type="text"
                  placeholder="Search by CP reference, customer name, phone, town..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Orders Cards Grid */}
            {orders.length === 0 ? (
              <div className="empty-catalog-box">
                <div className="empty-icon">📦</div>
                <h3>No orders found</h3>
                <p>Orders matching your filter will appear here in real-time.</p>
              </div>
            ) : (
              <div className="admin-orders-grid">
                {orders.map((ord) => (
                  <div key={ord.id} className="admin-order-card">
                    <div className="order-card-header">
                      <div>
                        <span className="order-ref-title">{ord.order_reference}</span>
                        <span className="order-time-stamp">
                          {new Date(ord.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <span
                        className={`payment-status-badge ${
                          ord.payment_status === 'paid' ? 'badge-paid' : 'badge-pending'
                        }`}
                      >
                        {ord.payment_status.toUpperCase()}
                      </span>
                    </div>

                    <div className="order-customer-box">
                      <div className="cust-name">👤 {ord.customer_full_name}</div>
                      <div className="cust-links">
                        <a href={`tel:${ord.customer_phone}`} className="cust-phone">
                          📞 {ord.customer_phone}
                        </a>
                        <span className="cust-email">✉️ {ord.customer_email}</span>
                      </div>
                      <div className="cust-fulfillment">
                        <span className="badge-fulfillment">
                          {ord.fulfillment_type === 'delivery' ? '🛵 DELIVERY' : '🛍️ PICKUP'}
                        </span>
                        {ord.delivery_town && (
                          <span className="dest-town">Destination: {ord.delivery_town}</span>
                        )}
                      </div>
                      {ord.delivery_address && (
                        <div className="cust-address">{ord.delivery_address}</div>
                      )}
                    </div>

                    {/* Itemized Kitchen Slip */}
                    <div className="order-items-slip">
                      <div className="slip-label">KITCHEN SLIP:</div>
                      {ord.items &&
                        ord.items.map((it, idx) => (
                          <div key={idx} className="slip-item-row">
                            <div className="slip-main">
                              <strong>{it.quantity}x</strong> {it.item_name}
                            </div>
                            <div className="slip-price">
                              GHS {parseFloat(it.line_total_ghs).toFixed(2)}
                            </div>
                            {it.item_note && (
                              <div className="slip-note-alert">
                                ⚠️ Note: "{it.item_note}"
                              </div>
                            )}
                          </div>
                        ))}
                    </div>

                    {/* Financial Summary */}
                    <div className="order-totals-row">
                      <span>Subtotal: GHS {parseFloat(ord.subtotal_ghs).toFixed(2)}</span>
                      <span>Delivery: GHS {parseFloat(ord.delivery_fee_ghs).toFixed(2)}</span>
                      <strong className="grand-price">
                        Total: GHS {parseFloat(ord.total_ghs).toFixed(2)}
                      </strong>
                    </div>

                    {/* Status Changer */}
                    <div className="order-card-actions">
                      <label className="status-change-label">Order State:</label>
                      <select
                        className="status-dropdown"
                        value={ord.order_status}
                        onChange={(e) => handleStatusChange(ord.order_reference, e.target.value)}
                      >
                        <option value="Pending Payment">Pending Payment</option>
                        <option value="Paid">Paid</option>
                        <option value="Preparing in Kitchen">Preparing in Kitchen</option>
                        <option value="Ready for Pickup / Rider Dispatched">
                          Ready / Dispatched
                        </option>
                        <option value="Delivered / Completed">Delivered / Completed</option>
                        <option value="Cancelled / Refunded">Cancelled / Refunded</option>
                      </select>

                      <a
                        href={`/api/orders/${ord.order_reference}/receipt/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-print-slip"
                      >
                        🖨️ Receipt
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: FOOD CATALOG MANAGEMENT */}
        {activeTab === 'dishes' && (
          <div className="tab-content">
            <div className="tab-header-row">
              <div>
                <h2>Food Catalog &amp; Menu Dishes</h2>
                <p>Add new dishes, update spice levels, adjust prices, and toggle sold-out availability.</p>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={openNewDishModal}
              >
                + Add New Dish
              </button>
            </div>

            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Dish Photo</th>
                    <th>Dish Name &amp; Description</th>
                    <th>Category</th>
                    <th>Portion</th>
                    <th>Price</th>
                    <th>Badge</th>
                    <th>Availability</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {foodItems.map((dish) => (
                    <tr key={dish.id} className={!dish.is_available ? 'row-sold-out' : ''}>
                      <td>
                        <img
                          src={dish.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200'}
                          alt={dish.name}
                          className="table-dish-thumb"
                        />
                      </td>
                      <td>
                        <div className="table-dish-name">{dish.name}</div>
                        <div className="table-dish-desc">{dish.description}</div>
                      </td>
                      <td>{dish.category}</td>
                      <td>{dish.portion_size}</td>
                      <td>
                        <strong>GHS {parseFloat(dish.price_ghs).toFixed(2)}</strong>
                      </td>
                      <td>
                        {dish.badge ? (
                          <span className="table-badge">{dish.badge}</span>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn-toggle-avail ${
                            dish.is_available ? 'btn-is-avail' : 'btn-is-sold'
                          }`}
                          onClick={() => handleToggleAvailability(dish)}
                        >
                          {dish.is_available ? '🟢 Available' : '🔴 Sold Out'}
                        </button>
                      </td>
                      <td>
                        <div className="table-actions-group">
                          <button
                            type="button"
                            className="btn-table-edit"
                            onClick={() => openEditDishModal(dish)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-table-delete"
                            onClick={() => handleDeleteDish(dish)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: DELIVERY PLACES & CUSTOM FEES */}
        {activeTab === 'delivery' && (
          <div className="tab-content">
            <div className="tab-header-row">
              <div>
                <h2>Delivery Places &amp; Custom Pricing Matrix</h2>
                <p>Manage customer delivery zones across Accra and configure neighborhood-specific rates.</p>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={handleSaveDeliveryZones}
              >
                💾 Save Delivery Changes
              </button>
            </div>

            {/* Add Zone Card */}
            <div className="add-zone-card">
              <h3>+ Add New Delivery Neighborhood</h3>
              <div className="add-zone-form">
                <input
                  type="text"
                  placeholder="e.g. Cantonments, Airport West, Sakumono..."
                  value={newZoneName}
                  onChange={(e) => setNewZoneName(e.target.value)}
                />
                <div className="price-input-wrapper">
                  <span>GHS</span>
                  <input
                    type="number"
                    step="0.50"
                    placeholder="25.00"
                    value={newZoneFee}
                    onChange={(e) => setNewZoneFee(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleAddZone}
                >
                  Add to Matrix
                </button>
              </div>
            </div>

            {/* Search zones */}
            <div className="zone-search-wrapper">
              <input
                type="text"
                placeholder="Search active neighborhoods..."
                value={zoneSearch}
                onChange={(e) => setZoneSearch(e.target.value)}
              />
            </div>

            {/* Zones Grid */}
            <div className="zones-grid">
              {zonesList
                .filter((z) => z.toLowerCase().includes(zoneSearch.toLowerCase()))
                .map((zone) => (
                  <div key={zone} className="zone-card-item">
                    <div className="zone-info">
                      <span className="zone-pin">📍</span>
                      <strong className="zone-title">{zone}</strong>
                    </div>

                    <div className="zone-edit-price">
                      <span>GHS</span>
                      <input
                        type="number"
                        step="0.50"
                        value={zonesFees[zone] || '25.00'}
                        onChange={(e) => handleFeeChange(zone, e.target.value)}
                      />
                    </div>

                    <button
                      type="button"
                      className="btn-remove-zone"
                      onClick={() => handleRemoveZone(zone)}
                      title="Remove neighborhood"
                    >
                      ✕
                    </button>
                  </div>
                ))}
            </div>

            <div className="fallback-fee-box">
              <label>Default / Fallback Delivery Rate for Unlisted Neighborhoods:</label>
              <div className="price-input-wrapper inline-wrap">
                <span>GHS</span>
                <input
                  type="number"
                  step="0.50"
                  value={fallbackFee}
                  onChange={(e) => setFallbackFee(e.target.value)}
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: STORE SETTINGS & EMERGENCY PAUSE */}
        {activeTab === 'settings' && (
          <div className="tab-content">
            <div className="tab-header-row">
              <div>
                <h2>Store Controls &amp; Business Profile</h2>
                <p>Control the master online ordering switch, emergency alerts, and store profile.</p>
              </div>
            </div>

            <form onSubmit={handleSaveMasterSettings} className="settings-form-layout">
              {/* Master Open / Closed Toggle */}
              <div className="settings-card emergency-switch-card">
                <div className="switch-text-group">
                  <h3>Master Online Ordering Switch</h3>
                  <p>
                    When paused, customers cannot place orders, and a prominent notification banner appears across the site.
                  </p>
                </div>
                <label className="toggle-switch-ui">
                  <input
                    type="checkbox"
                    checked={isOrderingOpen}
                    onChange={(e) => setIsOrderingOpen(e.target.checked)}
                  />
                  <span className="slider-round" />
                </label>
              </div>

              {!isOrderingOpen && (
                <div className="form-group closed-reason-group">
                  <label>Custom Closed Notification Message:</label>
                  <input
                    type="text"
                    value={closedReason}
                    onChange={(e) => setClosedReason(e.target.value)}
                    placeholder="e.g. Kitchen is prepping lunch batches. Online orders reopen at 11:30 AM."
                  />
                </div>
              )}

              {/* Fulfillment toggles */}
              <div className="settings-card">
                <h3>Fulfillment Channels</h3>
                <div className="checkboxes-row">
                  <label className="checkbox-ui">
                    <input
                      type="checkbox"
                      checked={deliveryEnabled}
                      onChange={(e) => setDeliveryEnabled(e.target.checked)}
                    />
                    <span>Enable Doorstep Delivery</span>
                  </label>
                  <label className="checkbox-ui">
                    <input
                      type="checkbox"
                      checked={pickupEnabled}
                      onChange={(e) => setPickupEnabled(e.target.checked)}
                    />
                    <span>Enable Store Pickup</span>
                  </label>
                </div>
              </div>

              {/* Business Profile */}
              <div className="settings-card">
                <h3>Restaurant Profile &amp; Contact</h3>
                <div className="form-row-2">
                  <div className="form-group">
                    <label>Vendor Brand Name</label>
                    <input
                      type="text"
                      value={vendorName}
                      onChange={(e) => setVendorName(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Tagline</label>
                    <input
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>Operating Hours</label>
                    <input
                      type="text"
                      value={openingHours}
                      onChange={(e) => setOpeningHours(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>Physical Kitchen Location</label>
                    <input
                      type="text"
                      value={locationAddress}
                      onChange={(e) => setLocationAddress(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label>Phone Helpline</label>
                    <input
                      type="text"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label>WhatsApp Number</label>
                    <input
                      type="text"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <button type="submit" className="btn-primary btn-save-settings">
                💾 Save Master Store Settings
              </button>
            </form>
          </div>
        )}
      </main>

      {/* DISH CREATE / EDIT MODAL */}
      {isDishModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsDishModalOpen(false)}>
          <div
            className="modal-container dish-editor-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <h3>{editingDish ? 'Edit Dish Details' : '+ Add New Dish to Menu'}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setIsDishModalOpen(false)}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="dish-editor-form">
              <div className="form-row-2">
                <div className="form-group">
                  <label>Dish Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pepperoni Supreme Noodles"
                    value={dishName}
                    onChange={(e) => setDishName(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Category *</label>
                  <select
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value)}
                  >
                    {categories
                      .filter((c) => c !== 'All Dishes')
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="form-row-3">
                <div className="form-group">
                  <label>Price in GHS *</label>
                  <input
                    type="number"
                    step="0.50"
                    required
                    placeholder="65.00"
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Portion / Pack Size</label>
                  <input
                    type="text"
                    placeholder="Regular Box (Serves 1)"
                    value={dishPortion}
                    onChange={(e) => setDishPortion(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label>Promotional Badge</label>
                  <input
                    type="text"
                    placeholder="Best Seller, Extra Hot..."
                    value={dishBadge}
                    onChange={(e) => setDishBadge(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Description &amp; Ingredients</label>
                <textarea
                  rows={2}
                  placeholder="Springy egg noodles wok-tossed in signature smoked chili oil with beef pepperoni slices..."
                  value={dishDescription}
                  onChange={(e) => setDishDescription(e.target.value)}
                />
              </div>

              {/* Dual Image Engine: File Upload & URL */}
              <div className="form-group dual-upload-group">
                <label>Dish Photograph</label>
                <div className="dual-upload-options">
                  <div className="upload-file-box">
                    <label className="file-upload-btn">
                      📁 {uploadingImage ? 'Uploading...' : 'Upload Photo File'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageFileUpload}
                        disabled={uploadingImage}
                      />
                    </label>
                  </div>
                  <div className="or-divider">OR</div>
                  <input
                    type="url"
                    placeholder="Paste direct image link (e.g. Unsplash / CDN)..."
                    value={dishImageUrl}
                    onChange={(e) => setDishImageUrl(e.target.value)}
                  />
                </div>

                {dishImageUrl && (
                  <div className="image-preview-box">
                    <img src={dishImageUrl} alt="Preview" />
                  </div>
                )}
              </div>

              <div className="modal-footer-btns">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsDishModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingDish ? 'Save Dish Updates' : 'Add Dish to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
