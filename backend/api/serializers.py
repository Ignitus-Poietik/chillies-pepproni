import re
from decimal import Decimal, InvalidOperation
from rest_framework import serializers
from .models import (
    RestaurantSettings,
    FoodItem,
    Rider,
    PromoBanner,
    Order,
    OrderItem,
)


def clean_str(val):
    if val is None:
        return ""
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", str(val))
    return cleaned.strip()


class RestaurantSettingsSerializer(serializers.ModelSerializer):
    vendor_name = serializers.CharField(max_length=150, required=False)
    tagline = serializers.CharField(max_length=255, required=False, allow_blank=True)
    is_ordering_open = serializers.BooleanField(required=False)
    closed_reason = serializers.CharField(max_length=255, required=False, allow_blank=True)
    opening_hours = serializers.CharField(max_length=150, required=False, allow_blank=True)
    open_time = serializers.CharField(max_length=10, required=False, allow_blank=True)
    close_time = serializers.CharField(max_length=10, required=False, allow_blank=True)
    open_days = serializers.ListField(
        child=serializers.CharField(max_length=20),
        required=False
    )
    closed_dates = serializers.ListField(
        child=serializers.CharField(max_length=20),
        required=False
    )
    auto_close_outside_hours = serializers.BooleanField(required=False)
    location_address = serializers.CharField(max_length=255, required=False, allow_blank=True)
    phone_number = serializers.CharField(max_length=50, required=False, allow_blank=True)
    whatsapp_number = serializers.CharField(max_length=50, required=False, allow_blank=True)
    delivery_enabled = serializers.BooleanField(required=False)
    pickup_enabled = serializers.BooleanField(required=False)
    delivery_fee_ghs = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, min_value=Decimal("0.00"))
    delivery_towns = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False
    )
    delivery_town_fees = serializers.DictField(
        child=serializers.CharField(max_length=30),
        required=False
    )
    custom_categories = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False
    )
    paystack_public_key = serializers.CharField(max_length=150, required=False, allow_blank=True)

    class Meta:
        model = RestaurantSettings
        fields = [
            'id',
            'vendor_name',
            'tagline',
            'is_ordering_open',
            'closed_reason',
            'opening_hours',
            'open_time',
            'close_time',
            'open_days',
            'closed_dates',
            'auto_close_outside_hours',
            'location_address',
            'phone_number',
            'whatsapp_number',
            'delivery_enabled',
            'pickup_enabled',
            'delivery_fee_ghs',
            'delivery_towns',
            'delivery_town_fees',
            'custom_categories',
            'paystack_public_key',
            'updated_at',
        ]
        read_only_fields = ['id', 'updated_at']

    def validate_vendor_name(self, value):
        cleaned = clean_str(value)
        if not cleaned:
            raise serializers.ValidationError("Vendor name cannot be empty.")
        return cleaned

    def validate_tagline(self, value):
        return clean_str(value)

    def validate_closed_reason(self, value):
        return clean_str(value)

    def validate_opening_hours(self, value):
        return clean_str(value)

    def validate_open_time(self, value):
        cleaned = clean_str(value)
        if not cleaned:
            return "08:00"
        if not re.match(r"^\d{2}:\d{2}$", cleaned):
            raise serializers.ValidationError("Open time must be in HH:MM format.")
        return cleaned

    def validate_close_time(self, value):
        cleaned = clean_str(value)
        if not cleaned:
            return "22:30"
        if not re.match(r"^\d{2}:\d{2}$", cleaned):
            raise serializers.ValidationError("Close time must be in HH:MM format.")
        return cleaned

    def validate_open_days(self, value):
        valid_days = {
            "Monday", "Tuesday", "Wednesday", "Thursday",
            "Friday", "Saturday", "Sunday"
        }
        seen = []
        for item in value:
            day = clean_str(item)
            if day in valid_days and day not in seen:
                seen.append(day)
        return seen

    def validate_closed_dates(self, value):
        seen = []
        for item in value:
            dt = clean_str(item)
            if re.match(r"^\d{4}-\d{2}-\d{2}$", dt) and dt not in seen:
                seen.append(dt)
        return sorted(seen)

    def validate_location_address(self, value):
        return clean_str(value)

    def validate_phone_number(self, value):
        return clean_str(value)

    def validate_whatsapp_number(self, value):
        return clean_str(value)

    def validate_delivery_towns(self, value):
        seen = []
        for item in value:
            t = clean_str(item)
            if t and t not in seen:
                seen.append(t)
        return seen

    def validate_delivery_town_fees(self, value):
        sanitized = {}
        for k, v in (value or {}).items():
            town = clean_str(k)
            if not town:
                continue
            try:
                fee = max(Decimal("0.00"), Decimal(str(v)))
                sanitized[town] = f"{fee:.2f}"
            except (InvalidOperation, ValueError):
                sanitized[town] = "25.00"
        return sanitized

    def validate_custom_categories(self, value):
        seen = []
        for item in value:
            cat = clean_str(item)
            if cat and cat != "All Dishes" and cat not in seen:
                seen.append(cat)
        return seen


class FoodItemSerializer(serializers.ModelSerializer):
    name = serializers.CharField(max_length=150)
    category = serializers.CharField(max_length=100)
    description = serializers.CharField(required=False, allow_blank=True, default="")
    price_ghs = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.00"))
    is_available = serializers.BooleanField(required=False, default=True)
    portion_size = serializers.CharField(max_length=100, required=False, allow_blank=True, default="Regular Pack (Serves 1)")
    badge = serializers.CharField(max_length=80, required=False, allow_blank=True, allow_null=True, default="")
    image_url = serializers.CharField(required=False, allow_blank=True, default="")

    class Meta:
        model = FoodItem
        fields = [
            'id',
            'name',
            'category',
            'description',
            'price_ghs',
            'is_available',
            'portion_size',
            'badge',
            'image_url',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_name(self, value):
        cleaned = clean_str(value)
        if not cleaned:
            raise serializers.ValidationError("Product name is required.")
        return cleaned

    def validate_category(self, value):
        cleaned = clean_str(value)
        return cleaned or "Stir-Fry Noodles"

    def validate_description(self, value):
        return clean_str(value)

    def validate_portion_size(self, value):
        cleaned = clean_str(value)
        return cleaned or "Regular Pack"

    def validate_badge(self, value):
        return clean_str(value)

    def validate_image_url(self, value):
        return clean_str(value)


class RiderSerializer(serializers.ModelSerializer):
    name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=50)
    vehicle_type = serializers.ChoiceField(
        choices=['Motorbike', 'Bicycle', 'Car / Van'],
        required=False,
        default='Motorbike'
    )
    vehicle_number = serializers.CharField(max_length=50, required=False, allow_blank=True, default="")
    assigned_zone = serializers.CharField(max_length=100, required=False, allow_blank=True, default="All Accra Zones")
    status = serializers.ChoiceField(
        choices=['Available', 'On Delivery', 'Off Duty'],
        required=False,
        default='Available'
    )
    is_active = serializers.BooleanField(required=False, default=True)

    class Meta:
        model = Rider
        fields = [
            'id',
            'name',
            'phone',
            'vehicle_type',
            'vehicle_number',
            'assigned_zone',
            'status',
            'is_active',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate_name(self, value):
        cleaned = clean_str(value)
        if not cleaned:
            raise serializers.ValidationError("Rider name is required.")
        return cleaned

    def validate_phone(self, value):
        cleaned = clean_str(value)
        if not cleaned:
            raise serializers.ValidationError("Rider phone number is required.")
        return cleaned

    def validate_vehicle_number(self, value):
        return clean_str(value).upper()

    def validate_assigned_zone(self, value):
        cleaned = clean_str(value)
        return cleaned or "All Accra Zones"


class PromoBannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromoBanner
        fields = [
            'id',
            'title',
            'subtitle',
            'badge_text',
            'cta_label',
            'action_type',
            'action_target',
            'is_active',
            'sort_order',
        ]


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            'id',
            'food_item',
            'item_name',
            'item_category',
            'unit_price_ghs',
            'quantity',
            'item_note',
            'line_total_ghs',
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    assigned_rider_details = RiderSerializer(source='assigned_rider', read_only=True)

    class Meta:
        model = Order
        fields = [
            'id',
            'order_reference',
            'name_input_mode',
            'customer_full_name',
            'customer_first_name',
            'customer_middle_name',
            'customer_last_name',
            'customer_phone',
            'customer_email',
            'fulfillment_type',
            'delivery_town',
            'delivery_address',
            'assigned_rider',
            'assigned_rider_details',
            'subtotal_ghs',
            'delivery_fee_ghs',
            'total_ghs',
            'payment_status',
            'paystack_reference',
            'paystack_verified_at',
            'order_status',
            'created_at',
            'items',
        ]


class OrderCreateItemInputSerializer(serializers.Serializer):
    food_item_id = serializers.IntegerField(required=True, min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=100, default=1)
    item_note = serializers.CharField(required=False, allow_blank=True, max_length=300, default="")

    def validate_item_note(self, value):
        return clean_str(value)


class OrderCreateSerializer(serializers.Serializer):
    name_input_mode = serializers.ChoiceField(choices=['full', 'split'], required=False, default="full")
    customer_full_name = serializers.CharField(max_length=150, required=False, allow_blank=True, default="")
    customer_first_name = serializers.CharField(max_length=80, required=False, allow_blank=True, default="")
    customer_middle_name = serializers.CharField(max_length=80, required=False, allow_blank=True, default="")
    customer_last_name = serializers.CharField(max_length=80, required=False, allow_blank=True, default="")
    customer_phone = serializers.CharField(max_length=50)
    customer_email = serializers.EmailField()
    fulfillment_type = serializers.ChoiceField(choices=['delivery', 'pickup'], default='delivery')
    delivery_town = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    delivery_address = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    items = OrderCreateItemInputSerializer(many=True, allow_empty=False)

    def validate_customer_full_name(self, value):
        return clean_str(value)

    def validate_customer_first_name(self, value):
        return clean_str(value)

    def validate_customer_middle_name(self, value):
        return clean_str(value)

    def validate_customer_last_name(self, value):
        return clean_str(value)

    def validate_customer_phone(self, value):
        cleaned = clean_str(value)
        if not cleaned:
            raise serializers.ValidationError("Customer phone number is required.")
        return cleaned

    def validate_delivery_town(self, value):
        return clean_str(value)

    def validate_delivery_address(self, value):
        return clean_str(value)


class OrderStatusUpdateSerializer(serializers.Serializer):
    order_status = serializers.ChoiceField(
        choices=[c[0] for c in Order.ORDER_STATUS_CHOICES],
        required=False
    )
    assigned_rider = serializers.PrimaryKeyRelatedField(
        queryset=Rider.objects.all(),
        required=False,
        allow_null=True
    )


class OrderVerifySerializer(serializers.Serializer):
    trxref = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    reference = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")

    def validate_trxref(self, value):
        return clean_str(value)

    def validate_reference(self, value):
        return clean_str(value)


class AdminLoginSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)
    password = serializers.CharField(max_length=150, trim_whitespace=False)

    def validate_username(self, value):
        return clean_str(value)


class ChatInputSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")

    def validate_message(self, value):
        return clean_str(value)
