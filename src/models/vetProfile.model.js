import mongoose, { Schema } from "mongoose";

const vetProfileSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    specializations: {
      type: [String],
      default: [],
    },
    // --- NEW FIELD (CRITICAL FIX) ---
    speciesTreated: {
      type: [String],
      default: [],
      index: true, // Good for future filtering
    },
    // --- END ---
    education: [
      {
        degree: { type: String, trim: true, required: true },
        university: { type: String, trim: true, required: true },
        year: { type: String, trim: true },
      },
    ],
    bio: {
      type: String,
      trim: true,
    },
    // --- NEW FIELD (FOR LOCATION) ---
    clinicAddress: {
      type: String,
      trim: true,
      // Consider making this required for better recommendations
      // required: true, 
    },
    // --- END ---
    licenseNumber: {
      type: String,
      required: true,
      unique: true,
    },
    experienceYears: {
      type: Number,
      default: 0,
    },
    consultationFee: {
      type: Number,
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING",
    },
    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },

    // --- 🚀 NEW FIELDS FOR RECOMMENDATION ENGINE ---

    /**
     * Stores the pre-calculated TF-IDF vector for this vet's entire
     * "knowledge document" (bio, specs, medical records).
     * Example: { "canine": 0.45, "dermatology": 1.2, "cough": 0.1 }
     */
    knowledgeVector: {
      type: Map,
      of: Number,
      default: {},
    },

    /**
     * Stores the pre-calculated heuristic scores (reputation, etc.)
     * This saves us from calculating them on every API request.
     */
    preCalculatedScores: {
      reputation: { type: Number, default: 0 },
      experience: { type: Number, default: 0 },
      education: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const VetProfile = mongoose.model("VetProfile", vetProfileSchema);