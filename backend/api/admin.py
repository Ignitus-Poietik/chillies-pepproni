from django.contrib import admin
from .models import RestaurantSettings, FoodItem, Rider, PromoBanner, Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(RestaurantSettings)
class RestaurantSettingsAdmin(admin.ModelAdmin):
    list_display = ('vendor_name', 'is_ordering_open', 'phone_number', 'updated_at')


@admin.register(FoodItem)
class FoodItemAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'price_ghs', 'is_available', 'portion_size', 'badge')
    list_filter = ('category', 'is_available')
    search_fields = ('name', 'description')


@admin.register(Rider)
class RiderAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'vehicle_type', 'vehicle_number', 'assigned_zone', 'status', 'is_active')
    list_filter = ('vehicle_type', 'status', 'is_active')
    search_fields = ('name', 'phone', 'vehicle_number', 'assigned_zone')


@admin.register(PromoBanner)
class PromoBannerAdmin(admin.ModelAdmin):
    list_display = ('title', 'badge_text', 'is_active', 'sort_order')


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        'order_reference', 'customer_full_name', 'customer_phone',
        'fulfillment_type', 'assigned_rider', 'total_ghs',
        'payment_status', 'order_status', 'created_at'
    )
    list_filter = ('payment_status', 'order_status', 'fulfillment_type')
    search_fields = ('order_reference', 'customer_full_name', 'customer_phone', 'customer_email')
    inlines = [OrderItemInline]
