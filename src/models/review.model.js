import mongoose, { Schema } from "mongoose";

const reviewSchema = new Schema({
    vet: { type: Schema.Types.ObjectId, ref: "User", required: true },
    petOwner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    appointment: { type: Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true },
    sentiment: {
        type: String,
        enum: ['POSITIVE', 'NEGATIVE', 'NEUTRAL'],
    },
    sentimentScore: {
        type: Number,
    }
}, { timestamps: true });

export const Review = mongoose.model("Review", reviewSchema);