const express = require('express');
const {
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
} = require('../controllers/listingController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/stats', getImpactStats);
router.get('/highlights', getCommunityHighlights);
router.get('/notifications', protect, getNotifications);
router.get('/', getAvailableListings);
router.get('/my', protect, getMyListings);
router.post('/analyze-food', protect, upload.single('image'), analyzeFood);
router.post('/', protect, upload.single('image'), createListing);
router.delete('/:id', protect, deleteListing);
router.patch('/:id/repost', protect, repostListing);
router.patch('/:id/claim', protect, claimListing);
router.patch('/:id/cancel-claim', protect, cancelClaim);
router.patch('/:id/pickup', protect, verifyPickup);
router.patch('/:id/deliver', protect, markDelivered);
router.patch('/:id/share-pin', protect, sharePickupPin);
router.get('/:id/messages', protect, getMessages);
router.post('/:id/messages', protect, sendMessage);
router.post('/:id/rate', protect, rateListing);

module.exports = router;
