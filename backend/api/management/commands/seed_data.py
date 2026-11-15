from django.core.management.base import BaseCommand
from api.models import DEFAULT_CATEGORIES, RestaurantSettings, FoodItem, Rider, PromoBanner, Order, OrderItem
from decimal import Decimal


class Command(BaseCommand):
    help = 'Seeds initial database records for Chilies & Pepperoni'

    def handle(self, *args, **options):
        self.stdout.write("Seeding Chilies & Pepperoni database...")

        # 1. Restaurant Settings
        settings, created = RestaurantSettings.objects.get_or_create(id=1)
        settings.vendor_name = "Chilies & Pepperoni"
        settings.tagline = "Fiery Noodles, Loaded Fried Rice & Smoky Party Jollof"
        settings.is_ordering_open = True
        settings.closed_reason = "Kitchen is prepping fresh batches. Orders open at 11:30 AM."
        settings.opening_hours = "Mon – Sun: 11:00 AM – 10:30 PM"
        settings.location_address = "Plot 22, Ring Road Central, Accra, Ghana"
        settings.phone_number = "+233 50 123 4567"
        settings.whatsapp_number = "+233501234567"
        settings.delivery_enabled = True
        settings.pickup_enabled = True
        settings.delivery_fee_ghs = Decimal("25.00")
        settings.delivery_towns = [
            "East Legon", "Cantonments", "Osu / Ring Road", "Airport Residential",
            "Dzorwulu / Roman Ridge", "Spintex - Manet / Junction", "Labone",
            "Ridge / Ministries", "Adabraka", "Legon Campus / Haatso", "Madina",
            "Tema (Comm 1-12)", "Achimota", "Dansoman", "Lapaz"
        ]
        settings.delivery_town_fees = {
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
        }
        settings.custom_categories = list(DEFAULT_CATEGORIES)
        settings.paystack_public_key = "pk_test_f6de2516f0f131877c2e4f6e4c0fce3f9d85d5ff"
        settings.save()
        self.stdout.write(self.style.SUCCESS("Restaurant Settings configured."))

        # 2. Food Items
        dishes = [
            # Stir-Fry Noodles
            {
                "name": "Pepperoni Supreme Noodles",
                "category": "Stir-Fry Noodles",
                "price_ghs": Decimal("65.00"),
                "portion_size": "Regular Box (Serves 1)",
                "badge": "Best Seller",
                "description": "Springy egg noodles wok-tossed in signature smoked chili oil, loaded with crispy beef pepperoni slices, julienne peppers, scallions, and chili crunch.",
                "image_url": "https://images.unsplash.com/photo-1585032226651-759b368d7246?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Chili Shredded Beef Noodles",
                "category": "Stir-Fry Noodles",
                "price_ghs": Decimal("70.00"),
                "portion_size": "Mega Bowl (Serves 1-2)",
                "badge": "Extra Hot",
                "description": "Wok-seared springy noodles with tender spicy shredded beef brisket, habanero glaze, carrots, and sweet bell peppers.",
                "image_url": "https://images.unsplash.com/photo-1612927601601-6638404737ce?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Chicken & Veggie Stir-Fry Noodles",
                "category": "Stir-Fry Noodles",
                "price_ghs": Decimal("55.00"),
                "portion_size": "Regular Box (Serves 1)",
                "badge": "Chef's Choice",
                "description": "Savory stir-fry egg noodles tossed with seasoned shredded chicken breast, crisp cabbage, carrots, spring onions, and garlic-ginger sauce.",
                "image_url": "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Egg & Pepperoni Loaded Noodles",
                "category": "Stir-Fry Noodles",
                "price_ghs": Decimal("50.00"),
                "portion_size": "Regular Box (Serves 1)",
                "badge": "Street Style",
                "description": "Street-style spiced noodles loaded with double fried eggs, sizzling pepperoni coins, chili butter, and diced bell peppers.",
                "image_url": "https://images.unsplash.com/photo-1552611052-33e04de081de?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },

            # Jollof Bowls
            {
                "name": "Smoky Party Jollof with Peppered Chicken",
                "category": "Jollof Bowls",
                "price_ghs": Decimal("70.00"),
                "portion_size": "Hearty Pack (Serves 1)",
                "badge": "Best Seller",
                "description": "Authentic Ghanaian party firewood jollof rice paired with succulent, deep-fried grilled chicken drenched in rich habanero pepper sauce.",
                "image_url": "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Pepperoni & Sausage Jollof Bowl",
                "category": "Jollof Bowls",
                "price_ghs": Decimal("75.00"),
                "portion_size": "Mega Bowl (Serves 1-2)",
                "badge": "Chef's Choice",
                "description": "Firewood party jollof tossed with spicy beef sausage cubes and browned pepperoni coins, served with golden fried plantain.",
                "image_url": "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Grilled Tilapia Jollof Bowl",
                "category": "Jollof Bowls",
                "price_ghs": Decimal("85.00"),
                "portion_size": "Deluxe Pack (Serves 1-2)",
                "badge": "Special",
                "description": "Smoky party jollof served with crispy seasoned whole tilapia cutlet, fresh onion slices, and fiery black shito.",
                "image_url": "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Solo Firewood Jollof Pack",
                "category": "Jollof Bowls",
                "price_ghs": Decimal("45.00"),
                "portion_size": "Single Pack (Serves 1)",
                "badge": "Classic",
                "description": "Generous portion of authentic smoky Ghanaian party jollof rice simmered with bay leaves, scotch bonnets, and homemade shito sauce.",
                "image_url": "https://images.unsplash.com/photo-1574484284002-952d92456975?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },

            # Fried Rice Specialties
            {
                "name": "Loaded Shredded Beef & Sausage Fried Rice",
                "category": "Fried Rice Specialties",
                "price_ghs": Decimal("70.00"),
                "portion_size": "Hearty Pack (Serves 1)",
                "badge": "Best Seller",
                "description": "Fragrant basmati rice wok-tossed with farm-fresh eggs, colorful peppers, shredded tender beef, and savory sausage medallions.",
                "image_url": "https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Shrimp & Pepperoni Fried Rice",
                "category": "Fried Rice Specialties",
                "price_ghs": Decimal("80.00"),
                "portion_size": "Deluxe Box (Serves 1-2)",
                "badge": "Chef's Choice",
                "description": "Basmati wok fried rice loaded with plump seasoned shrimp, crispy pepperoni cubes, sweet corn, green peas, and scallions.",
                "image_url": "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Classic Golden Chicken Fried Rice",
                "category": "Fried Rice Specialties",
                "price_ghs": Decimal("60.00"),
                "portion_size": "Regular Pack (Serves 1)",
                "badge": "Popular",
                "description": "Golden fried rice tossed with marinated chicken cubes, carrots, sweet bell peppers, and light sesame reduction.",
                "image_url": "https://images.unsplash.com/photo-1559847844-5315695dadae?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },

            # Plain Rice & Savory Sauces
            {
                "name": "Jasmine Rice with Spicy Beef Stew",
                "category": "Plain Rice & Savory Sauces",
                "price_ghs": Decimal("60.00"),
                "portion_size": "Regular Pack (Serves 1)",
                "badge": "Comfort Food",
                "description": "Fluffy steamed long-grain jasmine rice paired with rich, slow-simmered Ghanaian beef tomato stew and boiled egg.",
                "image_url": "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "White Rice with Fiery Green Ayamase Sauce",
                "category": "Plain Rice & Savory Sauces",
                "price_ghs": Decimal("65.00"),
                "portion_size": "Regular Pack (Serves 1)",
                "badge": "Extra Hot",
                "description": "Steamed jasmine rice served with authentic bleached-palm-oil green habanero sauce and diced assorted meats.",
                "image_url": "https://images.unsplash.com/photo-1516714435131-44d6b64dc6a2?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },

            # Proteins & Extras
            {
                "name": "Grilled Peppered Chicken Quarter",
                "category": "Proteins & Extras",
                "price_ghs": Decimal("35.00"),
                "portion_size": "1 Piece Quarter",
                "badge": "Extra Hot",
                "description": "Crispy, juicy chicken thigh and drumstick slow-grilled and basted in fiery Ghanaian pepper glaze.",
                "image_url": "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Spiced Fried Plantain (Kelewele)",
                "category": "Proteins & Extras",
                "price_ghs": Decimal("20.00"),
                "portion_size": "Snack Box",
                "badge": "Best Seller",
                "description": "Sweet ripe plantain cubes marinated with fresh ginger, crushed chili, cloves, and fried till caramelized and golden.",
                "image_url": "https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Crispy Beef Spring Rolls (4 pcs)",
                "category": "Proteins & Extras",
                "price_ghs": Decimal("25.00"),
                "portion_size": "4 Pieces",
                "badge": "Crispy",
                "description": "Golden crispy pastry rolls stuffed with spiced minced beef, cabbage, carrots, and sweet chili dipping glaze.",
                "image_url": "https://images.unsplash.com/photo-1544025162-d76694265947?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Extra Pepperoni Crunch Slices",
                "category": "Proteins & Extras",
                "price_ghs": Decimal("25.00"),
                "portion_size": "Side Portion",
                "badge": "Add-on",
                "description": "Pan-seared beef pepperoni slices tossed with spicy chili crunch oil to supercharge any rice or noodle dish.",
                "image_url": "https://images.unsplash.com/photo-1534308983496-4fabb1a015ee?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Jar of Homemade Black Shito",
                "category": "Proteins & Extras",
                "price_ghs": Decimal("30.00"),
                "portion_size": "250ml Jar",
                "badge": "Signature",
                "description": "Chef's signature Ghanaian black pepper sauce simmered for hours with dried shrimp, smoked fish, ginger, and chili oil.",
                "image_url": "https://images.unsplash.com/photo-1596797038530-2c107229654b?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },

            # Drinks & Refreshments
            {
                "name": "Chilled Hibiscus Zobo (Bissap)",
                "category": "Drinks & Refreshments",
                "price_ghs": Decimal("15.00"),
                "portion_size": "500ml Bottle",
                "badge": "Best Seller",
                "description": "Traditional hibiscus flower brew infused with fresh ginger, sweet cloves, and natural pineapple juice. Served ice-cold.",
                "image_url": "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Fresh Passion & Mango Juice",
                "category": "Drinks & Refreshments",
                "price_ghs": Decimal("20.00"),
                "portion_size": "500ml Bottle",
                "badge": "Fresh Pressed",
                "description": "100% natural passion fruit pulp blended with sweet ripe Ghanaian mango juice. Zero added artificial sugar.",
                "image_url": "https://images.unsplash.com/photo-1622597467836-f3285f2131b7?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            },
            {
                "name": "Chilled Soda (Coca-Cola / Fanta / Sprite)",
                "category": "Drinks & Refreshments",
                "price_ghs": Decimal("12.00"),
                "portion_size": "500ml Bottle",
                "badge": "Chilled",
                "description": "Refreshing chilled carbonated beverage in 500ml bottle.",
                "image_url": "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=1400&auto=format&fit=crop&q=92&sharp=15",
                "is_available": True
            }
        ]

        FoodItem.objects.filter(category="Cakes & Bakery").delete()

        for item_data in dishes:
            FoodItem.objects.update_or_create(
                name=item_data["name"],
                defaults=item_data
            )
        self.stdout.write(self.style.SUCCESS(f"{len(dishes)} Food Items seeded successfully."))

        # 3. Promo Banners
        banners = [
            {
                "title": "Fiery Stir-Fry Noodles Combo",
                "subtitle": "Order any Pepperoni Noodle Box and get a chilled Hibiscus Zobo at 50% off today!",
                "badge_text": "LUNCH SPECIAL",
                "cta_label": "Order Noodles",
                "action_type": "filter_category",
                "action_target": "Stir-Fry Noodles",
                "is_active": True,
                "sort_order": 1
            },
            {
                "title": "Weekend Smoky Party Jollof Platters",
                "subtitle": "Loaded firewood jollof with peppered chicken, fried plantain & homemade shito.",
                "badge_text": "CHEF'S PRIDE",
                "cta_label": "View Jollof Bowls",
                "action_type": "filter_category",
                "action_target": "Jollof Bowls",
                "is_active": True,
                "sort_order": 2
            }
        ]

        for b in banners:
            PromoBanner.objects.update_or_create(
                title=b["title"],
                defaults=b
            )
        self.stdout.write(self.style.SUCCESS("Promo Banners seeded."))

        # 3b. Dispatch Riders
        riders_data = [
            {
                "name": "Kofi Boateng",
                "phone": "+233 24 812 3901",
                "vehicle_type": "Motorbike",
                "vehicle_number": "M-24-GR-4102",
                "assigned_zone": "East Legon / Airport Residential",
                "status": "Available",
                "is_active": True,
            },
            {
                "name": "Yaw Asante",
                "phone": "+233 55 309 8842",
                "vehicle_type": "Motorbike",
                "vehicle_number": "M-25-GR-1198",
                "assigned_zone": "Osu / Ring Road / Cantonments",
                "status": "Available",
                "is_active": True,
            },
            {
                "name": "Ibrahim Mohammed",
                "phone": "+233 20 944 6710",
                "vehicle_type": "Motorbike",
                "vehicle_number": "M-23-GR-7730",
                "assigned_zone": "Spintex / Labone / Tema",
                "status": "On Delivery",
                "is_active": True,
            },
        ]
        for r_data in riders_data:
            Rider.objects.update_or_create(
                phone=r_data["phone"],
                defaults=r_data
            )
        self.stdout.write(self.style.SUCCESS(f"{len(riders_data)} Dispatch Riders seeded."))

        # 4. Create sample demo order if none exists
        if Order.objects.count() == 0:
            sample_order = Order.objects.create(
                order_reference=Order.generate_reference(),
                name_input_mode="full",
                customer_full_name="Kwame Mensah",
                customer_first_name="Kwame",
                customer_last_name="Mensah",
                customer_phone="+233 24 555 1234",
                customer_email="kwame.mensah@example.com",
                fulfillment_type="delivery",
                delivery_town="East Legon",
                delivery_address="House 14, Boundary Road, Near American House",
                subtotal_ghs=Decimal("135.00"),
                delivery_fee_ghs=Decimal("20.00"),
                total_ghs=Decimal("155.00"),
                payment_status="paid",
                paystack_reference="PAY-SAMPLE-001",
                order_status="Preparing in Kitchen"
            )
            item1 = FoodItem.objects.filter(name="Pepperoni Supreme Noodles").first()
            item2 = FoodItem.objects.filter(name="Smoky Party Jollof with Peppered Chicken").first()
            if item1:
                OrderItem.objects.create(
                    order=sample_order,
                    food_item=item1,
                    item_name=item1.name,
                    item_category=item1.category,
                    unit_price_ghs=item1.price_ghs,
                    quantity=1,
                    item_note="Extra pepper sauce please, make it fiery!",
                    line_total_ghs=item1.price_ghs
                )
            if item2:
                OrderItem.objects.create(
                    order=sample_order,
                    food_item=item2,
                    item_name=item2.name,
                    item_category=item2.category,
                    unit_price_ghs=item2.price_ghs,
                    quantity=1,
                    item_note="Pack chicken separately.",
                    line_total_ghs=item2.price_ghs
                )
            self.stdout.write(self.style.SUCCESS(f"Sample Order {sample_order.order_reference} created."))
        
        self.stdout.write(self.style.SUCCESS("All seed data complete!"))
