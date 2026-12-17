# CareNSafe – E-Commerce Website

## 1. Project Overview

CareNSafe is a responsive e-commerce website where customers can browse, search, customize, and purchase products.

The website should provide a simple shopping experience, secure authentication, product customization, online payments, order tracking, and customer reviews.

The design should follow the supplied desktop and mobile reference image.

## 2. Technology Stack

### Frontend
- React.js
- HTML5
- CSS3
- JavaScript

### Backend
- Node.js
- Express.js

### Database
- MongoDB

### Payment Gateway
- Razorpay

## 3. Website Design and Layout

The website must be fully responsive, from small mobile screens to large desktop screens.

The design should include:

- Clean and modern interface.
- Consistent colours, typography, and spacing.
- Product cards with clear product images and details.
- Easy-to-use navigation.
- Responsive product layouts.
- Clear shopping and checkout process.

## 4. Navigation Bar

Build the navigation bar using **one reusable React `Navbar` component** for both desktop and mobile devices.

Do not create separate desktop and mobile navbar components.

Use CSS media queries and responsive breakpoints to adapt the same component to different screen sizes.

### Desktop Navigation

Display the following in a single horizontal navigation bar:

- CareNSafe logo.
- Home.
- Products dropdown.
- About.
- Why CareNSafe?
- FAQs.
- Contact.
- Search icon.
- Profile icon.
- Shopping cart icon with cart item count.

The Products dropdown should include:

- Value Packs.
- Family Pack.
- Single Packs.

### Mobile Navigation

On mobile screens:

- Display the logo on the left.
- Keep search, profile, and cart icons visible.
- Display a hamburger menu.
- Show the navigation links when the hamburger menu is opened.
- Close the menu after a navigation link is selected.

Use React state to manage the hamburger menu's open and closed state.

The search, profile, and cart functionality must remain consistent across screen sizes.

## 5. Free Shipping Announcement Bar

Display a purple announcement bar directly below the navbar.

Include:

- Delivery truck icon.
- Free shipping above ₹390.
- Shield icon.
- Trusted by millions.

The announcement bar must also be responsive.

## 6. Homepage Sections

### 6.1 Hero Section

Create a hero section following the reference image.

Main heading:

"Designed for Comfort. Crafted with Pure Cotton."

Include:

- Supporting description.
- Product or lifestyle image.
- Explore Products button.
- Responsive layout.

### 6.2 Benefits Section

Display the main benefits of CareNSafe:

- Free Shipping above ₹390.
- Trusted Quality – 100% Safe & Reliable.
- Pure Cotton – Gentle on Skin.
- Dedicated Customer Support.

### 6.3 Value Packs Section

Display the available Value Pack products.

Product information should come from the Google Sheets catalogue and be stored or synchronized with the MongoDB product database.

Each product card should display:

- Product image.
- Product name.
- Available variants or sizes.
- Price.
- Customer rating out of 5 stars.
- Add to Cart button.
- Buy Now button.

Do not display a "Shop Value Packs" button.

Do not invent product names, prices, or product specifications. Use the actual catalogue information.

### 6.4 Family Pack Section

The Family Pack must contain exactly **40 pads**.

Customers must be able to customize how the 40 pads are distributed among these sizes:

- L
- XL
- XXL

#### Customization Rules

1. Customers must select at least two different sizes.
2. Each selected size must have a minimum quantity of 10 pads.
3. Quantities must be in multiples of 10.
4. The total quantity must always equal exactly 40 pads.
5. Customers cannot select all 40 pads in only one size.

#### Valid Examples

| L | XL | XXL | Total |
|---:|---:|---:|---:|
| 30 | 10 | 0 | 40 |
| 20 | 20 | 0 | 40 |
| 10 | 30 | 0 | 40 |
| 30 | 0 | 10 | 40 |
| 20 | 0 | 20 | 40 |
| 10 | 0 | 30 | 40 |
| 0 | 30 | 10 | 40 |
| 0 | 20 | 20 | 40 |
| 0 | 10 | 30 | 40 |
| 20 | 10 | 10 | 40 |
| 10 | 20 | 10 | 40 |
| 10 | 10 | 20 | 40 |

#### Invalid Examples

- L40, XL0, XXL0.
- L0, XL40, XXL0.
- L0, XL0, XXL40.
- Any combination that does not total exactly 40.
- Any selected size with fewer than 10 pads.
- Selecting only one size.

Display the selected size distribution clearly before adding the product to the cart.

Example:

Family Pack – 40 Pads

- L: 20
- XL: 10
- XXL: 10

The selected distribution must be saved with the cart item and preserved through checkout, order confirmation, and order history.

Implement validation on both the frontend and backend.

The Family Pack is one product with a fixed quantity of 40 pads. The size distribution is an attribute of that product, not separate products.

### 6.5 Single Packs Section

Display the available Single Pack products.

Each product card should include:

- Product image.
- Product name.
- Available sizes.
- Price.
- Customer rating out of 5 stars.
- Add to Cart button.
- Buy Now button.

### 6.6 Customer Testimonials

Display selected customer testimonials to build trust.

Only display genuine customer feedback. Product reviews should follow the verified-purchase rules described in the Customer Reviews section.

### 6.7 Footer

Include:

- About CareNSafe.
- Quick Links.
- Why CareNSafe?
- FAQs.
- Contact information.
- Customer Support.
- Privacy Policy.
- Terms and Conditions.

Include a newsletter subscription section if required.

**Important:** Do not include a Combo Packs or Combo Products section anywhere on the website.

## 7. Product Details Page

Each product should have its own details page.

Display:

- Product images.
- Product name.
- Product description.
- Price.
- Available sizes or variants.
- Customer rating out of 5 stars.
- Customer reviews.
- Add to Cart.
- Buy Now.

For the Family Pack, display the 40-pad size customization interface.

Customers should be able to view product information and select their preferred options without creating an account.

## 8. Customer Authentication – Guest Shopping

Customers must not be forced to log in or sign up when they first enter the website.

Allow guest customers to:

- Browse products.
- Search products.
- View product details.
- Select sizes and variants.
- Customize the Family Pack.
- Add products to the cart.
- Edit or remove cart items.
- View their cart.

### When Authentication Is Required

Ask customers to log in or sign up only when they:

1. Click Buy Now.
2. Proceed to checkout from the shopping cart.

### Existing Customers

Allow existing customers to log in using their registered credentials.

### New Customers

Provide a sign-up form containing:

- Full name.
- Email address.
- Phone number.
- Password.

After successful authentication, redirect the customer to checkout.

Preserve the guest cart and all Family Pack size customizations during authentication.

Merge the guest cart with the customer's account cart after login.

## 9. Customer Address Management

Address collection should happen only when necessary.

During the first checkout after authentication:

1. Check whether the customer already has a saved address.
2. If no address exists, display the address form.
3. Save the address to the customer's account.
4. Continue to checkout.

For future purchases, retrieve the saved address automatically.

Customers should be able to:

- View their saved address.
- Edit their address.
- Add another address.
- Select an address during checkout.

### Address Fields

- Full name.
- Phone number.
- House/building name.
- Street/locality.
- City/town.
- District.
- State.
- PIN code.
- Landmark (optional).

## 10. Shopping Cart and Checkout

The cart should display:

- Product image.
- Product name.
- Selected size or variant.
- Quantity.
- Price.
- Family Pack size distribution, when applicable.
- Subtotal.
- Total amount.
- Remove item option.
- Edit item option.

For Family Pack orders, display the selected size distribution clearly.

Example:

Family Pack – 40 Pads

L: 20 | XL: 10 | XXL: 10

The checkout process:

1. Customer proceeds from Buy Now or Cart.
2. Authentication is requested if the customer is not logged in.
3. Retrieve or collect the delivery address.
4. Display the final order summary.
5. Customer proceeds to Razorpay payment.
6. Verify the payment on the backend.
7. Create and confirm the order after successful verification.

## 11. Razorpay Payment Integration

Integrate Razorpay for online payments.

Required payment flow:

1. Backend creates a Razorpay order.
2. Frontend opens the Razorpay checkout.
3. Customer completes payment.
4. Backend verifies the payment signature.
5. Update the payment and order status.
6. Display the order confirmation.

Security requirements:

- Keep Razorpay secret keys on the backend.
- Never expose secret credentials in frontend code.
- Never trust only the frontend payment success callback.
- Verify payment details on the server.
- Implement Razorpay webhooks for asynchronous payment updates.

## 12. Order Management and Tracking

Customers should be able to view their order history through their profile.

Display:

- Order ID.
- Order date.
- Purchased products.
- Selected sizes or variants.
- Family Pack size distribution.
- Total amount.
- Payment status.
- Order status.
- Tracking information, when available.

Possible order statuses:

- Order Placed.
- Confirmed.
- Processing.
- Shipped.
- Out for Delivery.
- Delivered.
- Cancelled.

Customers should be able to open an order and view its details and tracking updates.

## 13. Customer Reviews and Ratings

Implement a customer review system for products.

### 5-Star Rating System

Display product ratings on a scale of **1 to 5 stars**.

Customers who have purchased a product and whose order is verified must be the only customers allowed to submit a review for that product.

Do not allow guest users or customers who have not purchased the product to post reviews.

### Review Submission

A verified customer should be able to:

- Select a rating from 1 to 5 stars.
- Write a review about the product.
- Upload photographs of the actual product they purchased.
- Submit the review.

### Product Review Display

Display approved customer reviews on the relevant product details page.

Each review should show:

- Customer name or approved display name.
- 1–5 star rating.
- Review text.
- Uploaded product photographs.
- Review date.
- Verified Purchase label.

### Review Validation and Security

- Check that the customer is authenticated.
- Verify that the customer has actually purchased the product.
- Confirm that the order belongs to the logged-in customer.
- Confirm that the order is in an eligible status, such as Delivered.
- Ensure the review is associated with the correct product and order.
- Prevent customers from submitting reviews for products they have not purchased.
- Prevent duplicate reviews for the same purchase unless an edit or update is explicitly supported.
- Validate uploaded image file types and sizes.
- Store uploaded images using a suitable image-storage service and save their URLs in MongoDB.
- Allow administrators to moderate inappropriate reviews and images.

The frontend must not be trusted to determine whether a purchase is verified. All purchase verification must happen on the backend.

### Average Product Rating

Calculate the average rating using eligible approved reviews.

Display the average rating and total number of reviews on product cards and product detail pages.

Example:

★★★★★ 4.8/5 (120 Reviews)

Do not hardcode ratings. Calculate them from the stored customer reviews.

## 14. Backend and Database Structure

Use MongoDB to store the website data.

Suggested collections:

### Users
- Full name.
- Email.
- Phone number.
- Password hash.
- Account creation date.

### Products
- Product name.
- Description.
- Product images.
- Available sizes.
- Price.
- Category.
- Stock quantity.
- Active status.

### Addresses
- User ID.
- Full name.
- Phone number.
- House/building name.
- Street/locality.
- City/town.
- District.
- State.
- PIN code.
- Landmark.
- Default address status.

### Carts
- User ID, where applicable.
- Product ID.
- Quantity.
- Selected variant or size.
- Family Pack size distribution.
- Price snapshot.

### Orders
- User ID.
- Order ID.
- Products purchased.
- Quantity.
- Selected variants.
- Family Pack size distribution.
- Delivery address snapshot.
- Total amount.
- Payment status.
- Order status.
- Tracking details.
- Order date.

### Payments
- Order ID.
- Razorpay order ID.
- Razorpay payment ID.
- Payment amount.
- Payment status.
- Verification details.

### Reviews
- User ID.
- Product ID.
- Order ID.
- Rating (1–5).
- Review text.
- Uploaded image URLs.
- Verified purchase status.
- Moderation status.
- Review date.

Enforce review eligibility and ownership checks on the backend.

## 15. Responsive Design Requirements

The entire website must work properly on:

- Small mobile screens (320–375px).
- Standard mobile screens (376–480px).
- Large mobile screens (481–767px).
- Tablets (768–1023px).
- Laptops (1024–1439px).
- Large desktops (1440px and above).

Every section must adapt to the screen size:

- Navigation bar.
- Announcement bar.
- Hero section.
- Benefits section.
- Value Packs.
- Family Pack customizer.
- Single Packs.
- Customer testimonials.
- Customer reviews.
- Footer.
- About page.
- Why CareNSafe page.
- FAQs.
- Contact page.
- Product details.
- Cart.
- Authentication.
- Checkout.
- Order history and tracking.

On desktop, use the available screen width with a sensible maximum content width and balanced spacing.

On mobile, use a single-column or appropriately stacked layout with touch-friendly controls.

Avoid horizontal scrolling and overflowing content.

## 16. Important Development Requirements

- Use reusable React components wherever possible.
- Use one reusable Navbar component for desktop and mobile.
- Use CSS breakpoints to handle responsive layouts.
- Keep frontend and backend code organized.
- Use environment variables for sensitive configuration.
- Validate important data on both frontend and backend.
- Protect customer information.
- Hash passwords securely.
- Preserve cart information during authentication.
- Store Family Pack size distribution throughout the complete order process.
- Verify purchases before allowing product reviews.
- Calculate product ratings from approved reviews.
- Support customer photo uploads in reviews.
- Do not include a Combo Packs section.
- Do not invent product catalogue details or ratings.

## 17. Project Goal

The goal is to build a complete, secure, responsive CareNSafe e-commerce website that provides:

- Easy product discovery.
- Guest shopping.
- Secure customer authentication.
- Customizable Family Packs.
- Reliable shopping cart and checkout.
- Secure Razorpay payments.
- Customer address management.
- Order history and tracking.
- Verified-purchase-only product reviews.
- Customer-uploaded product photographs.
- Dynamic 5-star product ratings.

The final website should provide a consistent and user-friendly experience on both desktop and mobile devices.