const fs = require('fs');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const FoodListing = require('../models/FoodListing');
const User = require('../models/User');
const { calculateDistanceKm } = require('../utils/distance');

// Helper: recalculate and save a user's average trustScore
const updateUserTrustScore = async (userId, newRating) => {
  const user = await User.findById(userId);
  if (!user) return;
  const total = user.totalRatings + 1;
  const updatedScore = ((user.trustScore * user.totalRatings) + newRating) / total;
  user.trustScore = Math.round(updatedScore * 10) / 10;
  user.totalRatings = total;
  await user.save();
};

// @desc    Analyze a food photo and suggest title/category
// @route   POST /api/listings/analyze-food
const analyzeFood = async (req, res) => {
  try {
    if (req.user.role !== 'donor') {
      return res.status(403).json({ message: 'Only donors can analyze food photos' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Food photo is required' });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ message: 'Food recognition is not configured' });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-3.5-flash-lite' });
    const imageBase64 = await fs.promises.readFile(req.file.path, 'base64');
    const prompt =
      'Identify the main cooked food shown in this image. Return only valid JSON with exactly two fields: "title" and "category". "title" should be a short, clear food name (for example "Veg Pulao" or "Chicken Biryani"). "category" must be exactly "Veg" or "Non-Veg". If the image is not clearly food or category is uncertain, use "Food Item" and "Veg".';

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBase64,
          mimeType: req.file.mimetype,
        },
      },
    ]);

    const rawText = result.response.text().trim();
    const jsonText = rawText
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
    const parsed = JSON.parse(jsonText);
    const title =
      typeof parsed.title === 'string' && parsed.title.trim()
        ? parsed.title.trim().slice(0, 80)
        : 'Food Item';
    const category = parsed.category === 'Non-Veg' ? 'Non-Veg' : 'Veg';

    res.json({ title, category });
  } catch (error) {
    console.error('Food analysis failed:', error.message);
    res.status(502).json({ message: 'Unable to recognize the food photo right now' });
  } finally {
    if (req.file) {
      try {
        await fs.promises.unlink(req.file.path);
      } catch (error) {
        console.error('Failed to remove temporary analysis image:', error.message);
      }
    }
  }
};

// @desc    Get real-time impact stats from MongoDB
// @route   GET /api/listings/stats
const getImpactStats = async (req, res) => {
  try {
    const now = new Date();
    const [deliveredAgg, activeDonations, completedDeliveries] = await Promise.all([
      FoodListing.aggregate([
        { $match: { status: 'Delivered' } },
        { $group: { _id: null, totalMeals: { $sum: '$servings' } } },
      ]),
      FoodListing.countDocuments({
        status: { $in: ['Available', 'Claimed'] },
        bestBefore: { $gt: now },
      }),
      FoodListing.countDocuments({ status: 'Delivered' }),
    ]);

    const totalMealsRescued = deliveredAgg.length > 0 ? deliveredAgg[0].totalMeals : 0;

    res.json({
      totalMealsRescued,
      activeDonations,
      completedDeliveries,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load impact stats', error: error.message });
  }
};

// @desc    Get recent rescues, top city chapters, and top rescuers for Home page
// @route   GET /api/listings/highlights
const getCommunityHighlights = async (req, res) => {
  try {
    const [recentRescues, topCities, topRescuers] = await Promise.all([
      FoodListing.find({ status: 'Delivered' })
        .select('title servings area city deliveredTo updatedAt')
        .sort({ updatedAt: -1 })
        .limit(4)
        .lean(),
      FoodListing.aggregate([
        { $match: { status: 'Delivered' } },
        {
          $group: {
            _id: '$city',
            totalMeals: { $sum: '$servings' },
            deliveries: { $sum: 1 },
          },
        },
        { $sort: { totalMeals: -1 } },
        { $limit: 4 },
      ]),
      FoodListing.aggregate([
        { $match: { status: 'Delivered', claimedBy: { $ne: null } } },
        {
          $group: {
            _id: '$claimedBy',
            totalMeals: { $sum: '$servings' },
            deliveries: { $sum: 1 },
          },
        },
        { $sort: { totalMeals: -1 } },
        { $limit: 4 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user',
          },
        },
        { $unwind: '$user' },
        {
          $project: {
            name: '$user.name',
            organizationName: '$user.organizationName',
            totalMeals: 1,
            deliveries: 1,
          },
        },
      ]),
    ]);

    res.json({ recentRescues, topCities, topRescuers });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load community highlights', error: error.message });
  }
};

// @desc    Get available, non-expired food listings (with optional filters & distance)
// @route   GET /api/listings
const getAvailableListings = async (req, res) => {
  try {
    const { city, area, category, lat, lng } = req.query;
    const now = new Date();

    const query = {
      status: 'Available',
      bestBefore: { $gt: now },
    };

    if (category && ['Veg', 'Non-Veg'].includes(category)) {
      query.category = category;
    }
    if (city && city.trim()) {
      query.city = { $regex: city.trim(), $options: 'i' };
    }
    if (area && area.trim()) {
      query.area = { $regex: area.trim(), $options: 'i' };
    }

    const listings = await FoodListing.find(query)
      .populate('donorId', 'name trustScore totalRatings')
      .sort({ bestBefore: 1 })
      .lean();

    const userLat = lat ? parseFloat(lat) : null;
    const userLng = lng ? parseFloat(lng) : null;

    const sanitized = listings.map((item) => {
      const distanceKm =
        userLat !== null && userLng !== null && item.location?.lat !== null
          ? calculateDistanceKm(userLat, userLng, item.location.lat, item.location.lng)
          : null;

      return {
        _id: item._id,
        title: item.title,
        category: item.category,
        servings: item.servings,
        quantity: item.quantity,
        cookedAt: item.cookedAt,
        bestBefore: item.bestBefore,
        area: item.area,
        city: item.city,
        location: item.location,
        // Keep exact address & donor phone hidden until claimed
        imageUrl: item.imageUrl,
        safetyChecklist: item.safetyChecklist,
        status: item.status,
        donor: item.donorId,
        distanceKm,
        createdAt: item.createdAt,
      };
    });

    res.json({ listings: sanitized });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch listings', error: error.message });
  }
};

// @desc    Get logged-in user's listings (donor: posted, volunteer: claimed)
// @route   GET /api/listings/my
const getMyListings = async (req, res) => {
  try {
    const now = new Date();

    if (req.user.role === 'donor') {
      // Auto-mark expired available posts for this donor
      await FoodListing.updateMany(
        { donorId: req.user._id, status: 'Available', bestBefore: { $lte: now } },
        { $set: { status: 'Expired' } }
      );

      const listings = await FoodListing.find({ donorId: req.user._id })
        .populate('claimedBy', 'name phone organizationName trustScore totalRatings')
        .sort({ createdAt: -1 });

      return res.json({ listings });
    }

    // Volunteer: return all pickups claimed by this volunteer
    const listings = await FoodListing.find({ claimedBy: req.user._id })
      .populate('donorId', 'name phone city trustScore totalRatings')
      .sort({ updatedAt: -1 });

    // Hide pickupPin from volunteer unless donor explicitly clicked "Send Pickup PIN"
    const safeForVolunteer = listings.map((item) => {
      const obj = item.toObject();
      if (!obj.pinShared) {
        delete obj.pickupPin;
      }
      return obj;
    });

    res.json({ listings: safeForVolunteer });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch your listings', error: error.message });
  }
};

// @desc    Create a new surplus food listing (Donor only)
// @route   POST /api/listings
const createListing = async (req, res) => {
  try {
    if (req.user.role !== 'donor') {
      return res.status(403).json({ message: 'Only donors can post surplus food' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Food photo is required' });
    }

    const {
      title,
      category,
      servings,
      quantity,
      cookedAt,
      bestBefore,
      area,
      city,
      address,
      lat,
      lng,
      freshlyCooked,
      hygienicStorage,
      noSpoilage,
    } = req.body;

    if (!title || !category || !servings || !quantity || !cookedAt || !bestBefore || !area || !city || !address) {
      return res.status(400).json({ message: 'Please fill all required food and location fields' });
    }

    const isFresh = freshlyCooked === 'true' || freshlyCooked === true;
    const isHygienic = hygienicStorage === 'true' || hygienicStorage === true;
    const isNoSpoilage = noSpoilage === 'true' || noSpoilage === true;

    if (!isFresh || !isHygienic || !isNoSpoilage) {
      return res.status(400).json({ message: 'All 3 food safety checklist confirmations are required' });
    }

    const cookedDate = new Date(cookedAt);
    const bestBeforeDate = new Date(bestBefore);
    if (Number.isNaN(cookedDate.getTime()) || Number.isNaN(bestBeforeDate.getTime())) {
      return res.status(400).json({ message: 'Cooked time and best-before time must be valid dates' });
    }

    const numericServings = Number(servings);
    const quantityMatch = String(quantity).trim().match(/(?:^|\s)(\d+(?:\.\d+)?)(?=\s|$|\/)/);
    const numericQuantity = quantityMatch ? Number(quantityMatch[1]) : NaN;
    if (
      !Number.isFinite(numericServings) ||
      numericServings <= 0 ||
      !Number.isFinite(numericQuantity) ||
      numericQuantity <= 0
    ) {
      return res.status(400).json({ message: 'Servings and quantity must be positive numbers' });
    }

    if (bestBeforeDate <= cookedDate || bestBeforeDate <= new Date()) {
      return res.status(400).json({ message: 'Best-before time must be in the future and after cooked time' });
    }

    const listing = await FoodListing.create({
      donorId: req.user._id,
      title: title.trim(),
      category,
      servings: numericServings,
      quantity: quantity.trim(),
      cookedAt: cookedDate,
      bestBefore: bestBeforeDate,
      area: area.trim(),
      city: city.trim(),
      address: address.trim(),
      location: {
        lat: lat ? parseFloat(lat) : null,
        lng: lng ? parseFloat(lng) : null,
      },
      imageUrl: `/uploads/${req.file.filename}`,
      safetyChecklist: {
        freshlyCooked: isFresh,
        hygienicStorage: isHygienic,
        noSpoilage: isNoSpoilage,
      },
    });

    res.status(201).json({ listing });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create food listing', error: error.message });
  }
};

// @desc    Delete an available listing (Donor only)
// @route   DELETE /api/listings/:id
const deleteListing = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.donorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this listing' });
    }

    if (!['Available', 'Expired'].includes(listing.status)) {
      return res.status(400).json({ message: 'Only Available or Expired listings can be deleted' });
    }

    await listing.deleteOne();
    res.json({ message: 'Listing removed successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete listing', error: error.message });
  }
};

// @desc    Repost an expired listing with a fresh 3-hour deadline
// @route   PATCH /api/listings/:id/repost
const repostListing = async (req, res) => {
  try {
    if (req.user.role !== 'donor') {
      return res.status(403).json({ message: 'Only donors can repost expired listings' });
    }

    const updated = await FoodListing.findOneAndUpdate(
      {
        _id: req.params.id,
        donorId: req.user._id,
        status: 'Expired',
      },
      {
        $set: {
          status: 'Available',
          bestBefore: new Date(Date.now() + 3 * 60 * 60 * 1000),
          claimedBy: null,
          pickupPin: null,
          pinShared: false,
        },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(400).json({ message: 'Only your expired listings can be reposted' });
    }

    res.json({ listing: updated });
  } catch (error) {
    res.status(500).json({ message: 'Failed to repost listing', error: error.message });
  }
};

// @desc    Atomically claim an available listing (Volunteer only)
// @route   PATCH /api/listings/:id/claim
const claimListing = async (req, res) => {
  try {
    if (req.user.role !== 'volunteer') {
      return res.status(403).json({ message: 'Only volunteers/NGOs can claim food pickups' });
    }

    const pin = String(Math.floor(1000 + Math.random() * 9000));

    // Atomic check-and-update prevents double-claiming race conditions
    const updated = await FoodListing.findOneAndUpdate(
      {
        _id: req.params.id,
        status: 'Available',
        bestBefore: { $gt: new Date() },
      },
      {
        $set: {
          status: 'Claimed',
          claimedBy: req.user._id,
          pickupPin: pin,
          pinShared: false,
        },
      },
      { new: true }
    ).populate('donorId', 'name phone city trustScore totalRatings');

    if (!updated) {
      return res.status(409).json({
        message: 'Sorry, this listing was already claimed or has expired.',
      });
    }

    const obj = updated.toObject();
    delete obj.pickupPin;
    res.json({ listing: obj });
  } catch (error) {
    res.status(500).json({ message: 'Failed to claim listing', error: error.message });
  }
};

// @desc    Cancel claim and release listing back to Available
// @route   PATCH /api/listings/:id/cancel-claim
const cancelClaim = async (req, res) => {
  try {
    const updated = await FoodListing.findOneAndUpdate(
      {
        _id: req.params.id,
        claimedBy: req.user._id,
        status: 'Claimed',
      },
      {
        $set: {
          status: 'Available',
          claimedBy: null,
          pickupPin: null,
          pinShared: false,
        },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(400).json({ message: 'Cannot cancel this claim' });
    }

    res.json({ message: 'Claim cancelled, food is Available again' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to cancel claim', error: error.message });
  }
};

// @desc    Verify 4-digit pickup PIN and mark Picked Up (Volunteer only)
// @route   PATCH /api/listings/:id/pickup
const verifyPickup = async (req, res) => {
  try {
    const { pin } = req.body;
    if (!pin) {
      return res.status(400).json({ message: '4-digit Pickup PIN is required' });
    }

    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (!listing.claimedBy || listing.claimedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You have not claimed this listing' });
    }

    if (listing.status !== 'Claimed') {
      return res.status(400).json({ message: 'Listing is not in Claimed state' });
    }

    if (listing.pickupPin !== String(pin).trim()) {
      return res.status(400).json({ message: 'Incorrect Pickup PIN. Please ask the donor.' });
    }

    listing.status = 'Picked Up';
    await listing.save();

    const obj = listing.toObject();
    delete obj.pickupPin;
    res.json({ listing: obj });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify pickup', error: error.message });
  }
};

// @desc    Mark listing as Delivered (Volunteer only)
// @route   PATCH /api/listings/:id/deliver
const markDelivered = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (!listing.claimedBy || req.user.role !== 'volunteer') {
      return res.status(403).json({ message: 'You have not claimed this listing' });
    }

    if (listing.claimedBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You have not claimed this listing' });
    }

    if (listing.status !== 'Picked Up') {
      return res.status(400).json({ message: 'Food must be Picked Up before marking Delivered' });
    }

    const { deliveredTo } = req.body || {};
    listing.status = 'Delivered';
    listing.deliveredTo = (deliveredTo || 'Homeless / Street Community').trim();
    await listing.save();

    const obj = listing.toObject();
    delete obj.pickupPin;
    res.json({ listing: obj });
  } catch (error) {
    res.status(500).json({ message: 'Failed to mark delivered', error: error.message });
  }
};

// @desc    Two-way rating after delivery (Volunteer <-> Donor)
// @route   POST /api/listings/:id/rate
const rateListing = async (req, res) => {
  try {
    const { rating, feedback } = req.body;
    const numericRating = Number(rating);

    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.status !== 'Delivered') {
      return res.status(400).json({ message: 'Ratings can only be submitted after delivery' });
    }

    if (req.user.role === 'volunteer') {
      if (!listing.claimedBy || listing.claimedBy.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to rate this delivery' });
      }
      if (listing.volunteerRating !== null) {
        return res.status(400).json({ message: 'You have already rated this donor' });
      }
      listing.volunteerRating = numericRating;
      listing.volunteerFeedback = (feedback || '').trim();
      await listing.save();
      await updateUserTrustScore(listing.donorId, numericRating);
    } else if (req.user.role === 'donor') {
      if (listing.donorId.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to rate this pickup' });
      }
      if (listing.donorRatingForVolunteer !== null) {
        return res.status(400).json({ message: 'You have already rated this volunteer' });
      }
      listing.donorRatingForVolunteer = numericRating;
      listing.donorFeedbackForVolunteer = (feedback || '').trim();
      await listing.save();
      if (listing.claimedBy) {
        await updateUserTrustScore(listing.claimedBy, numericRating);
      }
    }

    res.json({ listing });
  } catch (error) {
    res.status(500).json({ message: 'Failed to submit rating', error: error.message });
  }
};

// @desc    Donor shares 4-digit pickup PIN as in-app notification to volunteer
// @route   PATCH /api/listings/:id/share-pin
const sharePickupPin = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.donorId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the donor can share this Pickup PIN' });
    }

    if (listing.status !== 'Claimed') {
      return res.status(400).json({ message: 'Listing must be in Claimed state to share PIN' });
    }

    listing.pinShared = true;
    await listing.save();

    res.json({ message: 'Pickup PIN sent to volunteer!', listing });
  } catch (error) {
    res.status(500).json({ message: 'Failed to share Pickup PIN', error: error.message });
  }
};

// @desc    Get chat messages for a claimed/picked-up listing
// @route   GET /api/listings/:id/messages
const getMessages = async (req, res) => {
  try {
    const listing = await FoodListing.findById(req.params.id).select('donorId claimedBy messages title status');
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const userId = req.user._id.toString();
    const isDonor = listing.donorId.toString() === userId;
    const isClaimer = listing.claimedBy && listing.claimedBy.toString() === userId;

    if (!isDonor && !isClaimer) {
      return res.status(403).json({ message: 'Not authorized to view this chat' });
    }

    res.json({ messages: listing.messages || [] });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load messages', error: error.message });
  }
};

// @desc    Send a chat message between donor and volunteer
// @route   POST /api/listings/:id/messages
const sendMessage = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }

    const listing = await FoodListing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    const userId = req.user._id.toString();
    const isDonor = listing.donorId.toString() === userId;
    const isClaimer = listing.claimedBy && listing.claimedBy.toString() === userId;

    if (!isDonor && !isClaimer) {
      return res.status(403).json({ message: 'Not authorized to chat on this listing' });
    }

    if (!['Claimed', 'Picked Up'].includes(listing.status)) {
      return res.status(400).json({ message: 'Chat is only active for Claimed or Picked Up food' });
    }

    const newMsg = {
      senderId: req.user._id,
      senderName: req.user.name,
      senderRole: req.user.role,
      text: text.trim(),
      createdAt: new Date(),
    };

    listing.messages.push(newMsg);
    await listing.save();

    res.status(201).json({ message: newMsg, messages: listing.messages });
  } catch (error) {
    res.status(500).json({ message: 'Failed to send message', error: error.message });
  }
};

// @desc    Get email-style notifications for logged-in donor or volunteer
// @route   GET /api/listings/notifications
const getNotifications = async (req, res) => {
  try {
    const now = new Date();
    const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
    const notifications = [];

    if (req.user.role === 'donor') {
      const myListings = await FoodListing.find({ donorId: req.user._id })
        .populate('claimedBy', 'name')
        .sort({ updatedAt: -1 })
        .limit(20);

      for (const item of myListings) {
        if (item.status === 'Available' && item.bestBefore > now && item.bestBefore <= inOneHour) {
          const minsLeft = Math.max(1, Math.round((item.bestBefore - now) / 60000));
          notifications.push({
            id: `exp-${item._id}`,
            title: `⏰ Expiring Soon: ${item.title}`,
            body: `Your "${item.title}" (${item.servings} servings) expires in ${minsLeft} mins and is still unclaimed.`,
            createdAt: item.updatedAt,
          });
        }
        if (item.status === 'Claimed' && item.claimedBy) {
          notifications.push({
            id: `claimed-${item._id}`,
            title: `🚚 Food Claimed: ${item.title}`,
            body: `${item.claimedBy.name} claimed "${item.title}". Share Pickup PIN ${item.pickupPin} when they arrive.`,
            createdAt: item.updatedAt,
          });
        }
        if (item.status === 'Picked Up' && item.claimedBy) {
          notifications.push({
            id: `picked-${item._id}`,
            title: `📦 Picked Up: ${item.title}`,
            body: `${item.claimedBy.name} picked up "${item.title}" and is on the way to deliver it.`,
            createdAt: item.updatedAt,
          });
        }
        if (item.status === 'Delivered' && item.volunteerRating) {
          const destText = item.deliveredTo ? ` (distributed to ${item.deliveredTo})` : '';
          notifications.push({
            id: `vrate-${item._id}`,
            title: `⭐ Rating Received: ${item.title}`,
            body: `Volunteer rated "${item.title}" ${item.volunteerRating}/5 stars${destText}${
              item.volunteerFeedback ? ` — "${item.volunteerFeedback}"` : '.'
            }`,
            createdAt: item.updatedAt,
          });
        }
      }
    } else {
      // Volunteer notifications
      const [myPickups, availableSoon, newInCity] = await Promise.all([
        FoodListing.find({ claimedBy: req.user._id })
          .populate('donorId', 'name')
          .sort({ updatedAt: -1 })
          .limit(15),
        FoodListing.find({
          status: 'Available',
          bestBefore: { $gt: now, $lte: inOneHour },
        })
          .sort({ bestBefore: 1 })
          .limit(5),
        FoodListing.find({
          status: 'Available',
          bestBefore: { $gt: now },
          city: { $regex: req.user.city || '', $options: 'i' },
        })
          .sort({ createdAt: -1 })
          .limit(10),
      ]);

      for (const item of myPickups) {
        if (item.status === 'Claimed' && item.pinShared && item.pickupPin) {
          notifications.push({
            id: `pin-${item._id}`,
            title: `📩 Pickup PIN: ${item.title}`,
            body: `Donor ${item.donorId?.name || ''} shared Pickup PIN for "${item.title}": ${item.pickupPin}`,
            createdAt: item.updatedAt,
          });
        }
        if (item.status === 'Delivered' && item.donorRatingForVolunteer) {
          notifications.push({
            id: `drate-${item._id}`,
            title: `⭐ Rating Received: ${item.title}`,
            body: `Donor ${item.donorId?.name || ''} rated your pickup ${item.donorRatingForVolunteer}/5 stars${
              item.donorFeedbackForVolunteer ? ` — "${item.donorFeedbackForVolunteer}"` : '.'
            }`,
            createdAt: item.updatedAt,
          });
        }
      }

      for (const item of availableSoon) {
        const minsLeft = Math.max(1, Math.round((item.bestBefore - now) / 60000));
        notifications.push({
          id: `vexp-${item._id}`,
          title: `⏰ Expiring Soon: ${item.title}`,
          body: `"${item.title}" (${item.servings} servings) in ${item.area}, ${item.city} expires in ${minsLeft} mins. Claim it soon!`,
          createdAt: item.createdAt,
        });
      }

      for (const item of newInCity) {
        notifications.push({
          id: `new-${item._id}`,
          title: `🍱 New Food in ${item.city}: ${item.title}`,
          body: `${item.servings} servings (${item.category}) available in ${item.area}, ${item.city}.`,
          createdAt: item.createdAt,
        });
      }
    }

    notifications.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ notifications: notifications.slice(0, 12) });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load notifications', error: error.message });
  }
};

module.exports = {
  getImpactStats,
  getCommunityHighlights,
  getAvailableListings,
  getMyListings,
  createListing,
  deleteListing,
  repostListing,
  claimListing,
  cancelClaim,
  verifyPickup,
  markDelivered,
  rateListing,
  sharePickupPin,
  getMessages,
  sendMessage,
  getNotifications,
  analyzeFood,
};
