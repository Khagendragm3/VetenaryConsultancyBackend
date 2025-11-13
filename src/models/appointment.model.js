import mongoose, { Schema } from "mongoose";

const appointmentSchema = new Schema(
  {
    petOwner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    vet: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    pet: { type: Schema.Types.ObjectId, ref: "Pet", required: true },
    appointmentTime: { type: Date, required: true },
    reasonForVisit: { type: String, required: true },
    status: {
      type: String,
      enum: ["PENDING_PAYMENT", "SCHEDULED", "COMPLETED", "CANCELLED"],
      default: "PENDING_PAYMENT",
    },
    consultationFee: {
        type: Number,
    },
    transactionUuid: {
      type: String,
    },
    reviewSubmitted: {
      type: Boolean,
      default: false,
    },
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

appointmentSchema.virtual('effectiveStatus').get(function() {
    if (this.status === 'SCHEDULED' && new Date(this.appointmentTime) < new Date()) {
        return 'COMPLETED';
    }
    return this.status;
});

export const Appointment = mongoose.model("Appointment", appointmentSchema);