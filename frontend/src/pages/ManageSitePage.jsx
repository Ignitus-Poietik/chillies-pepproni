import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
  FiClipboard,
  FiGrid,
  FiTruck,
  FiMapPin,
  FiSliders,
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiUpload,
  FiRefreshCw,
  FiPrinter,
  FiLogOut,
  FiExternalLink,
  FiAlertCircle,
  FiSearch,
  FiX,
  FiCheck,
  FiPhone,
  FiPower,
  FiTag,
} from 'react-icons/fi';
import {
  adminLogin,
  fetchAdminOrders,
  updateAdminOrderStatus,
  createFoodItem,
  updateFoodItem,
  deleteFoodItem,
  createRider,
  updateRider,
  deleteRider,
  uploadDishImage,
  updateStoreSettings,
  serializeTextField,
  serializePriceField,
} from '../services/api';
import {
  ALL_WEEKDAYS,
  evaluateStoreSchedule,
  formatScheduleSummary,
  formatTime12h,
} from '../utils/schedule';
import './ManageSitePage.css';

const FALLBACK_DISH_THUMB =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&auto=format&fit=crop&q=85';

export default function ManageSitePage({
  settings,
  foodItems = [],
  categories = [],
  deliveryPlaces = [],
  deliveryTownFees = {},
  riders = [],
  onRefreshData,
  onExitAdmin,
}) {
  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem('cp_admin_token') || ''
  );
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState('orders');

  // Orders Pipeline state
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('All');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  // Products Filter & Inline Price state
  const [productCategoryFilter, setProductCategoryFilter] = useState('All Dishes');
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [inlinePrices, setInlinePrices] = useState({});
  const [newCategoryName, setNewCategoryName] = useState('');

  // Product CRUD Modal state
  const [isDishModalOpen, setIsDishModalOpen] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState('Stir-Fry Noodles');
  const [dishPrice, setDishPrice] = useState('');
  const [dishPortion, setDishPortion] = useState('Regular Pack (Serves 1)');
  const [dishBadge, setDishBadge] = useState('');
  const [dishDescription, setDishDescription] = useState('');
  const [dishImageUrl, setDishImageUrl] = useState('');
  const [dishIsAvailable, setDishIsAvailable] = useState(true);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Riders CRUD Modal & Filter state
  const [riderSearchQuery, setRiderSearchQuery] = useState('');
  const [isRiderModalOpen, setIsRiderModalOpen] = useState(false);
  const [editingRider, setEditingRider] = useState(null);
  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderVehicleType, setRiderVehicleType] = useState('Motorbike');
  const [riderVehicleNumber, setRiderVehicleNumber] = useState('');
  const [riderZone, setRiderZone] = useState('All Accra Zones');
  const [riderStatus, setRiderStatus] = useState('Available');

  // Delivery Places state
  const [zonesList, setZonesList] = useState(deliveryPlaces);
  const [zonesFees, setZonesFees] = useState(deliveryTownFees);
  const [newZoneName, setNewZoneName] = useState('');
  const [newZoneFee, setNewZoneFee] = useState('25.00');
  const [fallbackFee, setFallbackFee] = useState(
    settings?.delivery_fee_ghs || '25.00'
  );
  const [zoneSearch, setZoneSearch] = useState('');

  // Store Settings state
  const [isOrderingOpen, setIsOrderingOpen] = useState(
    settings?.is_ordering_open ?? true
  );
  const [closedReason, setClosedReason] = useState(
    settings?.closed_reason || ''
  );
  const [vendorName, setVendorName] = useState(
    settings?.vendor_name || 'Chilies & Pepperoni'
  );
  const [tagline, setTagline] = useState(settings?.tagline || '');
  const [locationAddress, setLocationAddress] = useState(
    settings?.location_address || ''
  );
  const [phoneNumber, setPhoneNumber] = useState(settings?.phone_number || '');
  const [whatsappNumber, setWhatsappNumber] = useState(
    settings?.whatsapp_number || ''
  );
  const [deliveryEnabled, setDeliveryEnabled] = useState(
    settings?.delivery_enabled ?? true
  );
  const [pickupEnabled, setPickupEnabled] = useState(
    settings?.pickup_enabled ?? true
  );
  const [openTime, setOpenTime] = useState(settings?.open_time || '08:00');
  const [closeTime, setCloseTime] = useState(settings?.close_time || '22:30');
  const [openDays, setOpenDays] = useState(
    Array.isArray(settings?.open_days) && settings.open_days.length > 0
      ? settings.open_days
      : ALL_WEEKDAYS
  );
  const [closedDates, setClosedDates] = useState(
    Array.isArray(settings?.closed_dates) ? settings.closed_dates : []
  );
  const [newClosedDate, setNewClosedDate] = useState('');
  const [autoCloseOutsideHours, setAutoCloseOutsideHours] = useState(
    settings?.auto_close_outside_hours ?? true
  );

  const liveSchedule = evaluateStoreSchedule({
    ...settings,
    is_ordering_open: isOrderingOpen,
    delivery_enabled: deliveryEnabled,
    pickup_enabled: pickupEnabled,
    open_time: openTime,
    close_time: closeTime,
    open_days: openDays,
    closed_dates: closedDates,
    auto_close_outside_hours: autoCloseOutsideHours,
  });

  const computedOpeningHours = formatScheduleSummary({
    open_days: openDays,
    open_time: openTime,
    close_time: closeTime,
  });

  const editableCategories = categories.filter((c) => c !== 'All Dishes');

  const loadOrdersPipeline = useCallback(async () => {
    if (!authToken) return;
    setIsLoadingOrders(true);
    try {
      const data = await fetchAdminOrders(orderStatusFilter, orderSearchQuery);
      setOrders(data);
    } catch {
      toast.error('Unable to load incoming orders.');
    } finally {
      setIsLoadingOrders(false);
    }
  }, [authToken, orderStatusFilter, orderSearchQuery]);

  useEffect(() => {
    if (!authToken) return undefined;

    let active = true;
    const syncOrders = () => {
      fetchAdminOrders(orderStatusFilter, orderSearchQuery)
        .then((data) => {
          if (active) setOrders(data);
        })
        .catch(() => {});
    };

    syncOrders();
    const timer = setInterval(syncOrders, 15000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [authToken, orderStatusFilter, orderSearchQuery]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const data = await adminLogin(username, password);
      setAuthToken(data.token);
      localStorage.setItem('cp_admin_token', data.token);
      toast.success('Signed in to Admin Console.');
    } catch (err) {
      const msg = err.message || 'Invalid credentials.';
      setLoginError(msg);
      toast.error(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = () => {
    setAuthToken('');
    localStorage.removeItem('cp_admin_token');
    toast.info('Signed out of management session.');
  };

  // Instant 1-Click Business Open / Close Toggle
  const handleQuickOrderingToggle = async () => {
    const nextState = !isOrderingOpen;
    setIsOrderingOpen(nextState);
    try {
      await updateStoreSettings({ is_ordering_open: nextState });
      toast.success(
        nextState
          ? 'Store is now OPEN for online orders.'
          : 'Online ordering is now CLOSED.'
      );
      onRefreshData();
    } catch {
      setIsOrderingOpen(!nextState);
      toast.error('Could not toggle store ordering status.');
    }
  };

  // Instant 1-Click Delivery Open / Close Toggle
  const handleQuickDeliveryToggle = async () => {
    const nextDelivery = !deliveryEnabled;
    setDeliveryEnabled(nextDelivery);
    try {
      await updateStoreSettings({ delivery_enabled: nextDelivery });
      toast.success(
        nextDelivery
          ? 'Doorstep delivery is now OPEN.'
          : 'Doorstep delivery is now CLOSED.'
      );
      onRefreshData();
    } catch {
      setDeliveryEnabled(!nextDelivery);
      toast.error('Could not toggle delivery status.');
    }
  };

  const handleOpenTimeChange = async (nextOpenTime) => {
    setOpenTime(nextOpenTime);
    const nextSummary = formatScheduleSummary({
      open_days: openDays,
      open_time: nextOpenTime,
      close_time: closeTime,
    });
    try {
      await updateStoreSettings({
        open_time: nextOpenTime,
        opening_hours: nextSummary,
      });
      onRefreshData();
    } catch {
      toast.error('Failed to update delivery open time.');
    }
  };

  const handleCloseTimeChange = async (nextCloseTime) => {
    setCloseTime(nextCloseTime);
    const nextSummary = formatScheduleSummary({
      open_days: openDays,
      open_time: openTime,
      close_time: nextCloseTime,
    });
    try {
      await updateStoreSettings({
        close_time: nextCloseTime,
        opening_hours: nextSummary,
      });
      onRefreshData();
    } catch {
      toast.error('Failed to update delivery close time.');
    }
  };

  const handleAutoCloseToggle = async (nextAutoClose) => {
    setAutoCloseOutsideHours(nextAutoClose);
    try {
      await updateStoreSettings({ auto_close_outside_hours: nextAutoClose });
      onRefreshData();
    } catch {
      toast.error('Failed to update auto-close setting.');
    }
  };

  const handleToggleWeekday = async (dayName) => {
    const nextDays = openDays.includes(dayName)
      ? openDays.filter((d) => d !== dayName)
      : ALL_WEEKDAYS.filter((d) => openDays.includes(d) || d === dayName);
    setOpenDays(nextDays);
    const nextSummary = formatScheduleSummary({
      open_days: nextDays,
      open_time: openTime,
      close_time: closeTime,
    });
    try {
      await updateStoreSettings({
        open_days: nextDays,
        opening_hours: nextSummary,
      });
      onRefreshData();
    } catch {
      toast.error('Failed to update operating days.');
    }
  };

  const handleAddClosedDate = async () => {
    if (!newClosedDate) return;
    if (closedDates.includes(newClosedDate)) {
      toast.info('That date is already marked as closed.');
      return;
    }
    const nextDates = [...closedDates, newClosedDate].sort();
    setClosedDates(nextDates);
    setNewClosedDate('');
    try {
      await updateStoreSettings({ closed_dates: nextDates });
      toast.success(`Marked ${newClosedDate} as closed.`);
      onRefreshData();
    } catch {
      toast.error('Failed to save closed date.');
    }
  };

  const handleRemoveClosedDate = async (dateIso) => {
    const nextDates = closedDates.filter((d) => d !== dateIso);
    setClosedDates(nextDates);
    try {
      await updateStoreSettings({ closed_dates: nextDates });
      onRefreshData();
    } catch {
      toast.error('Failed to remove closed date.');
    }
  };

  // Orders Pipeline Actions
  const handleOrderStatusChange = async (orderRef, nextStatus) => {
    try {
      await updateAdminOrderStatus(orderRef, { order_status: nextStatus });
      toast.success(`Order ${orderRef} updated to "${nextStatus}".`);
      loadOrdersPipeline();
    } catch {
      toast.error('Failed to update order status.');
    }
  };

  const handleOrderRiderAssign = async (orderRef, riderId) => {
    try {
      await updateAdminOrderStatus(orderRef, {
        assigned_rider: riderId ? Number(riderId) : null,
      });
      toast.success(
        riderId
          ? `Assigned rider to order ${orderRef}.`
          : `Unassigned rider from order ${orderRef}.`
      );
      loadOrdersPipeline();
    } catch {
      toast.error('Failed to assign rider.');
    }
  };

  // Category Management Actions
  const handleAddCategory = async (e) => {
    e.preventDefault();
    const cleanCat = serializeTextField(newCategoryName);
    if (!cleanCat) return;
    if (editableCategories.includes(cleanCat)) {
      toast.error('Category already exists.');
      return;
    }
    const updatedCats = [...editableCategories, cleanCat];
    try {
      await updateStoreSettings({ custom_categories: updatedCats });
      setNewCategoryName('');
      toast.success(`Added category "${cleanCat}".`);
      onRefreshData();
    } catch {
      toast.error('Failed to add category.');
    }
  };

  const handleRemoveCategory = async (catToRemove) => {
    const inUse = foodItems.some((item) => item.category === catToRemove);
    if (inUse) {
      toast.error(
        `Cannot remove "${catToRemove}" while products are assigned to it.`
      );
      return;
    }
    const updatedCats = editableCategories.filter((c) => c !== catToRemove);
    try {
      await updateStoreSettings({ custom_categories: updatedCats });
      if (productCategoryFilter === catToRemove) {
        setProductCategoryFilter('All Dishes');
      }
      toast.info(`Removed category "${catToRemove}".`);
      onRefreshData();
    } catch {
      toast.error('Failed to remove category.');
    }
  };

  // Product CRUD & Inline Price Actions
  const openCreateDishModal = (defaultCat = '') => {
    setEditingDish(null);
    setDishName('');
    setDishCategory(
      defaultCat && defaultCat !== 'All Dishes'
        ? defaultCat
        : editableCategories[0] || 'Stir-Fry Noodles'
    );
    setDishPrice('55.00');
    setDishPortion('Regular Pack (Serves 1)');
    setDishBadge('');
    setDishDescription('');
    setDishImageUrl('');
    setDishIsAvailable(true);
    setIsDishModalOpen(true);
  };

  const openEditDishModal = (dish) => {
    setEditingDish(dish);
    setDishName(dish.name);
    setDishCategory(dish.category);
    setDishPrice(dish.price_ghs);
    setDishPortion(dish.portion_size);
    setDishBadge(dish.badge || '');
    setDishDescription(dish.description || '');
    setDishImageUrl(dish.image_url || '');
    setDishIsAvailable(dish.is_available);
    setIsDishModalOpen(true);
  };

  const handlePhotoFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingPhoto(true);
    const toastId = toast.loading('Uploading product image...');
    try {
      const res = await uploadDishImage(file);
      setDishImageUrl(res.url);
      toast.update(toastId, {
        render: 'Product image uploaded.',
        type: 'success',
        isLoading: false,
        autoClose: 2500,
      });
    } catch (err) {
      toast.update(toastId, {
        render: err.message || 'Image upload failed.',
        type: 'error',
        isLoading: false,
        autoClose: 3500,
      });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSaveDishSubmit = async (e) => {
    e.preventDefault();
    const cleanName = serializeTextField(dishName);
    const cleanCat = serializeTextField(dishCategory, 'Stir-Fry Noodles');
    const cleanPrice = serializePriceField(dishPrice, '');
    if (!cleanName || !cleanPrice) {
      toast.error('Product name and a valid GHS price are required.');
      return;
    }

    const payload = {
      name: cleanName,
      category: cleanCat,
      price_ghs: cleanPrice,
      portion_size: serializeTextField(dishPortion, 'Regular Pack'),
      badge: serializeTextField(dishBadge),
      description: serializeTextField(dishDescription),
      image_url: serializeTextField(dishImageUrl),
      is_available: dishIsAvailable,
    };

    try {
      if (editingDish) {
        await updateFoodItem(editingDish.id, payload);
        toast.success(`Updated "${cleanName}".`);
      } else {
        await createFoodItem(payload);
        toast.success(`Added "${cleanName}" to catalog.`);
      }
      setIsDishModalOpen(false);
      onRefreshData();
    } catch {
      toast.error('Could not save product details.');
    }
  };

  const handleInlinePriceSave = async (dish) => {
    const rawVal = inlinePrices[dish.id];
    if (rawVal === undefined) return;
    const formattedPrice = serializePriceField(rawVal, '');
    if (!formattedPrice) {
      toast.error('Enter a valid price in GHS.');
      return;
    }
    try {
      await updateFoodItem(dish.id, { price_ghs: formattedPrice });
      toast.success(`Updated "${dish.name}" price to GHS ${formattedPrice}.`);
      setInlinePrices((prev) => {
        const next = { ...prev };
        delete next[dish.id];
        return next;
      });
      onRefreshData();
    } catch {
      toast.error('Failed to update price.');
    }
  };

  const handleInlineCategoryChange = async (dish, nextCategory) => {
    try {
      await updateFoodItem(dish.id, { category: nextCategory });
      toast.success(`Moved "${dish.name}" to ${nextCategory}.`);
      onRefreshData();
    } catch {
      toast.error('Failed to update product category.');
    }
  };

  const handleToggleDishAvailability = async (dish) => {
    try {
      const nextAvailable = !dish.is_available;
      await updateFoodItem(dish.id, { is_available: nextAvailable });
      toast.success(
        `"${dish.name}" marked as ${nextAvailable ? 'Available' : 'Sold Out'}.`
      );
      onRefreshData();
    } catch {
      toast.error('Could not update availability.');
    }
  };

  const handleDeleteDish = async (dish) => {
    if (!window.confirm(`Remove "${dish.name}" from the catalog?`)) return;
    try {
      await deleteFoodItem(dish.id);
      toast.info(`Removed "${dish.name}".`);
      onRefreshData();
    } catch {
      toast.error('Failed to delete product.');
    }
  };

  // Rider CRUD Actions
  const openCreateRiderModal = () => {
    setEditingRider(null);
    setRiderName('');
    setRiderPhone('');
    setRiderVehicleType('Motorbike');
    setRiderVehicleNumber('');
    setRiderZone(zonesList[0] || 'All Accra Zones');
    setRiderStatus('Available');
    setIsRiderModalOpen(true);
  };

  const openEditRiderModal = (rider) => {
    setEditingRider(rider);
    setRiderName(rider.name);
    setRiderPhone(rider.phone);
    setRiderVehicleType(rider.vehicle_type || 'Motorbike');
    setRiderVehicleNumber(rider.vehicle_number || '');
    setRiderZone(rider.assigned_zone || 'All Accra Zones');
    setRiderStatus(rider.status || 'Available');
    setIsRiderModalOpen(true);
  };

  const handleSaveRiderSubmit = async (e) => {
    e.preventDefault();
    const cleanName = serializeTextField(riderName);
    const cleanPhone = serializeTextField(riderPhone);
    if (!cleanName || !cleanPhone) {
      toast.error('Rider full name and phone number are required.');
      return;
    }

    const payload = {
      name: cleanName,
      phone: cleanPhone,
      vehicle_type: riderVehicleType,
      vehicle_number: serializeTextField(riderVehicleNumber).toUpperCase(),
      assigned_zone: serializeTextField(riderZone, 'All Accra Zones'),
      status: riderStatus,
      is_active: true,
    };

    try {
      if (editingRider) {
        await updateRider(editingRider.id, payload);
        toast.success(`Updated rider "${cleanName}".`);
      } else {
        await createRider(payload);
        toast.success(`Added dispatch rider "${cleanName}".`);
      }
      setIsRiderModalOpen(false);
      onRefreshData();
    } catch {
      toast.error('Failed to save rider details.');
    }
  };

  const handleRiderStatusQuickChange = async (rider, nextStatus) => {
    try {
      await updateRider(rider.id, { status: nextStatus });
      toast.success(`${rider.name} status set to "${nextStatus}".`);
      onRefreshData();
    } catch {
      toast.error('Could not update rider status.');
    }
  };

  const handleDeleteRider = async (rider) => {
    if (!window.confirm(`Remove rider "${rider.name}"?`)) return;
    try {
      await deleteRider(rider.id);
      toast.info(`Removed rider "${rider.name}".`);
      onRefreshData();
    } catch {
      toast.error('Failed to remove rider.');
    }
  };

  // Delivery Zones Actions
  const handleAddDeliveryZone = () => {
    const cleanZone = serializeTextField(newZoneName);
    if (!cleanZone) return;
    if (zonesList.includes(cleanZone)) {
      toast.error('That neighborhood is already listed.');
      return;
    }
    const nextList = [...zonesList, cleanZone];
    const nextFees = {
      ...zonesFees,
      [cleanZone]: serializePriceField(newZoneFee, '25.00'),
    };
    setZonesList(nextList);
    setZonesFees(nextFees);
    setNewZoneName('');
    toast.info(`Added "${cleanZone}". Click Save Delivery Changes to publish.`);
  };

  const handleZoneFeeEdit = (zone, value) => {
    setZonesFees((prev) => ({
      ...prev,
      [zone]: value,
    }));
  };

  const handleRemoveDeliveryZone = (zone) => {
    setZonesList((prev) => prev.filter((item) => item !== zone));
    setZonesFees((prev) => {
      const copy = { ...prev };
      delete copy[zone];
      return copy;
    });
    toast.info(`Removed "${zone}". Click Save Delivery Changes to publish.`);
  };

  const handleSaveDeliveryMatrix = async () => {
    try {
      await updateStoreSettings({
        delivery_towns: zonesList,
        delivery_town_fees: zonesFees,
        delivery_fee_ghs: serializePriceField(fallbackFee, '25.00'),
      });
      toast.success('Delivery neighborhoods and custom fees saved.');
      onRefreshData();
    } catch {
      toast.error('Failed to save delivery pricing.');
    }
  };

  // Store Settings Save
  const handleSaveStoreSettings = async (e) => {
    e.preventDefault();
    try {
      await updateStoreSettings({
        is_ordering_open: isOrderingOpen,
        closed_reason: serializeTextField(closedReason),
        vendor_name: serializeTextField(vendorName, 'Chilies & Pepperoni'),
        tagline: serializeTextField(tagline),
        opening_hours: serializeTextField(computedOpeningHours),
        open_time: serializeTextField(openTime, '08:00'),
        close_time: serializeTextField(closeTime, '22:30'),
        open_days: openDays,
        closed_dates: closedDates,
        auto_close_outside_hours: autoCloseOutsideHours,
        location_address: serializeTextField(locationAddress),
        phone_number: serializeTextField(phoneNumber),
        whatsapp_number: serializeTextField(whatsappNumber),
        delivery_enabled: deliveryEnabled,
        pickup_enabled: pickupEnabled,
      });
      toast.success(
        'Business schedule, delivery hours, location, and store status updated.'
      );
      onRefreshData();
    } catch {
      toast.error('Failed to update store settings.');
    }
  };

  const filteredProducts = foodItems.filter((item) => {
    const matchesCat =
      productCategoryFilter === 'All Dishes' ||
      item.category === productCategoryFilter;
    const q = productSearchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      (item.description && item.description.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  const filteredRiders = riders.filter((r) => {
    const q = riderSearchQuery.toLowerCase().trim();
    return (
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.phone.toLowerCase().includes(q) ||
      (r.assigned_zone && r.assigned_zone.toLowerCase().includes(q)) ||
      (r.vehicle_number && r.vehicle_number.toLowerCase().includes(q))
    );
  });

  const paidRevenue = orders
    .filter((o) => o.payment_status === 'paid')
    .reduce((sum, o) => sum + parseFloat(o.total_ghs || 0), 0);

  const activeKitchenOrders = orders.filter(
    (o) =>
      o.order_status === 'Paid' ||
      o.order_status === 'Preparing in Kitchen' ||
      o.order_status === 'Ready for Pickup / Rider Dispatched'
  ).length;

  const availableRidersCount = riders.filter(
    (r) => r.status === 'Available'
  ).length;

  if (!authToken) {
    return (
      <div className="manage-login-page">
        <div className="manage-login-card">
          <div className="manage-login-header">
            <span className="manage-login-badge">CP Admin Console</span>
            <h1 className="manage-login-title">Sign In to Manage Store</h1>
            <p className="manage-login-sub">
              Manage products, menu prices, categories, dispatch riders, orders, and business hours.
            </p>
          </div>

          {loginError && (
            <div className="manage-login-error" role="alert">
              <FiAlertCircle aria-hidden="true" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="manage-login-form">
            <div className="manage-field">
              <label htmlFor="admin-username" className="manage-label">
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                className="manage-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>

            <div className="manage-field">
              <label htmlFor="admin-password" className="manage-label">
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                className="manage-input"
                placeholder="Enter staff password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <span className="manage-hint">
                Default credentials: admin / chilies2026
              </span>
            </div>

            <button
              type="submit"
              className="btn-primary manage-login-submit"
              disabled={isLoggingIn}
            >
              {isLoggingIn ? 'Signing In...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <button type="button" className="btn-outline" onClick={onExitAdmin}>
            Back to Storefront
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="manage-layout">
      {/* Non-scrolling Fixed Sidebar / Top Navigation */}
      <aside className="manage-sidebar">
        <div className="manage-sidebar-top">
          <div className="manage-sidebar-brand">
            <span className="manage-brand-monogram">CP</span>
            <div>
              <h1 className="manage-sidebar-title">Chilies &amp; Pepperoni</h1>
              <span className="manage-sidebar-kicker">SaaS Admin Portal</span>
            </div>
          </div>

          {/* 1-Click Business Ordering & Delivery Switches */}
          <div className="manage-live-toggles-stack">
            <div className="manage-live-toggle-card">
              <div className="manage-live-info">
                <span
                  className={`manage-status-dot ${
                    liveSchedule.isOrderingOpen ? 'is-open' : 'is-paused'
                  }`}
                />
                <div>
                  <span className="manage-live-label">Store Ordering</span>
                  <strong className="manage-live-state">
                    {liveSchedule.isOrderingOpen
                      ? 'Open Now'
                      : isOrderingOpen
                      ? 'Auto-Closed (After Hours)'
                      : 'Closed Manually'}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                className={`manage-power-btn ${
                  isOrderingOpen ? 'is-open' : 'is-closed'
                }`}
                onClick={handleQuickOrderingToggle}
                title="Toggle online ordering for the whole business"
              >
                <FiPower aria-hidden="true" />
                <span>{isOrderingOpen ? 'Close' : 'Open'}</span>
              </button>
            </div>

            <div className="manage-live-toggle-card">
              <div className="manage-live-info">
                <span
                  className={`manage-status-dot ${
                    deliveryEnabled ? 'is-open' : 'is-paused'
                  }`}
                />
                <div>
                  <span className="manage-live-label">Delivery Service</span>
                  <strong className="manage-live-state">
                    {deliveryEnabled ? 'Delivery Open' : 'Delivery Closed'}
                  </strong>
                </div>
              </div>
              <button
                type="button"
                className={`manage-power-btn ${
                  deliveryEnabled ? 'is-open' : 'is-closed'
                }`}
                onClick={handleQuickDeliveryToggle}
                title="Open or close doorstep delivery"
              >
                <FiTruck aria-hidden="true" />
                <span>{deliveryEnabled ? 'Close' : 'Open'}</span>
              </button>
            </div>
          </div>
        </div>

        <nav className="manage-nav" aria-label="Admin navigation">
          <button
            type="button"
            className={`manage-nav-btn ${activeTab === 'orders' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <FiClipboard aria-hidden="true" />
            <span>Website Orders</span>
            <span className="manage-nav-count">{orders.length}</span>
          </button>

          <button
            type="button"
            className={`manage-nav-btn ${activeTab === 'dishes' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('dishes')}
          >
            <FiGrid aria-hidden="true" />
            <span>Products &amp; Menu</span>
            <span className="manage-nav-count">{foodItems.length}</span>
          </button>

          <button
            type="button"
            className={`manage-nav-btn ${activeTab === 'riders' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('riders')}
          >
            <FiTruck aria-hidden="true" />
            <span>Dispatch Riders</span>
            <span className="manage-nav-count">{riders.length}</span>
          </button>

          <button
            type="button"
            className={`manage-nav-btn ${
              activeTab === 'delivery' ? 'is-active' : ''
            }`}
            onClick={() => setActiveTab('delivery')}
          >
            <FiMapPin aria-hidden="true" />
            <span>Delivery Zones</span>
            <span className="manage-nav-count">{zonesList.length}</span>
          </button>

          <button
            type="button"
            className={`manage-nav-btn ${
              activeTab === 'settings' ? 'is-active' : ''
            }`}
            onClick={() => setActiveTab('settings')}
          >
            <FiSliders aria-hidden="true" />
            <span>Business &amp; Hours</span>
          </button>
        </nav>

        <div className="manage-sidebar-footer">
          <button
            type="button"
            className="manage-sidebar-action"
            onClick={onExitAdmin}
          >
            <FiExternalLink aria-hidden="true" />
            <span>Storefront</span>
          </button>
          <button
            type="button"
            className="manage-sidebar-action is-logout"
            onClick={handleSignOut}
          >
            <FiLogOut aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Scrollable Main Content Workspace */}
      <main className="manage-workspace">
        <div className="manage-workspace-inner">
          {/* KPI Metrics Strip */}
          <div className="manage-kpi-grid">
            <div className="manage-kpi-card">
              <span className="manage-kpi-label">Incoming Orders</span>
              <strong className="manage-kpi-value">{orders.length}</strong>
              <span className="manage-kpi-sub">
                {activeKitchenOrders} active in kitchen
              </span>
            </div>
            <div className="manage-kpi-card">
              <span className="manage-kpi-label">Paid Revenue</span>
              <strong className="manage-kpi-value is-red">
                GHS {paidRevenue.toFixed(2)}
              </strong>
              <span className="manage-kpi-sub">Verified via Paystack</span>
            </div>
            <div className="manage-kpi-card">
              <span className="manage-kpi-label">Menu Products</span>
              <strong className="manage-kpi-value">{foodItems.length}</strong>
              <span className="manage-kpi-sub">
                {editableCategories.length} active categories
              </span>
            </div>
            <div className="manage-kpi-card">
              <span className="manage-kpi-label">Dispatch Riders</span>
              <strong className="manage-kpi-value is-tertiary">
                {riders.length}
              </strong>
              <span className="manage-kpi-sub">
                {availableRidersCount} available now
              </span>
            </div>
          </div>

          {/* TAB 1: ORDERS PIPELINE */}
          {activeTab === 'orders' && (
            <section aria-label="Orders pipeline">
              <div className="manage-section-head">
                <div>
                  <h2 className="manage-section-title">
                    Incoming Website Orders
                  </h2>
                  <p className="manage-section-desc">
                    View incoming customer orders, assign dispatch riders, and update order statuses.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={loadOrdersPipeline}
                  disabled={isLoadingOrders}
                >
                  <FiRefreshCw aria-hidden="true" />
                  <span>{isLoadingOrders ? 'Refreshing...' : 'Refresh Orders'}</span>
                </button>
              </div>

              <div className="manage-orders-toolbar">
                <div className="manage-filter-pills">
                  {[
                    'All',
                    'Pending Payment',
                    'Paid',
                    'Preparing in Kitchen',
                    'Ready for Pickup / Rider Dispatched',
                    'Delivered / Completed',
                  ].map((statusOption) => (
                    <button
                      key={statusOption}
                      type="button"
                      className={`manage-filter-pill ${
                        orderStatusFilter === statusOption ? 'is-active' : ''
                      }`}
                      onClick={() => setOrderStatusFilter(statusOption)}
                    >
                      {statusOption}
                    </button>
                  ))}
                </div>

                <div className="manage-search-wrap">
                  <FiSearch className="manage-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="manage-search-input"
                    placeholder="Search reference, customer, town..."
                    value={orderSearchQuery}
                    onChange={(e) => setOrderSearchQuery(e.target.value)}
                  />
                </div>
              </div>

              {orders.length === 0 ? (
                <div className="manage-empty-card">
                  <p>No website orders match the current filter.</p>
                </div>
              ) : (
                <div className="manage-orders-grid">
                  {orders.map((ord) => (
                    <article key={ord.id} className="manage-order-card">
                      <div className="manage-order-top">
                        <div>
                          <span className="manage-order-ref">
                            {ord.order_reference}
                          </span>
                          <span className="manage-order-time">
                            {new Date(ord.created_at).toLocaleString([], {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </span>
                        </div>
                        <span
                          className={`manage-pay-tag ${
                            ord.payment_status === 'paid'
                              ? 'is-paid'
                              : 'is-pending'
                          }`}
                        >
                          {ord.payment_status}
                        </span>
                      </div>

                      <div className="manage-customer-block">
                        <span className="manage-customer-name">
                          {ord.customer_full_name}
                        </span>
                        <div className="manage-customer-meta">
                          <a
                            href={`tel:${ord.customer_phone}`}
                            className="manage-customer-phone"
                          >
                            {ord.customer_phone}
                          </a>
                          <span>{ord.customer_email}</span>
                        </div>
                        <div className="manage-fulfillment-row">
                          <span className="manage-fulfillment-pill">
                            {ord.fulfillment_type}
                          </span>
                          {ord.delivery_town && <span>{ord.delivery_town}</span>}
                        </div>
                        {ord.delivery_address && (
                          <span className="manage-customer-meta">
                            {ord.delivery_address}
                          </span>
                        )}
                      </div>

                      <div className="manage-kitchen-slip">
                        <span className="manage-slip-heading">
                          Ordered Items
                        </span>
                        {ord.items &&
                          ord.items.map((item, idx) => (
                            <div key={idx} className="manage-slip-item">
                              <div className="manage-slip-line">
                                <span>
                                  {item.quantity} &times; {item.item_name}
                                </span>
                                <span>
                                  GHS {parseFloat(item.line_total_ghs).toFixed(2)}
                                </span>
                              </div>
                              {item.item_note && (
                                <div className="manage-slip-note">
                                  Note: {item.item_note}
                                </div>
                              )}
                            </div>
                          ))}
                      </div>

                      <div className="manage-order-totals">
                        <span>
                          Subtotal: GHS {parseFloat(ord.subtotal_ghs).toFixed(2)}
                        </span>
                        <span>
                          Delivery: GHS{' '}
                          {parseFloat(ord.delivery_fee_ghs).toFixed(2)}
                        </span>
                        <strong>
                          Total: GHS {parseFloat(ord.total_ghs).toFixed(2)}
                        </strong>
                      </div>

                      <div className="manage-order-controls">
                        <div className="manage-order-field">
                          <label className="manage-mini-label">
                            Order Status
                          </label>
                          <select
                            className="manage-status-select"
                            value={ord.order_status}
                            onChange={(e) =>
                              handleOrderStatusChange(
                                ord.order_reference,
                                e.target.value
                              )
                            }
                            aria-label={`Order status for ${ord.order_reference}`}
                          >
                            <option value="Pending Payment">
                              Pending Payment
                            </option>
                            <option value="Paid">Paid</option>
                            <option value="Preparing in Kitchen">
                              Preparing in Kitchen
                            </option>
                            <option value="Ready for Pickup / Rider Dispatched">
                              Ready for Pickup / Rider Dispatched
                            </option>
                            <option value="Delivered / Completed">
                              Delivered / Completed
                            </option>
                            <option value="Cancelled / Refunded">
                              Cancelled / Refunded
                            </option>
                          </select>
                        </div>

                        <div className="manage-order-field">
                          <label className="manage-mini-label">
                            Assign Dispatch Rider
                          </label>
                          <div className="manage-order-bottom-row">
                            <select
                              className="manage-status-select"
                              value={ord.assigned_rider || ''}
                              onChange={(e) =>
                                handleOrderRiderAssign(
                                  ord.order_reference,
                                  e.target.value
                                )
                              }
                              aria-label={`Assign rider for ${ord.order_reference}`}
                            >
                              <option value="">-- Unassigned --</option>
                              {riders.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.name} ({r.status})
                                </option>
                              ))}
                            </select>

                            <a
                              href={`/api/orders/${ord.order_reference}/receipt/`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="manage-receipt-btn"
                            >
                              <FiPrinter aria-hidden="true" />
                              <span>Receipt</span>
                            </a>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 2: PRODUCTS, PRICES, CATEGORIES & AVAILABILITY */}
          {activeTab === 'dishes' && (
            <section aria-label="Products, prices, and categories management">
              <div className="manage-section-head">
                <div>
                  <h2 className="manage-section-title">
                    Products, Menu Prices &amp; Categories
                  </h2>
                  <p className="manage-section-desc">
                    Add, edit, and remove products, manage dish prices inline, organize categories, and toggle availability.
                  </p>
                </div>
                <div className="manage-head-actions">
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => openCreateDishModal(productCategoryFilter)}
                  >
                    <FiPlus aria-hidden="true" />
                    <span>Add New Product</span>
                  </button>
                </div>
              </div>

              {/* Category Manager Panel */}
              <div className="manage-panel-card">
                <div className="manage-panel-header">
                  <div>
                    <h3 className="manage-card-heading">
                      <FiTag aria-hidden="true" />
                      <span>Manage Product Categories</span>
                    </h3>
                    <p className="manage-section-desc">
                      Click any category to filter products, or add new categories (e.g. Stir-Fry Noodles, Jollof Bowls, Combo Packs).
                    </p>
                  </div>
                  <form
                    onSubmit={handleAddCategory}
                    className="manage-inline-form"
                  >
                    <input
                      type="text"
                      className="manage-input manage-cat-input"
                      placeholder="New category name..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                    />
                    <button type="submit" className="btn-outline">
                      <FiPlus aria-hidden="true" />
                      <span>Add Category</span>
                    </button>
                  </form>
                </div>

                <div className="manage-filter-pills">
                  {categories.map((cat) => (
                    <div
                      key={cat}
                      className={`manage-cat-chip ${
                        productCategoryFilter === cat ? 'is-active' : ''
                      }`}
                    >
                      <button
                        type="button"
                        className="manage-cat-chip-btn"
                        onClick={() => setProductCategoryFilter(cat)}
                      >
                        <span>{cat}</span>
                        <span className="manage-cat-chip-count">
                          {cat === 'All Dishes'
                            ? foodItems.length
                            : foodItems.filter((i) => i.category === cat).length}
                        </span>
                      </button>
                      {cat !== 'All Dishes' && (
                        <button
                          type="button"
                          className="manage-cat-chip-del"
                          onClick={() => handleRemoveCategory(cat)}
                          title={`Delete ${cat} category`}
                          aria-label={`Delete ${cat} category`}
                        >
                          <FiX aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="manage-orders-toolbar">
                <div className="manage-search-wrap">
                  <FiSearch className="manage-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="manage-search-input"
                    placeholder="Search products, dishes, prices, or descriptions..."
                    value={productSearchQuery}
                    onChange={(e) => setProductSearchQuery(e.target.value)}
                  />
                </div>
                <span className="manage-count-caption">
                  Showing {filteredProducts.length} of {foodItems.length} products
                </span>
              </div>

              <div className="manage-table-wrap">
                <table className="manage-table">
                  <thead>
                    <tr>
                      <th>Photo</th>
                      <th>Product / Dish</th>
                      <th>Category</th>
                      <th>Price (GHS)</th>
                      <th>Availability</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((dish) => {
                      const editedPrice = inlinePrices[dish.id];
                      const isPriceDirty =
                        editedPrice !== undefined &&
                        editedPrice !== String(dish.price_ghs);

                      return (
                        <tr key={dish.id}>
                          <td>
                            <img
                              src={dish.image_url || FALLBACK_DISH_THUMB}
                              alt={dish.name}
                              className="manage-dish-thumb"
                            />
                          </td>
                          <td>
                            <div className="manage-dish-title">{dish.name}</div>
                            <div className="manage-dish-sub">
                              {dish.portion_size}
                              {dish.badge ? ` • ${dish.badge}` : ''}
                            </div>
                            <div className="manage-dish-desc">
                              {dish.description}
                            </div>
                          </td>
                          <td>
                            <select
                              className="manage-inline-select"
                              value={dish.category}
                              onChange={(e) =>
                                handleInlineCategoryChange(dish, e.target.value)
                              }
                              aria-label={`Category for ${dish.name}`}
                            >
                              {editableCategories.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <div className="manage-inline-price-box">
                              <span className="manage-price-prefix">GHS</span>
                              <input
                                type="number"
                                step="0.50"
                                min="0"
                                className="manage-inline-price-input"
                                value={
                                  editedPrice !== undefined
                                    ? editedPrice
                                    : dish.price_ghs
                                }
                                onChange={(e) =>
                                  setInlinePrices((prev) => ({
                                    ...prev,
                                    [dish.id]: e.target.value,
                                  }))
                                }
                                aria-label={`Price for ${dish.name}`}
                              />
                              {isPriceDirty && (
                                <button
                                  type="button"
                                  className="manage-inline-save-btn"
                                  onClick={() => handleInlinePriceSave(dish)}
                                  title="Save new price"
                                >
                                  <FiCheck aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={`manage-avail-toggle ${
                                dish.is_available
                                  ? 'is-available'
                                  : 'is-sold-out'
                              }`}
                              onClick={() => handleToggleDishAvailability(dish)}
                            >
                              {dish.is_available ? 'Available' : 'Sold Out'}
                            </button>
                          </td>
                          <td>
                            <div className="manage-row-actions">
                              <button
                                type="button"
                                className="manage-icon-btn"
                                onClick={() => openEditDishModal(dish)}
                              >
                                <FiEdit2 aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                className="manage-icon-btn is-danger"
                                onClick={() => handleDeleteDish(dish)}
                              >
                                <FiTrash2 aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* TAB 3: DISPATCH RIDERS MANAGEMENT */}
          {activeTab === 'riders' && (
            <section aria-label="Dispatch riders management">
              <div className="manage-section-head">
                <div>
                  <h2 className="manage-section-title">
                    Dispatch Riders Directory
                  </h2>
                  <p className="manage-section-desc">
                    Add delivery riders, manage their vehicle details and assigned Accra neighborhoods, and update duty status.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={openCreateRiderModal}
                >
                  <FiPlus aria-hidden="true" />
                  <span>Add New Rider</span>
                </button>
              </div>

              <div className="manage-orders-toolbar">
                <div className="manage-search-wrap">
                  <FiSearch className="manage-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="manage-search-input"
                    placeholder="Search rider name, phone, plate, or zone..."
                    value={riderSearchQuery}
                    onChange={(e) => setRiderSearchQuery(e.target.value)}
                  />
                </div>
                <span className="manage-count-caption">
                  {filteredRiders.length} riders registered
                </span>
              </div>

              {filteredRiders.length === 0 ? (
                <div className="manage-empty-card">
                  <p>No dispatch riders found. Click "Add New Rider" to register one.</p>
                </div>
              ) : (
                <div className="manage-riders-grid">
                  {filteredRiders.map((rider) => (
                    <article key={rider.id} className="manage-rider-card">
                      <div className="manage-rider-top">
                        <div className="manage-rider-avatar">
                          {rider.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="manage-rider-info">
                          <h3 className="manage-rider-name">{rider.name}</h3>
                          <a
                            href={`tel:${rider.phone}`}
                            className="manage-rider-phone"
                          >
                            <FiPhone aria-hidden="true" />
                            <span>{rider.phone}</span>
                          </a>
                        </div>
                        <span
                          className={`manage-rider-badge ${
                            rider.status === 'Available'
                              ? 'is-available'
                              : rider.status === 'On Delivery'
                              ? 'is-busy'
                              : 'is-off'
                          }`}
                        >
                          {rider.status}
                        </span>
                      </div>

                      <div className="manage-rider-details">
                        <div className="manage-rider-detail-row">
                          <span>Vehicle</span>
                          <strong>
                            {rider.vehicle_type}
                            {rider.vehicle_number
                              ? ` • ${rider.vehicle_number}`
                              : ''}
                          </strong>
                        </div>
                        <div className="manage-rider-detail-row">
                          <span>Primary Zone</span>
                          <strong>{rider.assigned_zone || 'All Accra Zones'}</strong>
                        </div>
                      </div>

                      <div className="manage-rider-actions">
                        <select
                          className="manage-status-select"
                          value={rider.status}
                          onChange={(e) =>
                            handleRiderStatusQuickChange(rider, e.target.value)
                          }
                          aria-label={`Duty status for ${rider.name}`}
                        >
                          <option value="Available">Available</option>
                          <option value="On Delivery">On Delivery</option>
                          <option value="Off Duty">Off Duty</option>
                        </select>

                        <button
                          type="button"
                          className="manage-icon-btn"
                          onClick={() => openEditRiderModal(rider)}
                        >
                          <FiEdit2 aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          className="manage-icon-btn is-danger"
                          onClick={() => handleDeleteRider(rider)}
                        >
                          <FiTrash2 aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 4: DELIVERY ZONES & PRICING */}
          {activeTab === 'delivery' && (
            <section aria-label="Delivery places and pricing">
              <div className="manage-section-head">
                <div>
                  <h2 className="manage-section-title">
                    Delivery Neighborhoods &amp; Custom Fees
                  </h2>
                  <p className="manage-section-desc">
                    Configure Greater Accra delivery zones and set custom dispatch fees in GHS.
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSaveDeliveryMatrix}
                >
                  Save Delivery Changes
                </button>
              </div>

              <div className="manage-panel-card">
                <h3 className="manage-card-heading">
                  Add New Delivery Neighborhood
                </h3>
                <div className="manage-zone-creator-row">
                  <input
                    type="text"
                    className="manage-input manage-zone-creator-input"
                    placeholder="Neighborhood name (e.g. Airport West, Sakumono)"
                    value={newZoneName}
                    onChange={(e) => setNewZoneName(e.target.value)}
                  />
                  <div className="manage-zone-fee-field">
                    <span className="manage-zone-fee-prefix">GHS</span>
                    <input
                      type="number"
                      step="0.50"
                      className="manage-zone-fee-input"
                      value={newZoneFee}
                      onChange={(e) => setNewZoneFee(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={handleAddDeliveryZone}
                  >
                    <FiPlus aria-hidden="true" />
                    <span>Add Place</span>
                  </button>
                </div>
              </div>

              <div className="manage-orders-toolbar">
                <div className="manage-search-wrap">
                  <FiSearch className="manage-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="manage-search-input"
                    placeholder="Filter delivery neighborhoods..."
                    value={zoneSearch}
                    onChange={(e) => setZoneSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="manage-zones-grid">
                {zonesList
                  .filter((zone) =>
                    zone.toLowerCase().includes(zoneSearch.toLowerCase())
                  )
                  .map((zone) => (
                    <div key={zone} className="manage-zone-card">
                      <span className="manage-zone-name">
                        <FiMapPin aria-hidden="true" />
                        <span>{zone}</span>
                      </span>

                      <div className="manage-zone-fee-field">
                        <span className="manage-zone-fee-prefix">GHS</span>
                        <input
                          type="number"
                          step="0.50"
                          className="manage-zone-fee-input"
                          value={zonesFees[zone] ?? '25.00'}
                          onChange={(e) =>
                            handleZoneFeeEdit(zone, e.target.value)
                          }
                          aria-label={`Delivery fee for ${zone}`}
                        />
                      </div>

                      <button
                        type="button"
                        className="manage-zone-remove"
                        onClick={() => handleRemoveDeliveryZone(zone)}
                        aria-label={`Remove ${zone}`}
                      >
                        <FiX aria-hidden="true" />
                      </button>
                    </div>
                  ))}
              </div>

              <div className="manage-panel-card">
                <div className="manage-switch-row">
                  <div>
                    <h3 className="manage-card-heading">
                      Default Fallback Delivery Fee
                    </h3>
                    <p className="manage-section-desc">
                      Applied when a neighborhood does not have a custom override fee.
                    </p>
                  </div>
                  <div className="manage-zone-fee-field">
                    <span className="manage-zone-fee-prefix">GHS</span>
                    <input
                      type="number"
                      step="0.50"
                      className="manage-zone-fee-input"
                      value={fallbackFee}
                      onChange={(e) => setFallbackFee(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* TAB 5: BUSINESS HOURS, LOCATION, CONTACT & ORDERING STATUS */}
          {activeTab === 'settings' && (
            <section aria-label="Business hours, location and contact settings">
              <form
                onSubmit={handleSaveStoreSettings}
                className="manage-settings-stack"
              >
                <div className="manage-section-head">
                  <div>
                    <h2 className="manage-section-title">
                      Business Hours, Location &amp; Store Status
                    </h2>
                    <p className="manage-section-desc">
                      Open or close online ordering for the whole business, and update operating hours, address, and contact details.
                    </p>
                  </div>
                  <button type="submit" className="btn-primary">
                    Save Business Settings
                  </button>
                </div>

                <div className="manage-panel-card">
                  <div className="manage-switch-row">
                    <div>
                      <h3 className="manage-card-heading">
                        Whole-Business Ordering &amp; Delivery Controls
                      </h3>
                      <p className="manage-section-desc">
                        Manually open or close online ordering for the whole store, or close doorstep delivery specifically.
                      </p>
                    </div>
                    <div className="manage-checkbox-group">
                      <label className="manage-checkbox-label">
                        <input
                          type="checkbox"
                          checked={isOrderingOpen}
                          onChange={handleQuickOrderingToggle}
                        />
                        <span>
                          {isOrderingOpen
                            ? 'Store Ordering OPEN'
                            : 'Store Ordering CLOSED'}
                        </span>
                      </label>
                      <label className="manage-checkbox-label">
                        <input
                          type="checkbox"
                          checked={deliveryEnabled}
                          onChange={handleQuickDeliveryToggle}
                        />
                        <span>
                          {deliveryEnabled
                            ? 'Doorstep Delivery OPEN'
                            : 'Doorstep Delivery CLOSED'}
                        </span>
                      </label>
                      <label className="manage-checkbox-label">
                        <input
                          type="checkbox"
                          checked={pickupEnabled}
                          onChange={async (e) => {
                            const nextPickup = e.target.checked;
                            setPickupEnabled(nextPickup);
                            try {
                              await updateStoreSettings({
                                pickup_enabled: nextPickup,
                              });
                              onRefreshData();
                            } catch {
                              setPickupEnabled(!nextPickup);
                            }
                          }}
                        />
                        <span>
                          {pickupEnabled
                            ? 'Store Pickup OPEN'
                            : 'Store Pickup CLOSED'}
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="manage-field">
                    <label htmlFor="closed-banner-msg" className="manage-label">
                      Closed / Paused Banner Notice
                    </label>
                    <input
                      id="closed-banner-msg"
                      type="text"
                      className="manage-input"
                      value={closedReason}
                      onChange={(e) => setClosedReason(e.target.value)}
                      placeholder="Kitchen is prepping fresh batches. Orders resume at 8:00 AM."
                    />
                  </div>
                </div>

                <div className="manage-panel-card">
                  <div className="manage-switch-row">
                    <div>
                      <h3 className="manage-card-heading">
                        Automatic Delivery Hours, Open Days &amp; Dates
                      </h3>
                      <p className="manage-section-desc">
                        Orders close automatically on the website whenever a visitor is outside these delivery hours or open dates.
                      </p>
                    </div>
                    <label className="manage-checkbox-label">
                      <input
                        type="checkbox"
                        checked={autoCloseOutsideHours}
                        onChange={(e) => handleAutoCloseToggle(e.target.checked)}
                      />
                      <span>Auto-Close Outside Delivery Hours</span>
                    </label>
                  </div>

                  <div className="manage-form-grid-2">
                    <div className="manage-field">
                      <label htmlFor="open-time-input" className="manage-label">
                        Delivery Open Time ({formatTime12h(openTime)})
                      </label>
                      <input
                        id="open-time-input"
                        type="time"
                        className="manage-input"
                        value={openTime}
                        onChange={(e) => handleOpenTimeChange(e.target.value)}
                      />
                    </div>

                    <div className="manage-field">
                      <label htmlFor="close-time-input" className="manage-label">
                        Delivery Close Time ({formatTime12h(closeTime)})
                      </label>
                      <input
                        id="close-time-input"
                        type="time"
                        className="manage-input"
                        value={closeTime}
                        onChange={(e) => handleCloseTimeChange(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="manage-field">
                    <span className="manage-label">
                      Open Operating Days (Click to toggle open/closed days)
                    </span>
                    <div className="manage-filter-pills">
                      {ALL_WEEKDAYS.map((day) => {
                        const isDayOpen = openDays.includes(day);
                        return (
                          <button
                            key={day}
                            type="button"
                            className={`manage-filter-pill ${
                              isDayOpen ? 'is-active' : ''
                            }`}
                            onClick={() => handleToggleWeekday(day)}
                          >
                            {day} ({isDayOpen ? 'Open' : 'Closed'})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="manage-field">
                    <label htmlFor="closed-date-picker" className="manage-label">
                      Specific Closed Dates / Holidays (Optional)
                    </label>
                    <div className="manage-inline-form">
                      <input
                        id="closed-date-picker"
                        type="date"
                        className="manage-input manage-cat-input"
                        value={newClosedDate}
                        onChange={(e) => setNewClosedDate(e.target.value)}
                      />
                      <button
                        type="button"
                        className="btn-outline"
                        onClick={handleAddClosedDate}
                      >
                        <FiPlus aria-hidden="true" />
                        <span>Add Closed Date</span>
                      </button>
                    </div>

                    {closedDates.length > 0 && (
                      <div className="manage-filter-pills">
                        {closedDates.map((dt) => (
                          <div key={dt} className="manage-cat-chip">
                            <span className="manage-cat-chip-btn">{dt}</span>
                            <button
                              type="button"
                              className="manage-cat-chip-del"
                              onClick={() => handleRemoveClosedDate(dt)}
                              aria-label={`Remove closed date ${dt}`}
                            >
                              <FiX aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="manage-panel-card">
                  <h3 className="manage-card-heading">
                    Business Hours, Location &amp; Contact Details
                  </h3>
                  <div className="manage-form-grid-2">
                    <div className="manage-field">
                      <label htmlFor="vendor-name" className="manage-label">
                        Business Name
                      </label>
                      <input
                        id="vendor-name"
                        type="text"
                        className="manage-input"
                        value={vendorName}
                        onChange={(e) => setVendorName(e.target.value)}
                      />
                    </div>
                    <div className="manage-field">
                      <label htmlFor="vendor-tagline" className="manage-label">
                        Hero Tagline
                      </label>
                      <input
                        id="vendor-tagline"
                        type="text"
                        className="manage-input"
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="manage-form-grid-2">
                    <div className="manage-field">
                      <label htmlFor="vendor-hours" className="manage-label">
                        Active Operating Hours Display (Synced from Schedule)
                      </label>
                      <input
                        id="vendor-hours"
                        type="text"
                        readOnly
                        className="manage-input"
                        value={computedOpeningHours}
                      />
                    </div>
                    <div className="manage-field">
                      <label htmlFor="vendor-address" className="manage-label">
                        Physical Kitchen &amp; Pickup Address
                      </label>
                      <input
                        id="vendor-address"
                        type="text"
                        className="manage-input"
                        value={locationAddress}
                        onChange={(e) => setLocationAddress(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="manage-form-grid-2">
                    <div className="manage-field">
                      <label htmlFor="vendor-phone" className="manage-label">
                        Phone Number
                      </label>
                      <input
                        id="vendor-phone"
                        type="text"
                        className="manage-input"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                      />
                    </div>
                    <div className="manage-field">
                      <label htmlFor="vendor-whatsapp" className="manage-label">
                        WhatsApp Number
                      </label>
                      <input
                        id="vendor-whatsapp"
                        type="text"
                        className="manage-input"
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <button type="submit" className="btn-primary">
                    Save Business Settings
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      </main>

      {/* PRODUCT MODAL */}
      {isDishModalOpen && (
        <div
          className="manage-modal-backdrop"
          onClick={() => setIsDishModalOpen(false)}
        >
          <div
            className="manage-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="manage-modal-header">
              <h3 className="manage-card-heading">
                {editingDish ? 'Edit Product' : 'Add New Product'}
              </h3>
              <button
                type="button"
                className="manage-modal-close"
                onClick={() => setIsDishModalOpen(false)}
                aria-label="Close product modal"
              >
                <FiX aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveDishSubmit} className="manage-modal-form">
              <div className="manage-form-grid-2">
                <div className="manage-field">
                  <label htmlFor="dish-name" className="manage-label">
                    Product / Dish Name *
                  </label>
                  <input
                    id="dish-name"
                    type="text"
                    required
                    className="manage-input"
                    placeholder="e.g. Pepperoni Supreme Noodles, Smoky Party Jollof..."
                    value={dishName}
                    onChange={(e) => setDishName(e.target.value)}
                  />
                </div>
                <div className="manage-field">
                  <label htmlFor="dish-category" className="manage-label">
                    Category *
                  </label>
                  <input
                    id="dish-category"
                    list="admin-category-options"
                    required
                    className="manage-input"
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value)}
                    placeholder="Select or type a category..."
                  />
                  <datalist id="admin-category-options">
                    {editableCategories.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="manage-form-grid-3">
                <div className="manage-field">
                  <label htmlFor="dish-price" className="manage-label">
                    Price (GHS) *
                  </label>
                  <input
                    id="dish-price"
                    type="number"
                    step="0.50"
                    min="0"
                    required
                    className="manage-input"
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                  />
                </div>
                <div className="manage-field">
                  <label htmlFor="dish-portion" className="manage-label">
                    Portion / Size
                  </label>
                  <input
                    id="dish-portion"
                    type="text"
                    className="manage-input"
                    placeholder="e.g. Whole 8-inch, Slice, Regular Box"
                    value={dishPortion}
                    onChange={(e) => setDishPortion(e.target.value)}
                  />
                </div>
                <div className="manage-field">
                  <label htmlFor="dish-badge" className="manage-label">
                    Badge (Optional)
                  </label>
                  <input
                    id="dish-badge"
                    type="text"
                    className="manage-input"
                    placeholder="Best Seller, Fresh Baked, Extra Hot..."
                    value={dishBadge}
                    onChange={(e) => setDishBadge(e.target.value)}
                  />
                </div>
              </div>

              <div className="manage-field">
                <label htmlFor="dish-desc" className="manage-label">
                  Description &amp; Ingredients
                </label>
                <textarea
                  id="dish-desc"
                  rows={3}
                  className="manage-textarea"
                  value={dishDescription}
                  onChange={(e) => setDishDescription(e.target.value)}
                />
              </div>

              <div className="manage-field">
                <label className="manage-label">
                  Product Photograph (Upload File or Paste Image URL)
                </label>
                <div className="manage-upload-row">
                  <label className="manage-upload-btn">
                    <FiUpload aria-hidden="true" />
                    <span>
                      {isUploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePhotoFileChange}
                      disabled={isUploadingPhoto}
                    />
                  </label>
                  <input
                    type="url"
                    className="manage-input manage-zone-creator-input"
                    placeholder="Or paste image URL..."
                    value={dishImageUrl}
                    onChange={(e) => setDishImageUrl(e.target.value)}
                  />
                </div>
                {dishImageUrl && (
                  <img
                    src={dishImageUrl}
                    alt="Product preview"
                    className="manage-image-preview"
                  />
                )}
              </div>

              <label className="manage-checkbox-label">
                <input
                  type="checkbox"
                  checked={dishIsAvailable}
                  onChange={(e) => setDishIsAvailable(e.target.checked)}
                />
                <span>Available for customers to order immediately</span>
              </label>

              <div className="manage-modal-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setIsDishModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingDish ? 'Save Product Changes' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT RIDER MODAL */}
      {isRiderModalOpen && (
        <div
          className="manage-modal-backdrop"
          onClick={() => setIsRiderModalOpen(false)}
        >
          <div
            className="manage-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="manage-modal-header">
              <h3 className="manage-card-heading">
                {editingRider ? 'Edit Dispatch Rider' : 'Add Dispatch Rider'}
              </h3>
              <button
                type="button"
                className="manage-modal-close"
                onClick={() => setIsRiderModalOpen(false)}
                aria-label="Close rider modal"
              >
                <FiX aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveRiderSubmit} className="manage-modal-form">
              <div className="manage-form-grid-2">
                <div className="manage-field">
                  <label htmlFor="rider-name" className="manage-label">
                    Rider Full Name *
                  </label>
                  <input
                    id="rider-name"
                    type="text"
                    required
                    className="manage-input"
                    placeholder="e.g. Kofi Boateng"
                    value={riderName}
                    onChange={(e) => setRiderName(e.target.value)}
                  />
                </div>
                <div className="manage-field">
                  <label htmlFor="rider-phone" className="manage-label">
                    Phone / WhatsApp Number *
                  </label>
                  <input
                    id="rider-phone"
                    type="tel"
                    required
                    className="manage-input"
                    placeholder="+233 24 000 0000"
                    value={riderPhone}
                    onChange={(e) => setRiderPhone(e.target.value)}
                  />
                </div>
              </div>

              <div className="manage-form-grid-2">
                <div className="manage-field">
                  <label htmlFor="rider-vehicle" className="manage-label">
                    Vehicle Type
                  </label>
                  <select
                    id="rider-vehicle"
                    className="manage-select"
                    value={riderVehicleType}
                    onChange={(e) => setRiderVehicleType(e.target.value)}
                  >
                    <option value="Motorbike">Motorbike</option>
                    <option value="Bicycle">Bicycle</option>
                    <option value="Car / Van">Car / Van</option>
                  </select>
                </div>
                <div className="manage-field">
                  <label htmlFor="rider-plate" className="manage-label">
                    License Plate / Registration
                  </label>
                  <input
                    id="rider-plate"
                    type="text"
                    className="manage-input"
                    placeholder="e.g. M-25-GR-1198"
                    value={riderVehicleNumber}
                    onChange={(e) => setRiderVehicleNumber(e.target.value)}
                  />
                </div>
              </div>

              <div className="manage-form-grid-2">
                <div className="manage-field">
                  <label htmlFor="rider-zone" className="manage-label">
                    Assigned Delivery Zone
                  </label>
                  <input
                    id="rider-zone"
                    type="text"
                    className="manage-input"
                    placeholder="e.g. East Legon / Airport Residential"
                    value={riderZone}
                    onChange={(e) => setRiderZone(e.target.value)}
                  />
                </div>
                <div className="manage-field">
                  <label htmlFor="rider-status" className="manage-label">
                    Initial Status
                  </label>
                  <select
                    id="rider-status"
                    className="manage-select"
                    value={riderStatus}
                    onChange={(e) => setRiderStatus(e.target.value)}
                  >
                    <option value="Available">Available</option>
                    <option value="On Delivery">On Delivery</option>
                    <option value="Off Duty">Off Duty</option>
                  </select>
                </div>
              </div>

              <div className="manage-modal-actions">
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setIsRiderModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingRider ? 'Save Rider Changes' : 'Register Rider'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
