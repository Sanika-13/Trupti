# Trupti - MERN Surplus Food Rescue Platform

Trupti is a MERN (MongoDB, Express.js, React, Node.js) surplus food rescue platform that connects food donors with volunteers/NGOs to reduce food waste and support communities in need. The platform enables food donation, pickup coordination, and impact tracking with AI-powered food detection and real-time metrics.

## Features and Functionality

- **Gemini AI Food Detection:** Automated analysis of food photos to suggest title and category (e.g., "Veg Pulao" → "Veg").
- **OpenStreetMap GPS Auto-fill:** Location-based auto-fill for city and area using reverse geocoding.
- **CO2 Impact Metrics:** Real-time tracking of meals rescued, food waste saved, and CO2 emissions prevented.
- **TR-D-/TR-V- QR Certificates:** Digital certificates for donors (`TR-D-`) and volunteers (`TR-V-`).
- **Live Expiry Countdowns:** Real-time countdown showing time remaining for food availability.
- **Priority Sorting:** Listings sorted by proximity and urgency.
- **Pickup PIN:** 4-digit secure PIN system for verified pickup coordination.
- **Two-Way Rating System:** Post-delivery ratings between donors and volunteers to build trust.
- **Notification System:** Alerts for expiring food, claims, pickups, and ratings.

## Technologies Used

- **Frontend:** React 18, Vite, Leaflet, Lucide React, qrcode.react, Axios
- **Backend:** Node.js, Express.js, MongoDB, Mongoose, JWT, bcryptjs
- **AI Integration:** `@google/generative-ai` (Gemini API)
- **Utilities:**
  - `distance.js` (Haversine formula for GPS distance calculation)
  - `upload.js` (Multer with file validation)
  - `auth.js` (JWT-based authentication middleware)
- **Environment:** `.env` configuration with placeholders for `MONGO_URI`, `JWT_SECRET`, and `GEMINI_API_KEY`

## Application Architecture

- **Backend:** MVC architecture with clear separation of concerns
  - **Models:** User, FoodListing
  - **Controllers:** AuthController, ListingController
  - **Middleware:** `auth.js` (JWT protection), `upload.js` (file validation)
  - **Routes:** `authRoutes.js`, `listingRoutes.js`
- **Frontend:** React component-based architecture with:
  - Context API for state management
  - React Router for navigation
  - Custom hooks for API interactions
  - Reusable components for cards, forms, and modals

## Setup and Installation Instructions

1. Clone the repository:

   ```bash
   git clone [https://github.com/Sanika-13/Trupti.git](https://github.com/Sanika-13/Trupti.git)
   cd Trupti
   ```

2. Install dependencies:

   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

3. Create `.env` files in both directories with placeholder values:

   **Backend (`.env`):**

   ```env
   MONGO_URI=mongodb://localhost:27017/trupti
   JWT_SECRET=your_jwt_secret
   GEMINI_API_KEY=your_gemini_api_key
   PORT=5000
   ```

   **Frontend (`.env`):**

   ```env
   VITE_API_URL=http://localhost:5000/api
   ```

4. Start your local MongoDB server (or provide a MongoDB Atlas URI in `MONGO_URI`).

## Instructions to Run the Application

1. Ensure MongoDB is running.
2. Start the backend server:
   ```bash
   cd backend && npm run dev
   ```
3. Start the frontend dev server:
   ```bash
   cd frontend && npm run dev
   ```
4. Access the application at `http://localhost:5173`.
5. Register as a Donor or Volunteer to test the full food rescue workflow.

## Screenshots

### Home Page

![Home Page](./screenshots/Home.jpeg)

### Donor Dashboard & Post Surplus Food

![Donor Dashboard](./screenshots/Donor%20Dashboard.jpeg)

### AI Food Photo Analysis

![AI Food Analysis](./screenshots/Ai%20analysis.jpeg)

### Volunteer Dashboard & Claiming

![Volunteer Dashboard](./screenshots/Volunteer%20dashboard.png)

## AI Development Experience

Code0 (`frigga.code0`) was used inside VS Code (powered by OpenRouter free-tier models) to audit the Trupti codebase, identify security and validation gaps, and streamline documentation. The agent-assisted workflow helped pinpoint issues quickly across backend routes, controllers, and frontend components before manual verification and testing.

### Specific Tasks Where Code0 Was Used

#### 1. Architecture & Security Review

- **How Code0 helped:** Analyzed the backend and frontend structure to spot missing input validations, state-logic gaps, and security risks.
- **Independent verification:** Reviewed each flagged item directly against the codebase and tested edge cases in the UI (such as entering `0` and `-5` servings in the food listing form).
- **Final outcome:** Identified missing date validation (`bestBefore`/`cookedAt`), lack of positive-number validation for servings/quantity, missing `claimedBy` check in `markDelivered`, `err.stack` exposure in error responses, and an unlimited `newInCity` query.

#### 2. Backend Validation & Data Integrity Fixes

- **Invalid Date check:** Added validation in `createListing` to reject invalid `cookedAt` and `bestBefore` dates.
- **Positive servings/quantity:** Enforced `servings > 0` and non-empty `quantity` checks (verified manually in the UI by confirming `0` and `-5` are blocked).
- **`markDelivered` `claimedBy` check:** Added a check requiring a listing to have a `claimedBy` volunteer before it can be marked as Delivered.
- **`newInCity` `.limit(10)`:** Limited query results to prevent unnecessary database load.
- **Hiding `err.stack`:** Updated the global error handler to hide stack traces when `NODE_ENV === 'production'`.
- **Final outcome:** All 5 fixes were applied and verified via manual UI and backend flow testing without breaking existing APIs.

#### 3. Frontend Countdown & Edge-Case Check

- **How Code0 helped:** Inspected countdown timer logic and notification handling in the dashboards.
- **Independent verification:** Checked live countdown updates on posted food listings and confirmed UI stability.
- **Final outcome:** Ensured reliable expiry countdown displays and clean dashboard rendering.

#### 4. README Documentation Generation

- **How Code0 helped:** Extracted project structure, stack details, and feature highlights directly from the repository to draft the initial README.
- **Independent verification:** Manually reviewed and edited the README to fix the dev server port (`5173`), ensure all testing claims accurately reflect manual verification, and match the screenshot paths.
- **Final outcome:** Clean, accurate documentation covering setup, architecture, Code0 usage, and known limitations.

## Known Limitations & Future Improvements

1. **Rate limiting on auth endpoints:** `/register` and `/login` do not yet have rate limiting (planned with `express-rate-limit`).
2. **Strict CORS allowlist:** Currently open to all origins; planned to restrict to specific deployed frontend origins.
3. **File upload validation:** Additional server-side checks for file size limits and MIME types can be strengthened further.
4. **Startup environment variable checks:** Missing startup validation for required `.env` variables (`MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`).
