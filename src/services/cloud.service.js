import { imagekit } from "../config/imagekit.config.js";

/**
 * Deletes a file from ImageKit using its fileId.
 * @param {string} fileId - The public ID (fileId) of the file to delete.
 */
const deleteFromImageKit = async (fileId) => {
    try {
        if (!fileId) return; // If there's no old file to delete, do nothing
        await imagekit.deleteFile(fileId);
        console.log(`Successfully deleted file ${fileId} from ImageKit.`);
    } catch (error) {
        // We log the error but don't throw, because failing to delete an old avatar
        // should not prevent the user from successfully uploading a new one.
        console.error("ImageKit Deletion Error:", error);
    }
};

export { deleteFromImageKit };