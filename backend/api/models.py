import uuid
from django.db import models
from django.utils import timezone


class RestaurantSettings(models.Model):
    vendor_name = models.CharField(max_length=150, default="Chilies & Pepperoni")
    tagline = models.CharField(max_length=255, default="Fiery Noodles, Loaded Fried Rice & Smoky Party Jollof")
    is_ordering_open = models.BooleanField(default=True)
    closed_reason = models.CharField(
        max_length=255,
        default="Kitchen is preparing fresh batches. Orders open at 11:30 AM."
    )
    opening_hours = models.CharField(max_length=150, default="Mon – Sun: 11:00 AM – 10:30 PM")
    location_address = models.CharField(max_length=255, default="Plot 22, Ring Road Central, Accra, Ghana")
    phone_number = models.CharField(max_length=50, default="+233 50 123 4567")
    whatsapp_number = models.CharField(max_length=50, default="+233501234567")
    delivery_enabled = models.BooleanField(default=True)
    pickup_enabled = models.BooleanField(default=True)
    delivery_fee_ghs = models.DecimalField(max_digits=10, decimal_places=2, default=25.00)
    delivery_towns = models.JSONField(default=list, blank=True)
    delivery_town_fees = models.JSONField(default=dict, blank=True)
    paystack_public_key = models.CharField(max_length=150, default="pk_test_sample_chilies_pepperoni", blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Restaurant Settings"
        verbose_name_plural = "Restaurant Settings"

    def __str__(self):
        return f"{self.vendor_name} Settings ({'Open' if self.is_ordering_open else 'Closed'})"


class FoodItem(models.Model):
    CATEGORY_CHOICES = [
        ('Stir-Fry Noodles', 'Stir-Fry Noodles'),
        ('Jollof Bowls', 'Jollof Bowls'),
        ('Fried Rice Specialties', 'Fried Rice Specialties'),
        ('Plain Rice & Savory Sauces', 'Plain Rice & Savory Sauces'),
        ('Proteins & Extras', 'Proteins & Extras'),
        ('Drinks & Refreshments', 'Drinks & Refreshments'),
    ]

    name = models.CharField(max_length=150)
    category = models.CharField(max_length=100, choices=CATEGORY_CHOICES, default='Stir-Fry Noodles')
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


class PromoBanner(models.Model):
    title = models.CharField(max_length=150)
    subtitle = models.TextField(blank=True)
    badge_text = models.CharField(max_length=60, default="HOT DEAL")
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
