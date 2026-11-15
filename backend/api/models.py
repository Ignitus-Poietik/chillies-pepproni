import uuid
from datetime import datetime
from django.db import models
from django.utils import timezone


DEFAULT_CATEGORIES = [
    "Stir-Fry Noodles",
    "Jollof Bowls",
    "Fried Rice Specialties",
    "Plain Rice & Savory Sauces",
    "Proteins & Extras",
    "Drinks & Refreshments",
]

DEFAULT_OPEN_DAYS = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
]


def default_open_days():
    return list(DEFAULT_OPEN_DAYS)


class RestaurantSettings(models.Model):
    vendor_name = models.CharField(max_length=150, default="Chilies & Pepperoni")
    tagline = models.CharField(
        max_length=255,
        default="Fiery Noodles, Loaded Fried Rice & Smoky Party Jollof"
    )
    is_ordering_open = models.BooleanField(default=True)
    closed_reason = models.CharField(
        max_length=255,
        default="Kitchen is preparing fresh batches. Orders open at 8:00 AM."
    )
    opening_hours = models.CharField(max_length=150, default="Mon - Sun: 8:00 AM - 10:30 PM")
    open_time = models.CharField(max_length=10, default="08:00")
    close_time = models.CharField(max_length=10, default="22:30")
    open_days = models.JSONField(default=default_open_days, blank=True)
    closed_dates = models.JSONField(default=list, blank=True)
    auto_close_outside_hours = models.BooleanField(default=True)
    location_address = models.CharField(max_length=255, default="Plot 22, Ring Road Central, Accra, Ghana")
    phone_number = models.CharField(max_length=50, default="+233 50 123 4567")
    whatsapp_number = models.CharField(max_length=50, default="+233501234567")
    delivery_enabled = models.BooleanField(default=True)
    pickup_enabled = models.BooleanField(default=True)
    delivery_fee_ghs = models.DecimalField(max_digits=10, decimal_places=2, default=25.00)
    delivery_towns = models.JSONField(default=list, blank=True)
    delivery_town_fees = models.JSONField(default=dict, blank=True)
    custom_categories = models.JSONField(default=list, blank=True)
    paystack_public_key = models.CharField(
        max_length=150,
        default="pk_test_f6de2516f0f131877c2e4f6e4c0fce3f9d85d5ff",
        blank=True
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Restaurant Settings"
        verbose_name_plural = "Restaurant Settings"

    def __str__(self):
        return f"{self.vendor_name} Settings ({'Open' if self.is_ordering_open else 'Closed'})"

    def check_schedule_status(self, now_dt=None):
        """
        Evaluates whether the business is currently open for orders based on
        manual toggle, open_days, closed_dates, and open_time / close_time.
        Returns (is_open: bool, reason: str).
        """
        if not self.is_ordering_open:
            return False, self.closed_reason or "Online ordering is currently paused by the kitchen."

        if not self.auto_close_outside_hours:
            return True, ""

        now_local = now_dt or timezone.localtime(timezone.now())
        date_iso = now_local.strftime("%Y-%m-%d")
        weekday_name = now_local.strftime("%A")

        if self.closed_dates and date_iso in self.closed_dates:
            return False, f"We are closed for orders today ({date_iso})."

        active_days = self.open_days if self.open_days else DEFAULT_OPEN_DAYS
        if weekday_name not in active_days:
            return False, f"We are closed on {weekday_name}s. {self.opening_hours}"

        try:
            open_parts = [int(p) for p in str(self.open_time or "08:00").split(":")[:2]]
            close_parts = [int(p) for p in str(self.close_time or "22:30").split(":")[:2]]
            open_mins = open_parts[0] * 60 + open_parts[1]
            close_mins = close_parts[0] * 60 + close_parts[1]
            current_mins = now_local.hour * 60 + now_local.minute

            if open_mins <= close_mins:
                in_window = open_mins <= current_mins <= close_mins
            else:
                # Overnight window (e.g. 18:00 -> 02:00)
                in_window = current_mins >= open_mins or current_mins <= close_mins

            if not in_window:
                return (
                    False,
                    f"Orders are closed outside delivery hours ({self.open_time} – {self.close_time}).",
                )
        except (ValueError, IndexError):
            pass

        return True, ""


class FoodItem(models.Model):
    name = models.CharField(max_length=150)
    category = models.CharField(max_length=100, default='Stir-Fry Noodles')
    description = models.TextField(blank=True)
    price_ghs = models.DecimalField(max_digits=10, decimal_places=2)
    is_available = models.BooleanField(default=True)
    portion_size = models.CharField(max_length=100, default="Regular Pack (Serves 1)")
    badge = models.CharField(max_length=80, blank=True, null=True, help_text="e.g. Best Seller, Extra Hot, Chef's Choice")
    image_url = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['category', 'name']

    def __str__(self):
        return f"{self.name} ({self.category}) - GHS {self.price_ghs}"


class Rider(models.Model):
    VEHICLE_CHOICES = [
        ('Motorbike', 'Motorbike'),
        ('Bicycle', 'Bicycle'),
        ('Car / Van', 'Car / Van'),
    ]
    STATUS_CHOICES = [
        ('Available', 'Available'),
        ('On Delivery', 'On Delivery'),
        ('Off Duty', 'Off Duty'),
    ]

    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=50)
    vehicle_type = models.CharField(max_length=40, choices=VEHICLE_CHOICES, default='Motorbike')
    vehicle_number = models.CharField(max_length=50, blank=True, default="")
    assigned_zone = models.CharField(max_length=100, blank=True, default="All Accra Zones")
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='Available')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return f"{self.name} ({self.vehicle_type} - {self.status})"


class PromoBanner(models.Model):
    title = models.CharField(max_length=150)
    subtitle = models.TextField(blank=True)
    badge_text = models.CharField(max_length=60, default="FEATURED")
    cta_label = models.CharField(max_length=80, default="Order Now")
    action_type = models.CharField(max_length=50, default="filter_category")
    action_target = models.CharField(max_length=100, default="Stir-Fry Noodles")
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['sort_order', 'id']

    def __str__(self):
        return self.title


class Order(models.Model):
    ORDER_STATUS_CHOICES = [
        ('Pending Payment', 'Pending Payment'),
        ('Paid', 'Paid'),
        ('Preparing in Kitchen', 'Preparing in Kitchen'),
        ('Ready for Pickup / Rider Dispatched', 'Ready for Pickup / Rider Dispatched'),
        ('Delivered / Completed', 'Delivered / Completed'),
        ('Cancelled / Refunded', 'Cancelled / Refunded'),
    ]

    order_reference = models.CharField(max_length=50, unique=True, db_index=True)
    name_input_mode = models.CharField(max_length=20, default="full")
    customer_full_name = models.CharField(max_length=150)
    customer_first_name = models.CharField(max_length=80, blank=True)
    customer_middle_name = models.CharField(max_length=80, blank=True)
    customer_last_name = models.CharField(max_length=80, blank=True)
    customer_phone = models.CharField(max_length=50)
    customer_email = models.EmailField()
    fulfillment_type = models.CharField(max_length=30, default="delivery")  # 'delivery' or 'pickup'
    delivery_town = models.CharField(max_length=100, blank=True)
    delivery_address = models.TextField(blank=True)
    assigned_rider = models.ForeignKey(
        Rider,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='orders'
    )
    subtotal_ghs = models.DecimalField(max_digits=10, decimal_places=2)
    delivery_fee_ghs = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    total_ghs = models.DecimalField(max_digits=10, decimal_places=2)
    payment_status = models.CharField(max_length=30, default="pending")  # 'pending', 'paid', 'failed'
    paystack_reference = models.CharField(max_length=120, blank=True, null=True)
    paystack_verified_at = models.DateTimeField(blank=True, null=True)
    order_status = models.CharField(max_length=50, choices=ORDER_STATUS_CHOICES, default='Pending Payment')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.order_reference} - {self.customer_full_name} ({self.order_status})"

    @classmethod
    def generate_reference(cls):
        date_str = timezone.now().strftime('%Y%m%d')
        suffix = uuid.uuid4().hex[:4].upper()
        return f"CP-{date_str}-{suffix}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name='items', on_delete=models.CASCADE)
    food_item = models.ForeignKey(FoodItem, on_delete=models.SET_NULL, null=True, blank=True)
    item_name = models.CharField(max_length=150)
    item_category = models.CharField(max_length=100, blank=True)
    unit_price_ghs = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField(default=1)
    item_note = models.TextField(blank=True, default="")
    line_total_ghs = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        return f"{self.quantity}x {self.item_name} for {self.order.order_reference}"
