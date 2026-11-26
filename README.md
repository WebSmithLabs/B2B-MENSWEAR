# B2B MENS WEAR – Modern Luxury Men's Fashion E-Commerce Website

A complete, modern, premium, fully responsive e-commerce web platform engineered for **B2B MENS WEAR**, an elite men's fashion and clothing brand.

---

## 💎 Brand Identity & Visual Aesthetics
- **Brand Name**: B2B MENS WEAR
- **Styling Architecture**: Luxury, Minimalist, Architectural, High Fashion
- **Color Palette**:
  - **White (`#FFFFFF`, `#FAFAFA`)**: Pristine, clean background creating maximum focus on garments.
  - **Black (`#111111`, `#0A0A0A`)**: Bold typography, structural navigation, and opulent footer.
  - **Red (`#E50914`, `#C7000B`)**: High-impact CTA buttons, sales badges, flash deals, and interactive accents.

---

## 🚀 Key Pages Built

| Page | URL Path | Description & Features |
|---|---|---|
| **1. Home** | `/` | Luxury hero carousel with fashion photography, countdown offer timer, featured categories, New Arrivals, Best Sellers, Brand Craftsmanship spotlight, verified gentleman reviews, privilege club newsletter. |
| **2. Shop Catalog** | `/shop` | Filterable clothing catalog with live text search, category tabs, price range slider, size selector, color swatches, sorting (Price, Rating, Newest), and quick view overlay. |
| **3. Categories** | `/categories` | Dedicated showcase of all 10 departments with curated editorial photography, item counts, and quick filter links. |
| **4. Product Details** | `/shop/[slug]` & `/product/[slug]` | Multi-image gallery with thumbnail switcher, price savings badge, textile composition, size selector, color swatches, interactive Size Chart modal, pincode delivery checker, Add to Cart, Buy Now, customer reviews submission, related recommendations. |
| **5. Shopping Cart** | `/cart` | Dynamic cart with item counter, size & color details, quantity controls, coupon promo code validator (`B2BFIRST15`, `MENFASHION20`, `FLAT500`), free shipping progress bar, item removals, price breakdown. |
| **6. Checkout** | `/checkout` | Delivery information form, shipping speed selection (Standard Express vs Priority 24-48 hrs), payment methods (Razorpay suite, Direct UPI Instant QR, Cash on Delivery COD), confetti celebration, order confirmation receipt. |
| **7. About Us** | `/about` | Brand heritage, mission & vision, atelier craftsmanship, ethical manufacturing, 100% natural certified fabrics guarantee, brand statistics. |
| **8. Contact Us** | `/contact` | Concierge message form, WhatsApp VIP chat link, phone and email support, flagship showroom hours, interactive Google Maps location preview, FAQ accordion. |
| **9. My Account** | `/account` | Gentleman authentication (Login & Registration), order history with live DTDC tracking stepper, saved wishlist items with quick move-to-cart, saved delivery addresses manager. |
| **10. Admin Dashboard** | `/admin` | Complete management panel: sales revenue & order analytics, weekly revenue chart, product CRUD (Add, Edit, Delete garments), category manager, order status changer, discount coupons generator, hero banners manager. |

---

## 👔 The 10 Shopping Departments
1. **Men's T-Shirts** (100% American Long-Staple Supima Cotton)
2. **Shirts** (Egyptian Giza Oxford button-downs & lightweight linen)
3. **Casual Wear** (Mercerized knit resort polos, utility overshirts)
4. **Formal Wear** (Super 130s Merino Italian-cut blazers, floating canvas suits)
5. **Jeans** (14.5oz Okayama Kurabo selvedge denim with red ID ticker)
6. **Trousers** (Double-pleated sartorial wool trousers with side adjusters)
7. **Hoodies** (480 GSM structural organic cotton terry)
8. **Jackets** (Full-grain lambskin leather biker jackets, technical bombers)
9. **Traditional Wear** (Raw Matka silk bandhgalas, handcrafted chikankari kurtas)
10. **Accessories** (English bridle leather belts, brass cufflinks, silk ties)

---

## 🛠️ Technology Stack
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Animations & Effects**: Canvas Confetti, Tailwind keyframe animations
- **Backend & Database**: Supabase (PostgreSQL schema included in `supabase/schema.sql`)
- **Persistence**: Smart dual-layer architecture (Supabase API ready + resilient local state synchronization)

---

## 💳 Working Coupon Codes Pre-Configured
- `B2BFIRST15`: 15% OFF your first order (min spend ₹999)
- `MENFASHION20`: 20% OFF luxury menswear orders above ₹2,999
- `FLAT500`: Instant ₹500 discount on orders above ₹2,499
- `FREESHIP`: Complimentary express delivery on any order value

---

## 📦 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Local Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to experience the live store.

### 3. Production Build
```bash
npm run build
npm start
```

### 4. Supabase Setup (Optional)
If you wish to connect directly to an external Supabase instance:
1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Run the SQL script located at `supabase/schema.sql` in the Supabase SQL Editor.
3. Add your environment variables in `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```
Even without external credentials configured, the store functions immediately out of the box with realistic dynamic data, full cart persistence, checkout, wishlist, and admin controls.
