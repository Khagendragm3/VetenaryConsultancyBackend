import mongoose, { Schema } from "mongoose";

const petSchema = new Schema(
    {
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        species: {
            type: String,
            required: true, // e.g., 'Dog', 'Cat', 'Bird'
        },
        breed: {
            type: String,
        },
        dateOfBirth: {
            type: Date,
        },
        // --- NEW FIELDS ---
        // I also added `gender` since your frontend form has it.
        gender: {
            type: String,
            enum: ['Male', 'Female'], // Matches your frontend RadioGroup
            default: 'Male'
        },
        weight: {
            type: Number, // Stored in kg
            default: null,
        },
        height: {
            type: Number, // Stored in cm
            default: null,
        },
        // --- END OF NEW FIELDS ---
        avatar: {
            url: { type: String },
            fileId: { type: String },
        },
    },
    { timestamps: true }
);

export const Pet = mongoose.model("Pet", petSchema);