from rest_framework import serializers
from .models import RestaurantSettings, FoodItem, PromoBanner, Order, OrderItem


class RestaurantSettingsSerializer(serializers.ModelSerializer):
    class Meta:
        model = RestaurantSettings
        fields = '__all__'


class FoodItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = FoodItem
        fields = '__all__'


class PromoBannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromoBanner
        fields = '__all__'


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            'id', 'food_item', 'item_name', 'item_category',
            'unit_price_ghs', 'quantity', 'item_note', 'line_total_ghs'
        ]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = '__all__'


class OrderCreateItemInputSerializer(serializers.Serializer):
    food_item_id = serializers.IntegerField(required=False, allow_null=True)
    quantity = serializers.IntegerField(min_value=1)
    item_note = serializers.CharField(required=False, allow_blank=True, default="")


class OrderCreateSerializer(serializers.Serializer):
    name_input_mode = serializers.CharField(required=False, default="full")
    customer_full_name = serializers.CharField(required=False, allow_blank=True, default="")
    customer_first_name = serializers.CharField(required=False, allow_blank=True, default="")
    customer_middle_name = serializers.CharField(required=False, allow_blank=True, default="")
    customer_last_name = serializers.CharField(required=False, allow_blank=True, default="")
    customer_phone = serializers.CharField(max_length=50)
    customer_email = serializers.EmailField()
    fulfillment_type = serializers.ChoiceField(choices=['delivery', 'pickup'])
    delivery_town = serializers.CharField(required=False, allow_blank=True, default="")
    delivery_address = serializers.CharField(required=False, allow_blank=True, default="")
    items = OrderCreateItemInputSerializer(many=True)
