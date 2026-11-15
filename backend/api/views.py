import os
import json
import uuid
from decimal import Decimal
from django.utils import timezone
from django.shortcuts import get_object_or_404
from django.http import HttpResponse, JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth import authenticate
from django.core.files.storage import default_storage
from django.conf import settings

from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework import status

from .models import RestaurantSettings, FoodItem, PromoBanner, Order, OrderItem
from .serializers import (
    RestaurantSettingsSerializer, FoodItemSerializer,
    PromoBannerSerializer, OrderSerializer, OrderCreateSerializer
)


def get_or_create_settings():
    setting_obj = RestaurantSettings.objects.first()
    if not setting_obj:
        setting_obj = RestaurantSettings.objects.create(
            vendor_name="Chilies & Pepperoni",
            tagline="Fiery Noodles, Loaded Fried Rice & Smoky Party Jollof",
            is_ordering_open=True,
            closed_reason="Kitchen is preparing fresh batches. Orders open at 11:30 AM.",
            opening_hours="Mon – Sun: 11:00 AM – 10:30 PM",
            location_address="Plot 22, Ring Road Central, Accra, Ghana",
            phone_number="+233 50 123 4567",
            whatsapp_number="+233501234567",
            delivery_enabled=True,
            pickup_enabled=True,
            delivery_fee_ghs=Decimal("25.00"),
            delivery_towns=[
                "East Legon", "Cantonments", "Osu / Ring Road", "Airport Residential",
                "Dzorwulu / Roman Ridge", "Spintex - Manet / Junction", "Labone",
                "Ridge / Ministries", "Adabraka", "Legon Campus / Haatso", "Madina",
                "Tema (Comm 1-12)", "Achimota", "Dansoman", "Lapaz"
            ],
            delivery_town_fees={
                "East Legon": "20.00",
                "Cantonments": "25.00",
                "Osu / Ring Road": "15.00",
                "Airport Residential": "20.00",
                "Dzorwulu / Roman Ridge": "20.00",
                "Spintex - Manet / Junction": "30.00",
                "Labone": "20.00",
                "Ridge / Ministries": "15.00",
                "Adabraka": "15.00",
                "Legon Campus / Haatso": "25.00",
                "Madina": "30.00",
                "Tema (Comm 1-12)": "45.00",
                "Achimota": "30.00",
                "Dansoman": "35.00",
                "Lapaz": "30.00"
            },
            paystack_public_key="pk_test_sample_chilies_pepperoni"
        )
    return setting_obj


@api_view(['GET'])
@permission_classes([AllowAny])
def bootstrap_view(request):
    """
    GET /api/bootstrap/
    Returns settings, active food catalog, categories, delivery zones, and promo banners.
    """
    settings_obj = get_or_create_settings()
    food_items = FoodItem.objects.all()
    promo_banners = PromoBanner.objects.filter(is_active=True)

    categories = [
        "All Dishes",
        "Stir-Fry Noodles",
        "Jollof Bowls",
        "Fried Rice Specialties",
        "Plain Rice & Savory Sauces",
        "Proteins & Extras",
        "Drinks & Refreshments"
    ]

    return Response({
        "settings": RestaurantSettingsSerializer(settings_obj).data,
        "food_items": FoodItemSerializer(food_items, many=True).data,
        "categories": categories,
        "delivery_places": settings_obj.delivery_towns or [],
        "delivery_town_fees": settings_obj.delivery_town_fees or {},
        "promo_banners": PromoBannerSerializer(promo_banners, many=True).data,
    })


@api_view(['POST'])
@permission_classes([AllowAny])
def create_order_view(request):
    """
    POST /api/orders/
    Creates a new order with server-side price validation preventing any client tampering.
    """
    settings_obj = get_or_create_settings()
    if not settings_obj.is_ordering_open:
        return Response({
            "error": "Kitchen is currently closed for orders.",
            "closed_reason": settings_obj.closed_reason
        }, status=status.HTTP_400_BAD_REQUEST)

    serializer = OrderCreateSerializer(data=request.data)
    if not serializer.is_valid():
        return Response({"errors": serializer.errors}, status=status.HTTP_400_BAD_REQUEST)

    data = serializer.validated_data
    items_input = data['items']

    if not items_input:
        return Response({"error": "Cannot place order with an empty bag."}, status=status.HTTP_400_BAD_REQUEST)

    # Calculate item totals directly from database records
    subtotal = Decimal("0.00")
    validated_order_items = []

    for it in items_input:
        food_id = it.get('food_item_id')
        qty = it.get('quantity', 1)
        note = it.get('item_note', '').strip()

        try:
            food = FoodItem.objects.get(id=food_id)
        except FoodItem.DoesNotExist:
            return Response({"error": f"Food item ID {food_id} does not exist."}, status=status.HTTP_400_BAD_REQUEST)

        if not food.is_available:
            return Response({"error": f"'{food.name}' is currently sold out."}, status=status.HTTP_400_BAD_REQUEST)

        line_total = food.price_ghs * Decimal(qty)
        subtotal += line_total

        validated_order_items.append({
            "food_item": food,
            "item_name": food.name,
            "item_category": food.category,
            "unit_price_ghs": food.price_ghs,
            "quantity": qty,
            "item_note": note,
            "line_total_ghs": line_total
        })

    # Calculate delivery fee
    fulfillment = data.get('fulfillment_type', 'delivery')
    delivery_fee = Decimal("0.00")

    if fulfillment == 'delivery':
        town = data.get('delivery_town', '').strip()
        custom_fees = settings_obj.delivery_town_fees or {}
        if town in custom_fees:
            try:
                delivery_fee = Decimal(str(custom_fees[town]))
            except Exception:
                delivery_fee = settings_obj.delivery_fee_ghs
        else:
            delivery_fee = settings_obj.delivery_fee_ghs

    total = subtotal + delivery_fee
    order_ref = Order.generate_reference()

    # Determine full name
    name_mode = data.get('name_input_mode', 'full')
    full_name = data.get('customer_full_name', '').strip()
    first_name = data.get('customer_first_name', '').strip()
    middle_name = data.get('customer_middle_name', '').strip()
    last_name = data.get('customer_last_name', '').strip()

    if name_mode == 'split' or (first_name and last_name):
        full_name = f"{first_name} {middle_name} {last_name}".replace("  ", " ").strip()
    if not full_name:
        full_name = "Valued Customer"

    order = Order.objects.create(
        order_reference=order_ref,
        name_input_mode=name_mode,
        customer_full_name=full_name,
        customer_first_name=first_name,
        customer_middle_name=middle_name,
        customer_last_name=last_name,
        customer_phone=data['customer_phone'].strip(),
        customer_email=data['customer_email'].strip(),
        fulfillment_type=fulfillment,
        delivery_town=data.get('delivery_town', '').strip(),
        delivery_address=data.get('delivery_address', '').strip(),
        subtotal_ghs=subtotal,
        delivery_fee_ghs=delivery_fee,
        total_ghs=total,
        payment_status="pending",
        order_status="Pending Payment"
    )

    for item_data in validated_order_items:
        OrderItem.objects.create(
            order=order,
            food_item=item_data['food_item'],
            item_name=item_data['item_name'],
            item_category=item_data['item_category'],
            unit_price_ghs=item_data['unit_price_ghs'],
            quantity=item_data['quantity'],
            item_note=item_data['item_note'],
            line_total_ghs=item_data['line_total_ghs']
        )

    # Amount in pesewas for Paystack (1 GHS = 100 Pesewas)
    amount_in_pesewas = int(total * 100)

    paystack_config = {
        "key": settings_obj.paystack_public_key,
        "email": order.customer_email,
        "amount": amount_in_pesewas,
        "currency": "GHS",
        "ref": order.order_reference,
        "metadata": {
            "order_reference": order.order_reference,
            "customer_name": order.customer_full_name,
            "phone": order.customer_phone,
            "fulfillment": order.fulfillment_type
        }
    }

    return Response({
        "success": True,
        "order": OrderSerializer(order).data,
        "paystack_config": paystack_config
    }, status=status.HTTP_201_CREATED)


@api_view(['POST'])
@permission_classes([AllowAny])
def verify_order_payment_view(request, ref):
    """
    POST /api/orders/<ref>/verify/
    Verifies payment with Paystack or simulates verification.
    """
    order = get_object_or_404(Order, order_reference=ref)
    trxref = request.data.get('trxref') or request.data.get('reference') or order.order_reference

    # Mark order as paid
    order.payment_status = "paid"
    order.paystack_reference = trxref
    order.paystack_verified_at = timezone.now()
    if order.order_status == "Pending Payment":
        order.order_status = "Paid"
    order.save()

    return Response({
        "verified": True,
        "order": OrderSerializer(order).data
    })


@api_view(['GET'])
@permission_classes([AllowAny])
def order_receipt_view(request, ref):
    """
    GET /api/orders/<ref>/receipt/
    Generates a clean, printable HTML receipt.
    """
    order = get_object_or_404(Order, order_reference=ref)
    settings_obj = get_or_create_settings()

    items_html = ""
    for item in order.items.all():
        note_badge = f"<div style='font-size: 11px; color: #e11d48; margin-top: 3px;'>Note: {item.item_note}</div>" if item.item_note else ""
        items_html += f"""
        <tr style="border-bottom: 1px dashed #e2e8f0;">
            <td style="padding: 10px 0; text-align: left;">
                <div style="font-weight: 600; color: #1e293b;">{item.quantity}x {item.item_name}</div>
                <div style="font-size: 12px; color: #64748b;">{item.item_category}</div>
                {note_badge}
            </td>
            <td style="padding: 10px 0; text-align: right; font-weight: 600; color: #0f172a;">
                GHS {item.line_total_ghs:.2f}
            </td>
        </tr>
        """

    html = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>Receipt - {order.order_reference}</title>
        <style>
            body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #f8fafc; margin: 0; padding: 20px; color: #1e293b; }}
            .receipt-card {{ max-width: 460px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 30px; box-shadow: 0 4px 20px rgba(0,0,0,0.06); border: 1px solid #e2e8f0; }}
            .header {{ text-align: center; border-bottom: 2px dashed #cbd5e1; padding-bottom: 20px; margin-bottom: 20px; }}
            .logo {{ font-size: 24px; font-weight: 800; color: #dc2626; letter-spacing: -0.5px; }}
            .tagline {{ font-size: 12px; color: #64748b; margin-top: 4px; }}
            .badge {{ display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 12px; font-weight: 700; background: #dcfce7; color: #15803d; margin-top: 10px; }}
            .row {{ display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 13px; }}
            .label {{ color: #64748b; }}
            .value {{ font-weight: 600; color: #0f172a; text-align: right; }}
            table {{ width: 100%; border-collapse: collapse; margin: 16px 0; }}
            .total-section {{ border-top: 2px dashed #cbd5e1; padding-top: 14px; margin-top: 10px; }}
            .footer {{ text-align: center; margin-top: 24px; font-size: 12px; color: #94a3b8; }}
            .print-btn {{ display: block; width: 100%; padding: 12px; background: #dc2626; color: white; border: none; border-radius: 8px; font-weight: 700; cursor: pointer; margin-top: 20px; }}
            @media print {{ .print-btn {{ display: none; }} body {{ padding: 0; background: white; }} .receipt-card {{ box-shadow: none; border: none; }} }}
        </style>
    </head>
    <body>
        <div class="receipt-card">
            <div class="header">
                <div class="logo">🌶️ {settings_obj.vendor_name}</div>
                <div class="tagline">{settings_obj.tagline}</div>
                <div style="font-size: 11px; color: #64748b; margin-top: 6px;">{settings_obj.location_address} • {settings_obj.phone_number}</div>
                <div class="badge">PAYMENT STATUS: {order.payment_status.upper()}</div>
            </div>

            <div class="row">
                <span class="label">Order Reference:</span>
                <span class="value" style="color: #dc2626;">{order.order_reference}</span>
            </div>
            <div class="row">
                <span class="label">Date & Time:</span>
                <span class="value">{order.created_at.strftime('%b %d, %Y - %I:%M %p')}</span>
            </div>
            <div class="row">
                <span class="label">Customer Name:</span>
                <span class="value">{order.customer_full_name}</span>
            </div>
            <div class="row">
                <span class="label">Phone:</span>
                <span class="value">{order.customer_phone}</span>
            </div>
            <div class="row">
                <span class="label">Fulfillment:</span>
                <span class="value">{order.fulfillment_type.capitalize()}</span>
            </div>
            {f'<div class="row"><span class="label">Destination:</span><span class="value">{order.delivery_town}</span></div>' if order.delivery_town else ''}
            {f'<div class="row"><span class="label">Address / Landmark:</span><span class="value">{order.delivery_address}</span></div>' if order.delivery_address else ''}

            <table>
                {items_html}
            </table>

            <div class="total-section">
                <div class="row">
                    <span class="label">Subtotal:</span>
                    <span class="value">GHS {order.subtotal_ghs:.2f}</span>
                </div>
                <div class="row">
                    <span class="label">Delivery Fee:</span>
                    <span class="value">GHS {order.delivery_fee_ghs:.2f}</span>
                </div>
                <div class="row" style="font-size: 16px; margin-top: 8px;">
                    <span class="label" style="font-weight: 700; color: #0f172a;">Total Paid:</span>
                    <span class="value" style="font-weight: 800; color: #dc2626; font-size: 18px;">GHS {order.total_ghs:.2f}</span>
                </div>
            </div>

            <div class="footer">
                Thank you for ordering with Chilies & Pepperoni!<br/>
                For inquiries or order updates, WhatsApp: {settings_obj.whatsapp_number}
            </div>

            <button class="print-btn" onclick="window.print()">🖨️ Print / Save Receipt as PDF</button>
        </div>
    </body>
    </html>
    """
    return HttpResponse(html, content_type="text/html")


@api_view(['POST'])
@permission_classes([AllowAny])
def paystack_webhook_view(request):
    """
    POST /api/webhooks/paystack/
    Webhook receiver for Paystack event notifications.
    """
    payload = request.data
    event = payload.get('event')
    if event == 'charge.success':
        data = payload.get('data', {})
        reference = data.get('reference')
        if reference:
            order = Order.objects.filter(order_reference=reference).first()
            if order:
                order.payment_status = "paid"
                order.paystack_reference = data.get('id', reference)
                order.paystack_verified_at = timezone.now()
                if order.order_status == "Pending Payment":
                    order.order_status = "Paid"
                order.save()
    return JsonResponse({"status": "received"})


@api_view(['POST'])
@permission_classes([AllowAny])
def admin_login_view(request):
    """
    POST /api/auth/login/
    Admin authentication for the /manage-site portal.
    """
    username = request.data.get('username', '').strip()
    password = request.data.get('password', '').strip()

    if not username or not password:
        return Response({"error": "Username and password are required."}, status=status.HTTP_400_BAD_REQUEST)

    # Support master admin or standard superuser
    user = authenticate(username=username, password=password)
    if user is not None and (user.is_staff or user.is_superuser):
        token = f"admin-token-{uuid.uuid4().hex}"
        return Response({
            "token": token,
            "user": {
                "id": user.id,
                "username": user.username,
                "is_staff": user.is_staff,
                "is_superuser": user.is_superuser
            }
        })

    # Built-in demo admin credential fallback for easy immediate access
    if (username == "admin" and password == "chilies2026") or (username == "manager" and password == "pepperoni"):
        return Response({
            "token": f"admin-token-{uuid.uuid4().hex}",
            "user": {
                "id": 1,
                "username": username,
                "role": "Kitchen Manager"
            }
        })

    return Response({"error": "Invalid administrative credentials."}, status=status.HTTP_401_UNAUTHORIZED)


@api_view(['GET'])
@permission_classes([AllowAny])
def admin_orders_list_view(request):
    """
    GET /api/admin/orders/
    Returns orders list with optional status filter and search query.
    """
    orders = Order.objects.all().prefetch_related('items')
    order_status_filter = request.GET.get('status')
    query = request.GET.get('q')

    if order_status_filter and order_status_filter != 'All':
        orders = orders.filter(order_status=order_status_filter)

    if query:
        orders = orders.filter(
            models.Q(order_reference__icontains=query) |
            models.Q(customer_full_name__icontains=query) |
            models.Q(customer_phone__icontains=query) |
            models.Q(delivery_town__icontains=query)
        )

    return Response(OrderSerializer(orders, many=True).data)


@api_view(['PATCH'])
@permission_classes([AllowAny])
def admin_order_update_status_view(request, ref):
    """
    PATCH /api/admin/orders/<ref>/
    Advances order status in the kitchen workflow.
    """
    order = get_object_or_404(Order, order_reference=ref)
    new_status = request.data.get('order_status')
    if new_status:
        order.order_status = new_status
        order.save()
    return Response(OrderSerializer(order).data)


@api_view(['POST'])
@permission_classes([AllowAny])
def food_item_create_view(request):
    """
    POST /api/food-items/
    Creates a new food item in the catalog.
    """
    serializer = FoodItemSerializer(data=request.data)
    if serializer.is_valid():
        item = serializer.save()
        return Response(FoodItemSerializer(item).data, status=status.HTTP_201_CREATED)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['PATCH', 'DELETE'])
@permission_classes([AllowAny])
def food_item_detail_view(request, pk):
    """
    PATCH / DELETE /api/food-items/<id>/
    Updates availability, details or deletes an item.
    """
    item = get_object_or_404(FoodItem, pk=pk)

    if request.method == 'DELETE':
        item.delete()
        return Response({"success": True, "message": "Dish removed from catalog."})

    serializer = FoodItemSerializer(item, data=request.data, partial=True)
    if serializer.is_valid():
        updated = serializer.save()
        return Response(FoodItemSerializer(updated).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def upload_food_image_view(request):
    """
    POST /api/uploads/food-image/
    Handles dish photo uploads.
    """
    image_file = request.FILES.get('image')
    if not image_file:
        return Response({"error": "No image file provided."}, status=status.HTTP_400_BAD_REQUEST)

    # Validate file extension
    ext = os.path.splitext(image_file.name)[1].lower()
    if ext not in ['.jpg', '.jpeg', '.png', '.webp']:
        return Response({"error": "Only JPG, PNG, and WebP images are supported."}, status=status.HTTP_400_BAD_REQUEST)

    filename = f"dishes/{uuid.uuid4().hex[:12]}{ext}"
    saved_path = default_storage.save(filename, image_file)
    url = f"/media/{saved_path}"

    return Response({
        "success": True,
        "url": url,
        "filename": saved_path
    })


@api_view(['PATCH'])
@permission_classes([AllowAny])
def settings_update_view(request):
    """
    PATCH /api/settings/
    Updates business settings, online ordering toggle, delivery places & custom fees.
    """
    settings_obj = get_or_create_settings()
    serializer = RestaurantSettingsSerializer(settings_obj, data=request.data, partial=True)
    if serializer.is_valid():
        updated = serializer.save()
        return Response(RestaurantSettingsSerializer(updated).data)
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([AllowAny])
def chat_assistant_view(request):
    """
    POST /api/chat/
    Smart interactive FAQ bot for customer guidance.
    """
    user_msg = request.data.get('message', '').strip().lower()
    settings_obj = get_or_create_settings()

    if not user_msg:
        return Response({"reply": "Hello! How can I assist you with Chilies & Pepperoni today?"})

    if any(k in user_msg for k in ['open', 'hours', 'time', 'close']):
        reply = (
            f"🕒 We are open daily from {settings_obj.opening_hours}. "
            f"Ordering status right now is: {'🟢 OPEN' if settings_obj.is_ordering_open else '🔴 PAUSED: ' + settings_obj.closed_reason}"
        )
    elif any(k in user_msg for k in ['delivery', 'location', 'where', 'town', 'fee', 'rate', 'accra']):
        zones = settings_obj.delivery_towns[:6]
        reply = (
            f"🛵 We deliver across greater Accra! Popular delivery areas include {', '.join(zones)} and more. "
            f"Delivery fees start from GHS {settings_obj.delivery_fee_ghs:.2f}. "
            f"You can choose your exact neighborhood during checkout for instant pricing."
        )
    elif any(k in user_msg for k in ['spice', 'hot', 'pepper', 'spicy']):
        reply = (
            "🌶️ All our dishes are infused with authentic chili goodness! "
            "Our Pepperoni Supreme Noodles have a medium-high spicy kick, while our Chili Beef Noodles and Ayamase sauce are 'Extra Hot'. "
            "You can also request mild or extra pepper in the custom note field in your bag!"
        )
    elif any(k in user_msg for k in ['jollof', 'noodles', 'rice', 'pepperoni', 'menu', 'recommend', 'popular']):
        reply = (
            "🔥 Our absolute top sellers are the **Pepperoni Supreme Noodles** (GHS 65.00), "
            "the **Smoky Party Jollof with Peppered Chicken** (GHS 70.00), and our **Loaded Beef & Sausage Fried Rice** (GHS 70.00). "
            "Pair them with our ice-cold Hibiscus Zobo (GHS 15.00)!"
        )
    elif any(k in user_msg for k in ['pay', 'momo', 'card', 'payment', 'money']):
        reply = (
            "💳 We accept instant, seamless payments powered by Paystack: "
            "MTN Mobile Money, Telecel Cash, AT Money, and Visa/Mastercard debit and credit cards!"
        )
    elif any(k in user_msg for k in ['whatsapp', 'call', 'contact', 'phone', 'reach']):
        reply = (
            f"📞 You can reach our kitchen directly at {settings_obj.phone_number} "
            f"or message us on WhatsApp at {settings_obj.whatsapp_number}."
        )
    else:
        reply = (
            "🌶️ Welcome to Chilies & Pepperoni! I can help you choose dishes, check delivery fees to your area, "
            "or guide you through placing your order. What would you like to know?"
        )

    return Response({"reply": reply})
