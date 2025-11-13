/**
 * Simulates checking a license number against a national database.
 * In a real-world scenario, this would make an API call.
 * For this project, we'll use a simple rule: a valid license starts with "NVC-".
 * @param {string} licenseNumber - The vet's license number.
 * @returns {Promise<boolean>} - True if the license is considered valid.
 */
const verifyLicense = async (licenseNumber) => {
    console.log(`Verifying license: ${licenseNumber}`);
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000)); 

    if (licenseNumber && licenseNumber.startsWith("NVC-")) {
        console.log("License format is valid.");
        return true;
    }
    
    console.log("License format is invalid.");
    return false;
};

export const vetVerificationService = {
    verifyLicense,
};