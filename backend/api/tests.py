from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from decimal import Decimal
from .models import RestaurantSettings, FoodItem, Order


class ChiliesPepperoniApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.settings = RestaurantSettings.objects.create(
            vendor_name="Chilies & Pepperoni",
            is_ordering_open=True,
            delivery_fee_ghs=Decimal("25.00"),
            delivery_towns=["East Legon", "Osu"],
            delivery_town_fees={"East Legon": "20.00", "Osu": "15.00"},
            paystack_public_key="pk_test_sample"
        )
        self.item1 = FoodItem.objects.create(
            name="Pepperoni Supreme Noodles",
            category="Stir-Fry Noodles",
            price_ghs=Decimal("65.00"),
            is_available=True
        )

    def test_bootstrap_endpoint(self):
        url = reverse('bootstrap')
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        self.assertIn('settings', response.data)
        self.assertIn('food_items', response.data)
        self.assertEqual(len(response.data['food_items']), 1)

    def test_create_order_and_verify(self):
        url = reverse('create_order')
        payload = {
            "customer_full_name": "Ama Serwaa",
            "customer_phone": "+233 24 000 9999",
            "customer_email": "ama@example.com",
            "fulfillment_type": "delivery",
            "delivery_town": "East Legon",
            "delivery_address": "Near A&C Mall",
            "items": [
                {
                    "food_item_id": self.item1.id,
                    "quantity": 2,
                    "item_note": "Extra chili please"
                }
            ]
        }
        response = self.client.post(url, payload, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertTrue(response.data['success'])
        order_data = response.data['order']
        self.assertEqual(order_data['subtotal_ghs'], '130.00')
        self.assertEqual(order_data['delivery_fee_ghs'], '20.00')
        self.assertEqual(order_data['total_ghs'], '150.00')

        # Verify endpoint
        order_ref = order_data['order_reference']
        verify_url = reverse('verify_order', args=[order_ref])
        v_resp = self.client.post(verify_url, {"trxref": "T12345"}, format='json')
        self.assertEqual(v_resp.status_code, 200)
        self.assertEqual(v_resp.data['order']['payment_status'], 'paid')

    def test_chat_assistant(self):
        url = reverse('chat_assistant')
        response = self.client.post(url, {"message": "what are your opening hours?"}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('open daily', response.data['reply'].lower())

    def test_admin_login(self):
        url = reverse('admin_login')
        response = self.client.post(url, {"username": "admin", "password": "chilies2026"}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('token', response.data)
