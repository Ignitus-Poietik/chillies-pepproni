# Chilies & Pepperoni — Complete Architecture, User Flow & Implementation Plan

> **Project Concept**: Fast-casual, high-volume online food ordering platform for **Chilies & Pepperoni**, specializing in spicy stir-fry noodles, loaded fried rice, authentic Ghanaian party jollof, savory white rice dishes, grilled proteins, and custom chili sauces.  
> **Source Blueprint**: Extracted and generalized from the proven production architecture of the bakery ordering engine (Vite/React frontend, Django REST backend, Neon PostgreSQL database, Paystack payments, and Render/Vercel hosting).

---

## 1. System Architecture Overview

```mermaid
flowchart TD
    subgraph Frontend ["Client Storefront & Admin Portal (React / Vite)"]
        UI_Home["Storefront Page (/)"]
        UI_Menu["Menu Catalog & Filters"]
        UI_Cart["Slide-over Bag Drawer"]
        UI_Checkout["Checkout & Location Dialog"]
        UI_Admin["Admin Management Portal (/manage-site)"]
        UI_Help["Interactive Help Widget"]
    end

    subgraph Gateway ["Payment & Services"]
        Paystack["Paystack Payment Gateway (Card, MTN MoMo, Telecel, AT)"]
        WhatsApp["WhatsApp Business Helpline Deep-link"]
    end

    subgraph Backend ["Backend API (Django REST Framework / Gunicorn)"]
        API_Boot["GET /api/bootstrap/"]
        API_Orders["POST /api/orders/ & Verify"]
        API_Webhook["POST /api/webhooks/paystack/"]
        API_Admin_Auth["POST /api/auth/login/"]
        API_Admin_Ops["CRUD /api/food-items/, /api/settings/, /api/orders/"]
        API_Upload["POST /api/uploads/food-image/"]
        Media_Server["Django Media / Static Storage (WhiteNoise)"]
    end

    subgraph Database ["Cloud Database (Neon PostgreSQL)"]
        DB_Settings[("RestaurantSettings")]
        DB_Items[("FoodItem")]
        DB_Orders[("Order & OrderItem")]
        DB_Zones[("DeliveryZone / JSON Fees")]
    end

    UI_Home --> API_Boot
    UI_Menu --> API_Boot
    UI_Cart --> UI_Checkout
    UI_Checkout --> API_Orders
    API_Orders --> Paystack
    Paystack --> API_Webhook
    UI_Admin --> API_Admin_Auth
    API_Admin_Auth --> API_Admin_Ops
    API_Admin_Ops --> API_Upload
    API_Admin_Ops --> Database
    API_Boot --> Database
    API_Orders --> Database
    UI_Checkout --> WhatsApp
```

---

## 2. Customer Journey & User Flow (End-to-End)

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer
    participant Store as Storefront (React)
    participant API as Backend API
    participant Paystack as Paystack Gateway
    participant Admin as Kitchen / Admin

    Customer->>Store: Navigates to / (Homepage)
    Store->>API: GET /api/bootstrap/
    API-->>Store: Settings, Active Menu, Delivery Towns & Custom Fees
    Store->>Customer: Displays dishes, categories, and open/paused status

    Customer->>Store: Filters by category (e.g. "Jollof Bowls"), searches dishes
    Customer->>Store: Selects quantity & clicks "Add to Bag"
    Store->>Customer: Updates bag badge count; opens Cart Drawer
    Customer->>Store: Adds special instructions note (e.g., "Extra spicy, no onions")
    Customer->>Store: Clicks "Continue to Checkout"

    Store->>Customer: Opens Checkout Dialog
    Customer->>Store: Enters Contact (Name, Phone, Email)
    Customer->>Store: Chooses Delivery or Store Pickup
    Customer->>Store: Selects Delivery Neighborhood (e.g. "East Legon")
    Store->>Store: Dynamically updates delivery fee & total price in GHS
    Customer->>Store: Enters delivery address details & submits order

    Store->>API: POST /api/orders/ (Creates Order with 'pending' status)
    API-->>Store: Returns order_reference & Paystack config
    Store->>Paystack: Opens Paystack Inline Popup (Mobile Money / Card)
    Customer->>Paystack: Authorizes payment (MoMo PIN or 3DS OTP)
    Paystack-->>Store: Returns payment response with reference

    Store->>API: POST /api/orders/{ref}/verify/
    API->>Paystack: Verifies transaction amount & currency with Paystack REST API
    API-->>Store: Returns verified order confirmation
    Store->>Customer: Displays "Order Confirmed" screen with Order Reference
    Store->>Customer: Provides downloadable PDF/HTML receipt link & WhatsApp support

    Note over API,Admin: Webhook also confirms payment asynchronously
    API->>Admin: Order appears in Admin Dashboard as "Paid"
```

### Detailed Customer Journey Steps

#### Step 1: Discovery & Atmosphere
- **Landing on Storefront (`/`)**:
  - **Sticky Header**: Brand wordmark (`Chilies & Pepperoni`), operating status pill (`Kitchen Open` vs `Orders Paused`), navigation anchor links (`#menu`, `#about`, `#location`), and Bag button with active count badge.
  - **Closed Kitchen Banner**: If `is_ordering_open` is `false`, a prominent notification displays at the top explaining why orders are closed (e.g., *"Kitchen is resting. Orders open at 11:30 AM"*).
  - **Hero Stage**: Appetite-whetting food imagery, punchy headline (*"Fiery Noodles & Smoky Jollof Crafted for Big Appetites"*), subline, and quick action to jump into the menu.

#### Step 2: Menu Browsing & Filtering
- **Category Filter Tabs**:
  - `All Dishes`
  - `Stir-Fry Noodles` (e.g., Pepperoni Supreme Noodles, Chili Beef Noodles, Egg & Veggie Noodles)
  - `Jollof Bowls` (e.g., Smoky Party Jollof with Peppered Chicken, Jollof with Spicy Pepperoni)
  - `Fried Rice Specialties` (e.g., Loaded Shredded Beef Fried Rice, Prawn & Pepperoni Fried Rice)
  - `Plain Rice & Savory Sauces` (e.g., Fragrant White Rice with Spicy Tomato Stew, Chili Ayamase Sauce)
  - `Proteins & Extras` (e.g., Grilled Peppered Chicken, Fried Peppered Turkey, Fried Plantain, Extra Pepperoni Chunks)
  - `Drinks & Refreshments` (e.g., Hibiscus Zobo, Fresh Passion Juice, Bottled Sodas, Water)
- **Instant Search**:
  - Live filtering by dish name, protein type, spice level, or description.
- **Dish Cards**:
  - High-resolution dish photograph (with automatic fallback to placeholder if media is loading).
  - Dish name, portion/pack size (e.g., *"Single Pack (Serves 1)"*, *"Mega Bowl (Serves 2)"*).
  - Price formatted in Ghana Cedis (`GHS 65.00`).
  - Promotional badge (e.g., *"Best Seller"*, *"Extra Hot"*, *"Chef's Choice"*).
  - Availability pill: `Available` vs `Sold Out` (when sold out, the "Add to Bag" button is disabled).
  - Incremental quantity picker (`-` and `+`).
  - "Add to Bag" button.

#### Step 3: Bag / Cart Drawer Interaction
- Slide-over drawer with backdrop blur.
- List of selected items:
  - Dish thumbnail, dish name, portion size, and category.
  - Price per unit and line total.
  - Quantity modifier (`+` / `-`) or one-click delete.
  - **Custom Item Note Input**: Textarea per line item for customer customization (e.g., *"Extra pepper sauce on the side"*, *"Pack protein separately"*, *"No bell peppers"*).
- Financial summary breakdown:
  - Subtotal (GHS)
  - Estimated Delivery Fee (GHS)
  - Estimated Total (GHS)
- Order status awareness: If ordering is paused by admin, the "Checkout" button displays *"Ordering Temporarily Closed"* and remains disabled.

#### Step 4: Checkout & Location Selection
- Multi-step modal sheet with semantic form field serialization:
  - **Customer Identity**:
    - Mode toggle: Full Name (`customer_full_name`) OR Split Names (`first_name`, `middle_name`, `last_name`).
    - Phone number (`customer_phone`): Required for delivery rider communication.
    - Email address (`customer_email`): Required for Paystack transaction receipts.
  - **Fulfillment Method**:
    - `Doorstep Delivery`: Unlocks delivery neighborhood dropdown and address fields.
    - `Store Pickup`: Delivery fee automatically becomes `GHS 0.00`.
  - **Dynamic Delivery Neighborhood & Fee Calculation**:
    - Customer selects from active neighborhoods (e.g., East Legon, Cantonments, Osu, Spintex, Tema).
    - As soon as the customer clicks or selects their neighborhood, the system looks up the vendor's custom fee for that specific zone (e.g., *East Legon = GHS 20.00*, *Tema = GHS 45.00*).
    - The grand total recalculates instantly in the summary box.
  - **Delivery Address & Landmarks**:
    - Street name, house/flat number, landmarks, or gate codes.

#### Step 5: Secure Payment (Paystack Gateway)
- Customer clicks **"Pay with Paystack"**:
  - The client submits a `POST /api/orders/` payload.
  - The backend verifies prices against the database (preventing client-side tampering) and generates a unique human-friendly order reference: `CP-YYYYMMDD-XXXX`.
  - Backend returns the authorized Paystack configuration (`public_key`, `amount_in_pesewas`, `reference`, `email`).
- Paystack inline popup opens seamlessly on desktop or mobile.
- Supported payment channels:
  - Mobile Money: MTN MoMo, Telecel Cash, AT Money (direct USSD push to phone).
  - Bank Cards: Visa, Mastercard (with 3D-Secure bank OTP).
- Customer approves payment on their handset.

#### Step 6: Instant Verification & Confirmation
- Paystack calls the frontend callback with payment response.
- Frontend calls `POST /api/orders/<ref>/verify/`:
  - Backend verifies directly with Paystack's REST API using the secret key.
  - Marks order `payment_status = "paid"` and `order_status = "Paid"`.
- Success Screen:
  - Animated confirmation checkmark.
  - Clear display of the **Order Reference** (`CP-20261115-4921`).
  - Button: **"Download Your Receipt"** (generates clean printable/PDF receipt via backend endpoint).
  - Button: **"Chat on WhatsApp"** (deep link to restaurant WhatsApp with order reference prefilled).

#### Step 7: Floating Assistant / Help Widget
- Omnipresent floating button at bottom-right corner.
- Offers instant automated answers on:
  - Today's menu and spice levels.
  - Delivery rates and operating hours.
  - Order inquiry guidance.

---

## 3. Admin Operations & Management Portal (`/manage-site`)

```mermaid
flowchart LR
    subgraph AdminAuth ["Admin Access"]
        Login["Admin Login Screen"] --> Verify{"Credentials Valid?"}
        Verify -- Yes --> Session["JWT / HMAC Session Token"]
        Verify -- No --> Error["Login Error Toast"]
    end

    subgraph Dashboard ["Admin Console Tabs"]
        Session --> Tab1["Dishes & Menu (CRUD)"]
        Session --> Tab2["Incoming Orders Pipeline"]
        Session --> Tab3["Delivery Places & Custom Prices"]
        Session --> Tab4["Store Settings & Emergency Pause"]
    end

    subgraph LiveStorefront ["Live Storefront Effect"]
        Tab1 --> S1["Dishes update on storefront in real time"]
        Tab2 --> S2["Order status tracked by kitchen & riders"]
        Tab3 --> S3["New delivery areas appear in customer checkout"]
        Tab4 --> S4["Kitchen paused/open banner updates live"]
    end
```

### Complete Admin Capabilities

#### 1. Authentication & Session Security
- Access path: `/manage-site`.
- Authenticates using Django superuser/staff credentials via `POST /api/auth/login/`.
- Issues a secure management token stored in session storage or HTTP-only cookies.
- Unauthorized requests to `/api/admin/*` or write endpoints return `401 Unauthorized` / `403 Forbidden`.
- Clear "Sign Out" button to terminate administrative privileges.

#### 2. Master Store Controls & Emergency Pause
- **Online Ordering Switch**:
  - One-click toggle between `Online Ordering Open` and `Online Ordering Paused`.
  - When closed, customers cannot add items or checkout; a custom alert banner renders at the top of the storefront.
- **Custom Closed Banner Message**:
  - Rich text or message input (e.g., *"Kitchen is resting for lunch prep. Taking dinner orders from 4:30 PM."*).
- **Fulfillment Toggles**:
  - Checkbox: `Enable Doorstep Delivery`
  - Checkbox: `Enable Store Pickup`
- **Business Profile Editor**:
  - Vendor Name: *"Chilies & Pepperoni"*
  - Tagline: *"Spicy Noodles, Loaded Fried Rice & Party Jollof"*
  - Operating Hours: *"Mon – Sun: 11:00 AM – 10:30 PM"*
  - Physical Location: *"Plot 22, Ring Road Central, Accra, Ghana"*
  - Phone Number & WhatsApp Order Helpline.

#### 3. Food Catalog Management (Dishes & Sides)
- **Add New Food Item**:
  - Name (e.g., *"Pepperoni Crunch Stir-Fry Noodles"*).
  - Category (dropdown or custom: *Stir-Fry Noodles*, *Jollof Bowls*, *Fried Rice*, *Sauces & Sides*, *Proteins*, *Drinks*).
  - Portion / Pack Size (e.g., *"Regular Box"*, *"Mega Tray"*, *"Pack of 4"*).
  - Price in GHS (e.g., `55.00`).
  - Promotional Badge (e.g., *"Chef's Pick"*, *"Extra Spicy"*, *"New"*).
  - Description / Ingredients (e.g., *"Springy noodles tossed in habanero chili oil with beef pepperoni, shredded peppers, sweet corn, and spring onions"*).
  - **Dual Image Upload Engine**:
    - **Option A - Photo File Upload**: Drag-and-drop or file picker (JPEG, PNG, WebP) uploaded via `POST /api/uploads/food-image/`. Backend generates a unique timestamped filename, verifies MIME types, stores in `media/dishes/`, and assigns the path to the item.
    - **Option B - Direct Image URL**: Paste a CDN or cloud image URL.
- **Quick Availability Toggle**:
  - One-click button on each dish row: `Mark Sold Out` / `Mark Available`.
  - When marked "Sold Out", the customer cannot order the dish, but the item remains visible with a distinct sold-out badge so customers know it is normally offered.
- **Edit & Delete**:
  - Inline modal to edit dish pricing, description, photos, or badges.
  - Delete dish with modal confirmation and notification toast.

#### 4. Delivery Places & Custom Pricing Engine
- **Add New Delivery Zone**:
  - Zone Name input (e.g., *"East Legon"*, *"Airport Residential"*, *"Spintex - Manet"*, *"Tema Community 25"*).
  - Custom Delivery Fee (GHS) for that specific area (e.g., `GHS 20.00`, `GHS 40.00`).
  - "Add Place" button instantly appends to the delivery matrix.
- **Default / Fallback Delivery Fee**:
  - Base fee applied to any unlisted neighborhood (e.g., `GHS 25.00`).
- **Inline Price Adjustment**:
  - The admin can edit any delivery place's fee directly inside an input field in the table.
- **Remove Delivery Place**:
  - Single-click removal of delivery places no longer serviced.
- **Live Search / Filter**:
  - Filter box to quickly find and review pricing across 50+ delivery zones.

#### 5. Order Management & Kitchen Pipeline
- **Real-Time Order Monitoring**:
  - Order cards showing:
    - Order Reference (e.g., `CP-20261115-4921`).
    - Payment Status badge: `Paid via Paystack` (green) vs `Pending Payment` (orange).
    - Fulfillment Type: `Delivery` vs `Store Pickup`.
    - Customer Name, Phone number (clickable `tel:` link), and Email.
    - Delivery destination and delivery street address.
    - Timestamp of order placement.
- **Itemized Kitchen Slip**:
  - Quantity and dish name (e.g., `2x Pepperoni Crunch Stir-Fry Noodles`).
  - Line total.
  - **Customer Preparation Notes highlighted** (e.g., *Note: "Extra spicy please, add extra fork"*).
- **Order Status Transition Workflow**:
  - Kitchen staff or manager advances order state via dropdown:
    1. `Pending Payment`
    2. `Paid`
    3. `Preparing in Kitchen`
    4. `Ready for Pickup / Rider Dispatched`
    5. `Delivered / Completed`
    6. `Cancelled / Refunded`
- **Filtering & Search**:
  - Quick filter pills: `All`, `Paid Only`, `Preparing`, `In Transit`, `Delivered`.
  - Search input: Find orders by reference code, customer name, phone number, or delivery town.

#### 6. Toast Notification Feedback
- Built with `react-hot-toast` across all operations:
  - Sign-in / sign-out feedback.
  - Image upload progress indicator (`toast.loading` -> `toast.success`).
  - Dish added, updated, or marked sold-out.
  - Delivery place added or fee modified.
  - Order status change confirmed.
  - System or network error handling.

---

## 4. Database Schema (Neon PostgreSQL / Django Models)

```mermaid
erDiagram
    RestaurantSettings {
        int id PK
        string vendor_name
        string tagline
        boolean is_ordering_open
        string closed_reason
        string opening_hours
        string location_address
        string phone_number
        string whatsapp_number
        boolean delivery_enabled
        boolean pickup_enabled
        decimal delivery_fee_ghs
        json delivery_towns
        json delivery_town_fees
        string paystack_public_key
        datetime updated_at
    }

    FoodItem {
        int id PK
        string name
        string category
        text description
        decimal price_ghs
        boolean is_available
        string portion_size
        string badge
        text image_url
        datetime created_at
    }

    PromoBanner {
        int id PK
        string title
        text subtitle
        string badge_text
        string cta_label
        string action_type
        string action_target
        boolean is_active
        int sort_order
    }

    Order {
        int id PK
        string order_reference UK
        string name_input_mode
        string customer_full_name
        string customer_first_name
        string customer_middle_name
        string customer_last_name
        string customer_phone
        string customer_email
        string fulfillment_type
        string delivery_town
        text delivery_address
        decimal subtotal_ghs
        decimal delivery_fee_ghs
        decimal total_ghs
        string payment_status
        string paystack_reference
        datetime paystack_verified_at
        string order_status
        datetime created_at
    }

    OrderItem {
        int id PK
        int order_id FK
        int food_item_id FK
        string item_name
        string item_category
        decimal unit_price_ghs
        int quantity
        text item_note
        decimal line_total_ghs
    }

    Order ||--|{ OrderItem : contains
    FoodItem ||--o{ OrderItem : references
```

---

## 5. REST API Specifications

| Method | Endpoint | Access | Purpose | Payload Summary / Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/bootstrap/` | Public | Initial store load | Returns `{ settings, food_items, categories, delivery_places, promo_banners }` |
| `POST` | `/api/orders/` | Public | Create new order | In: customer info, fulfillment, town, address, items. Out: `{ order, paystack_config }` |
| `POST` | `/api/orders/<ref>/verify/` | Public | Verify Paystack payment | In: `{ reference, trxref }`. Out: `{ verified: true, order }` |
| `GET` | `/api/orders/<ref>/receipt/` | Public | Printable order receipt | Query param `?download=1`. Returns rendered HTML/PDF formatted receipt |
| `POST` | `/api/webhooks/paystack/` | Public / Gateway | Paystack webhook receiver | Validates `x-paystack-signature` HMAC-SHA512 and marks order paid |
| `POST` | `/api/auth/login/` | Public | Admin login | In: `{ username, password }`. Out: `{ token, user }` |
| `GET` | `/api/admin/orders/` | Admin | List all orders | Filter by status, query search. Returns list of full orders with items |
| `PATCH` | `/api/admin/orders/<ref>/` | Admin | Update order status | In: `{ order_status: "Preparing in Kitchen" }` |
| `POST` | `/api/food-items/` | Admin | Create food item | In: `{ name, category, price_ghs, portion_size, badge, image_url, description }` |
| `PATCH` | `/api/food-items/<id>/` | Admin | Update item / availability | In: `{ is_available: false, price_ghs: 60.00 }` |
| `DELETE` | `/api/food-items/<id>/` | Admin | Remove food item | Out: `{ success: true }` |
| `POST` | `/api/uploads/food-image/` | Admin | Upload item image file | Multipart form with `image` file. Out: `{ url: "/media/dishes/xxx.jpg" }` |
| `PATCH` | `/api/settings/` | Admin | Update store & delivery | In: `{ is_ordering_open, closed_reason, delivery_places, ... }` |
| `POST` | `/api/chat/` | Public | Food assistant FAQ | In: `{ message }`. Out: `{ reply }` with helpful menu/hours info |

---

## 6. Database Isolation & Dedicated Neon Setup

> [!IMPORTANT]
> **Complete Database Isolation**: The Chilies & Pepperoni project must use its own distinct, isolated Neon PostgreSQL database instance. It will **not** share any tables, records, users, or connections with the bakery demo database.

### How Isolation Works
1. **New Neon Project**:
   - Go to your Neon console ([console.neon.tech](https://console.neon.tech/)) and click **"Create Project"**.
   - Project Name: `chilies-pepperoni-prod`
   - Region: Select your closest region (e.g., `eu-central-1` Frankfurt or `us-east-1`).
   - PostgreSQL Version: `16` or `17` (default).
2. **Unique Connection String**:
   - Neon will generate a completely separate, unique connection string:
     ```bash
     DATABASE_URL=postgresql://neondb_owner:<new-password>@ep-<new-endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require
     ```
3. **Dedicated Environment Variables in Render**:
   - In Render, create a **new Web Service** for the `chilies-pepperoni` backend repo.
   - In that new service's **Environment** tab, set:
     ```ini
     DEBUG=False
     SECRET_KEY=<generate-new-random-50-character-secret>
     DATABASE_URL=postgresql://neondb_owner:<new-password>@ep-<new-endpoint>-pooler.<region>.aws.neon.tech/neondb?sslmode=require
     ALLOWED_HOSTS=.onrender.com,localhost,127.0.0.1
     CSRF_TRUSTED_ORIGINS=https://*.onrender.com,https://<your-chilies-vercel-domain>.vercel.app
     PAYSTACK_PUBLIC_KEY=pk_test_... (or pk_live_...)
     PAYSTACK_SECRET_KEY=sk_test_... (or sk_live_...)
     ```
4. **Independent Migrations**:
   - When the new Render service builds and runs `python manage.py migrate`, all tables (`food_items`, `orders`, `restaurant_settings`, etc.) are created cleanly from scratch inside the new Neon database.
   - The bakery database remains completely untouched.

---

## 7. Implementation Checklist for "Chilies & Pepperoni"

### Phase 1: Environment & Database Setup
- [ ] Initialize Git repository for `chilies-pepperoni`.
- [ ] Create serverless PostgreSQL instance on **Neon** (`chilies-pepperoni-prod`).
- [ ] Configure `backend/settings.py` with `dj_database_url`, `psycopg` (v3), WhiteNoise, and CORS headers.
- [ ] Create `RestaurantSettings`, `FoodItem`, `Order`, `OrderItem`, and `PromoBanner` models.
- [ ] Write seed script with initial dishes:
  - *Stir-Fry Noodles*: Pepperoni Supreme Noodles, Chili Shredded Beef Noodles, Chicken & Veggie Noodles.
  - *Jollof Bowls*: Smoky Party Jollof with Grilled Peppered Chicken, Pepperoni Jollof Bowl, Tilapia Jollof.
  - *Fried Rice*: Special Fried Rice with Shredded Beef & Sausage, Shrimp Fried Rice.
  - *Sauces & Sides*: Spicy Pepper Sauce, Habanero Gravy, Kelewele (Spiced Fried Plantain), Spring Rolls.
  - *Drinks*: Hibiscus Zobo, Fresh Passion Juice, Soft Drinks.
  - Default Accra delivery zones (East Legon, Cantonments, Osu, Dzorwulu, Spintex, etc.) with custom fees.

### Phase 2: Backend Business Logic & API
- [ ] Implement `api/bootstrap/` endpoint aggregating settings, dishes, categories, and delivery places.
- [ ] Implement secure order creation with database price validation (preventing tampered client prices).
- [ ] Configure Paystack client integration (initiating transactions, verifying via REST API, handling webhooks).
- [ ] Build image upload endpoint (`/api/uploads/food-image/`) with size and extension validation.
- [ ] Build admin CRUD views with permission guards (`IsAdminUser` / token verification).
- [ ] Implement receipt generator endpoint (`/api/orders/<ref>/receipt/`).

### Phase 3: Frontend Storefront Development
- [ ] Setup React (Vite) frontend with mobile-first CSS architecture.
- [ ] Develop `SiteHeader`: dynamic brand name, live order open/closed pill, bag toggle button.
- [ ] Develop `HeroSection`: dynamic headline, appetizing photography, call to order.
- [ ] Develop `FoodCatalog`:
  - Category tabs (`All`, `Noodles`, `Jollof`, `Fried Rice`, `Sides & Sauces`, `Drinks`).
  - Search bar with instant real-time filtering.
  - Food item cards with portion size, badge, availability pill, and quantity selectors.
- [ ] Develop `CartDrawer`:
  - Slide-out sheet with backdrop blur.
  - Line items with dish photo, item note input, quantity controls, and delete.
  - Running subtotal and dynamic delivery fee preview.
- [ ] Develop `CheckoutDialog`:
  - Full vs Split customer name inputs with proper HTML serialization.
  - Phone number and email validation.
  - Fulfillment switch (`Delivery` vs `Pickup`).
  - Dynamic delivery neighborhood dropdown with instant fee recalculation.
  - Delivery address input.
  - Paystack inline trigger and error feedback.
- [ ] Develop `HelpWidget`:
  - Floating corner chat button answering questions about menu, spice levels, and locations.

### Phase 4: Frontend Admin Portal Development
- [ ] Develop `ManageSitePage` accessible at `/manage-site`:
  - Secure login view with password authentication.
  - SaaS sidebar layout with quick store status indicators.
- [ ] **Tab 1: Dishes & Menu**:
  - Food item creator with photo upload dropzone and direct URL input.
  - Availability toggle (`Mark Sold Out` / `Mark Available`).
  - Edit and delete controls.
- [ ] **Tab 2: Orders Pipeline**:
  - Live order cards with customer details, notes, and delivery destination.
  - Order status dropdown (`Pending` -> `Paid` -> `Preparing` -> `Out for Delivery` -> `Delivered`).
- [ ] **Tab 3: Delivery Places & Custom Fees**:
  - Add neighborhood name and specific fee.
  - Inline fee editor.
  - Search/filter through active delivery zones.
- [ ] **Tab 4: Business Settings**:
  - Store open/closed master switch and closed banner message.
  - Restaurant contact, WhatsApp number, hours, and default fee.
- [ ] Global `react-hot-toast` integration across all administrative actions.

### Phase 5: Production Deployment & Verification
- [ ] Run backend tests (`manage.py test`) verifying order creation, payment verification, and permissions.
- [ ] Run production security audit (`manage.py check --deploy`) with `DEBUG=False` and 50+ character `SECRET_KEY`.
- [ ] Configure Render web service with `build.sh` (`collectstatic`, `migrate`, `gunicorn`).
- [ ] Configure Vercel frontend deployment with SPA fallback rewrites in `vercel.json`.
- [ ] Configure Paystack Live API keys and webhook endpoint URL.
- [ ] Perform end-to-end test: customer order -> Paystack payment -> Admin dashboard receipt -> status transition.
