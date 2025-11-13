import mongoose, { Schema } from "mongoose";

const messageSchema = new Schema(
  {
    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    appointment: {
      type: Schema.Types.ObjectId,
      ref: "Appointment",
      required: true,
      index: true,
    },
    content: {
      // For text messages, this is the text. For files, this is the filename.
      type: String,
      required: true,
      trim: true,
    },
    messageType: {
      type: String,
      enum: ["text", "file", "image"], // You can expand this
      default: "text",
    },
    fileUrl: {
      // URL for file attachments
      type: String,
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    fileType: {
      type: String,
    },
    isDeleted: {
        type: Boolean,
        default: false,
    },
    replyTo: {
        type: Schema.Types.ObjectId,
        ref: 'Message',
        default: null,
    },
  }, { timestamps: true }
);

export const Message = mongoose.model("Message", messageSchema);
