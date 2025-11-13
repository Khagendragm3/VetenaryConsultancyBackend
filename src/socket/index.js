import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";
import { Message } from "../models/message.model.js";

const onlineUsers = new Map();

export const initializeSocketIO = (httpServer) => {
    const io = new Server(httpServer, {
        cors: { origin: process.env.CORS_ORIGIN },
    });

    // Middleware to authenticate socket connections
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth?.token;
            if (!token) return next(new Error("Authentication error: Token not provided."));
            
            const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
            const user = await User.findById(decodedToken?._id).select("-password");
            
            if (!user) return next(new Error("Authentication error: Invalid user."));
            
            socket.user = user;
            next();
        } catch (error) {
            next(new Error("Authentication error: Invalid token."));
        }
    });

    io.on("connection", (socket) => {
        console.log(`✅ User connected: ${socket.user.fullName} (${socket.id})`);
        onlineUsers.set(socket.user._id.toString(), socket.id);
        
        socket.on("joinRoom", (payload) => {
          const { appointmentId } = payload;
          if (!appointmentId) return;
          socket.join(appointmentId);
          console.log(`✅ ${socket.user.fullName} joined room: ${appointmentId}`);
        });

        socket.on("leaveRoom", (payload) => {
            const { appointmentId } = payload;
            if (!appointmentId) return;
            socket.leave(appointmentId);
            console.log(`🧹 ${socket.user.fullName} left room: ${appointmentId}`);
        });

        socket.on("sendMessage", async (payload, callback) => {
            const { appointmentId, content, messageType, fileUrl, fileType, tempId, replyTo } = payload;
            if (!appointmentId) {
                return callback && callback({ error: "AppointmentId is required." });
            }
            try {
                const message = await Message.create({
                    sender: socket.user._id,
                    appointment: appointmentId,
                    content,
                    messageType,
                    fileUrl,
                    fileType,
                    replyTo: replyTo || null,
                });

                const populatedMessage = await Message.findById(message._id)
                    .populate("sender", "fullName avatar")
                    .populate({
                        path: 'replyTo',
                        populate: { path: 'sender', select: 'fullName' }
                    })
                    .lean();
                
                socket.to(appointmentId).emit("receiveMessage", { ...populatedMessage, tempId });
                if (callback) callback(null, { ...populatedMessage, tempId });
            } catch (error) {
                if (callback) callback({ error: "Failed to save message." });
            }
        });

        socket.on("deleteMessage", async (payload, callback) => {
            try {
                const { messageId, appointmentId } = payload;
                const message = await Message.findById(messageId);

                if (!message) {
                    return callback && callback({ error: "Message not found." });
                }
                if (message.sender.toString() !== socket.user._id.toString()) {
                    return callback && callback({ error: "You can only delete your own messages." });
                }

                message.isDeleted = true;
                message.content = "This message was deleted.";
                message.fileUrl = null;
                message.fileType = null;
                message.messageType = 'text'; // Revert to text type
                await message.save();

                io.to(appointmentId).emit("messageDeleted", { messageId });
                callback && callback(null, { success: true });
            } catch (error) {
                callback && callback({ error: "Failed to delete message." });
            }
        });
        
        socket.on("typing", (payload) => {
            const { appointmentId } = payload;
            socket.to(appointmentId).emit("typing", {
                appointmentId,
                user: {
                    _id: socket.user._id,
                    fullName: socket.user.fullName,
                    avatar: socket.user.avatar
                }
            });
        });

        socket.on("stopTyping", (payload) => {
            const { appointmentId } = payload;
            socket.to(appointmentId).emit("stopTyping", { appointmentId });
        });

        socket.on("markAsRead", async (payload) => {
            try {
                const { appointmentId } = payload;
                await Message.updateMany(
                    { appointment: appointmentId, sender: { $ne: socket.user._id }, isRead: false },
                    { $set: { isRead: true } }
                );
                io.to(appointmentId).emit("messagesRead", { appointmentId, readerId: socket.user._id });
            } catch (error) {
                console.error("Error in markAsRead handler:", error);
            }
        });

        socket.on("disconnect", () => {
            console.log(`❌ User disconnected: ${socket.user.fullName}`);
            onlineUsers.delete(socket.user._id.toString());
        });
    });
};