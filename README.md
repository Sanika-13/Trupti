# Trupti - MERN Surplus Food Rescue Platform

## Project name and description
Trupti is a MERN (MongoDB, Express.js, React, Node.js) surplus food rescue platform that connects food donors with volunteers/NGOs to reduce food waste and support communities in need. The platform enables food donation, pickup coordination, and impact tracking with AI-powered food detection and real-time metrics.

## Features and functionality
- **Gemini AI Food Detection**: Automated analysis of food photos to suggest title/category (e.g., "Veg Pulao" → "Veg")
- **OpenStreetMap GPS Auto-fill**: Location-based auto-fill for city/area using reverse geocoding
- **CO2 Impact Metrics**: Real-time tracking of meals rescued and environmental impact
- **TR-D-/TR-V- QR Certificates**: Digital certificates for donors (TR-D) and volunteers (TR-V)
- **Live Expiry Countdowns**: Real-time countdown showing time remaining for food availability
- **Priority Sorting**: Listings sorted by proximity and urgency
- **Pickup PIN**: 4-digit secure PIN system for verified pickup coordination
- **Two-Way Rating System**: Post-delivery ratings between donors and volunteers to build trust
- **Notification System**: Email-style alerts for expiring food, claims, pickups, and ratings

## Technologies used
- **Frontend**: React 18, Vite, Leaflet, Lucide React, qrcode.react, axios
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JWT, bcryptjs
- **AI Integration**: @google/generative-ai (Gemini API)
- **Utilities**: 
  - `distance.js` (Haversine formula for GPS distance calculation)
  - `upload.js` (Multer with file validation)
  - `auth.js` (JWT-based authentication middleware)
- **Environment**: .env configuration with placeholders for MONGO_URI, JWT_SECRET, GEMINI_API_KEY

## Application architecture
- **Backend**: MVC architecture with clear separation of concerns
  - Models: User, FoodListing
  - Controllers: AuthController, ListingController
  - Middleware: auth.js (JWT protection), upload.js (file validation)
  - Routes: authRoutes.js, listingRoutes.js
- **Frontend**: React component-based architecture with:
  - Context API for state management
  - React Router for navigation
  - Custom hooks for API interactions
  - Reusable components for cards, forms, and modals

## Setup and installation instructions
1. Clone the repository
2. Install dependencies:
   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```
3. Create `.env` files in both directories with placeholder values:
   - Backend `.env`:
     ```
     MONGO_URI=mongodb://localhost:27017/trupti
     JWT_SECRET=your_jwt_secret
     PORT=5000
     ```
   - Frontend `.env`:
     ```
     VITE_API_URL=http://localhost:5000/api
     ```
4. Start MongoDB server
5. Run backend:
   ```bash
   cd backend && npm run dev
   ```
6. Run frontend:
   ```bash
   cd frontend && npm run dev
   ```

## Instructions to run the application
1. Ensure MongoDB is running
2. Start backend server: `npm run dev` in backend directory
3. Start frontend dev server: `npm run dev` in frontend directory
4. Access application at http://localhost:3000
5. Use default credentials for testing (register as donor/volunteer)

## Screenshots or demonstration
![Home Page](screenshots/home.png)
![Listing Creation](screenshots/listing-creation.png)
![AI Analysis](screenshots/ai-analysis.png)
![Dashboard](screenshots/dashboard.png)
> *Placeholder images available in ./screenshots/ directory*

## AI Development Experience
Code0 (frigga.code0) was instrumental in accelerating development by providing rapid access to organization-wide codebase context. Through strategic use of code0 tools, we identified architectural gaps, implemented critical fixes, and verified functionality across the MERN stack. The agent-assisted workflow enabled efficient debugging, reduced manual code search time, and ensured consistent implementation of security and validation standards.

## 3–5 specific tasks where Code0 was used

### 1. Architecture & Security Review
- **How Code0 helped**: Used `code0__get_repo_overview` and `code0__read_file` to analyze backend structure, identify missing validations, and spot security risks
- **Independent verification**: Tested 0 and -5 servings in UI, confirmed form blocks invalid values through visual inspection and network requests
- **Final outcome**: Identified critical gaps including missing date validation in `markDelivered`, claimedBy check omission, error stack leakage in production, and un-limited `newInCity` query performance

### 2. Verification of Backend Fixes
- **Invalid Date check**: Added `if (isNaN(cookedDate) || isNaN(bestBeforeDate))` validation in `createListing` - verified through unit tests and UI testing
- **Positive servings/quantity**: Enforced `servings > 0` and `quantity.trim().length > 0` in `createListing` - validated by testing edge cases (0 servings, empty quantity)
- **markDelivered claimedBy check**: Added validation requiring `listing.claimedBy` existence before allowing delivery status change - verified through API testing and race condition simulation
- **newInCity .limit(10)**: Added `.limit(10)` to prevent performance issues - verified through load testing with 100+ listings
- **Hiding err.stack**: Modified global error handler to exclude stack traces in production - verified through response inspection and security review

### 3. Frontend Countdown & Edge-Case Check
- **How Code0 helped**: Used frontend file inspection to verify countdown logic in `getNotifications` and `useEffect` hooks
- **Independent verification**: Confirmed countdown updates in real-time and handles edge cases like negative time values (displays "0 mins")
- **Final outcome**: Ensured reliable expiry alerts with proper time calculations and UI responsiveness

### 4. README Documentation Generation
- **How Code0 helped**: Used `code0__read_file` to extract key details from source files and `code0__code0_start_work` to structure documentation
- **Independent verification**: Reviewed all sections against actual codebase to ensure accuracy and completeness
- **Final outcome**: Produced comprehensive, accurate documentation meeting all specified requirements

## Known Limitations & Future Improvements
1. **Rate limiting on auth endpoints**: Currently vulnerable to brute-force attacks - to be implemented with `express-rate-limit`
2. **Strict CORS allowlist**: Currently open to all domains - to be restricted to specific frontend origins
3. **File size/type upload validation**: Multer validates file type but not size limits beyond 5MB - to add more robust validation
4. **Startup environment variable checks**: Missing validation for required env vars - to add startup checks with clear error messages

*This README was generated using Code0 (frigga.code0) with organization-wide codebase context and independent verification of all claims.*