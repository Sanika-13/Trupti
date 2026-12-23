const mongoose = require('mongoose');

const foodListingSchema = new mongoose.Schema(
  {
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Food title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Veg', 'Non-Veg'],
      required: [true, 'Category is required'],
    },
    servings: {
      type: Number,
      required: [true, 'Approximate servings count is required'],
      min: [1, 'Servings must be at least 1'],
    },
    quantity: {
      type: String,
      required: [true, 'Quantity description is required'],
      trim: true,
    },
    cookedAt: {
      type: Date,
      required: [true, 'Cooked time is required'],
    },
    bestBefore: {
      type: Date,
      required: [true, 'Best-before deadline is required'],
    },
    area: {
      type: String,
      required: [true, 'Area is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Pickup address is required'],
      trim: true,
    },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    imageUrl: {
      type: String,
      required: [true, 'Food photo is required'],
    },
    safetyChecklist: {
      freshlyCooked: { type: Boolean, required: true },
      hygienicStorage: { type: Boolean, required: true },
      noSpoilage: { type: Boolean, required: true },
    },
    status: {
      type: String,
      enum: ['Available', 'Claimed', 'Picked Up', 'Delivered', 'Expired'],
      default: 'Available',
    },
    claimedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pickupPin: {
      type: String,
      default: null,
    },
    pinShared: {
      type: Boolean,
      default: false,
    },
    deliveredTo: {
      type: String,
      trim: true,
      default: '',
    },
    // Volunteer -> Donor rating
    volunteerRating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    volunteerFeedback: {
      type: String,
      trim: true,
      default: '',
    },
    // Donor -> Volunteer rating (two-way trust)
    donorRatingForVolunteer: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    donorFeedbackForVolunteer: {
      type: String,
      trim: true,
      default: '',
    },
    messages: [
      {
        senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        senderName: { type: String, required: true },
        senderRole: { type: String, enum: ['donor', 'volunteer'], required: true },
        text: { type: String, required: true, trim: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('FoodListing', foodListingSchema);
