import mongoose, { Schema } from "mongoose";

const medicalRecordSchema = new Schema({
    appointment: { type: Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
    pet: { type: Schema.Types.ObjectId, ref: "Pet", required: true },
    vet: { type: Schema.Types.ObjectId, ref: "User", required: true },
    diagnosis: { type: String, required: true },
    vetNotes: { type: String },
    prescription: { type: String }, // Can be an array of objects for more detail
}, { timestamps: true });

export const MedicalRecord = mongoose.model("MedicalRecord", medicalRecordSchema);