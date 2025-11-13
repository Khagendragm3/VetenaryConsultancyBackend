import crypto from "crypto";

// --- CONFIGURATION ---
// Use Sandbox credentials for testing from developer.esewa.com.np
const ESEWA_CONFIG = {
    BASE_URL: process.env.ESEWA_API_BASE_URL || "https://rc-epay.esewa.com.np", // Sandbox URL
    MERCHANT_CODE: process.env.ESEWA_MERCHANT_CODE || "EPAYTEST", // Use the official test merchant code
    SECRET_KEY: process.env.ESEWA_SECRET_KEY || "8gBm/:&EnhH.1/q", // Use the official test secret key
};

/**
 * Creates an HMAC-SHA256 signature for the eSewa payload.
 * The message format must be exactly as specified in the eSewa documentation.
 * @param {object} payload - The payment details.
 * @returns {string} - The base64 encoded signature.
 */
const createSignature = (payload) => {
    const { total_amount, transaction_uuid, product_code } = payload;
    const message = `total_amount=${total_amount},transaction_uuid=${transaction_uuid},product_code=${product_code}`;
    
    const hash = crypto.createHmac("sha256", ESEWA_CONFIG.SECRET_KEY);
    hash.update(message);
    return hash.digest("base64");
};

export const esewaService = {
    createSignature,
    config: ESEWA_CONFIG,
};
