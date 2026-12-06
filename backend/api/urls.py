from django.urls import path
from . import views

urlpatterns = [
    # Health check
    path('health/', views.health_check_view, name='health_check'),

    # Customer Storefront Endpoints
    path('bootstrap/', views.bootstrap_view, name='bootstrap'),
    path('orders/', views.create_order_view, name='create_order'),
    path('orders/<str:ref>/verify/', views.verify_order_payment_view, name='verify_order'),
    path('orders/<str:ref>/receipt/', views.order_receipt_view, name='order_receipt'),
    path('webhooks/paystack/', views.paystack_webhook_view, name='paystack_webhook'),
    path('chat/', views.chat_assistant_view, name='chat_assistant'),

    # Admin Management Endpoints
    path('auth/login/', views.admin_login_view, name='admin_login'),
    path('admin/orders/', views.admin_orders_list_view, name='admin_orders_list'),
    path('admin/orders/<str:ref>/', views.admin_order_update_status_view, name='admin_order_update'),
    path('food-items/', views.food_item_create_view, name='food_item_create'),
    path('food-items/<int:pk>/', views.food_item_detail_view, name='food_item_detail'),
    path('riders/', views.riders_list_create_view, name='riders_list_create'),
    path('riders/<int:pk>/', views.rider_detail_view, name='rider_detail'),
    path('uploads/food-image/', views.upload_food_image_view, name='upload_food_image'),
    path('settings/', views.settings_update_view, name='settings_update'),
]
