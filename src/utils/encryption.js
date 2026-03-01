import CryptoJS from 'crypto-js';

/**
 * Encrypts a base64 string using AES
 * @param {string} data Base64 encoded chunk data
 * @param {string} key Secret encryption key
 * @returns {string} Encrypted string
 */
export const encryptData = (data, key) => {
    if (!key) throw new Error("Encryption key is required");
    return CryptoJS.AES.encrypt(data, key).toString();
};

/**
 * Decrypts an encrypted string using AES
 * @param {string} encryptedData Encrypted chunk string
 * @param {string} key Secret encryption key
 * @returns {string} Decrypted Base64 string
 */
export const decryptData = (encryptedData, key) => {
    if (!key) throw new Error("Decryption key is required");
    const bytes = CryptoJS.AES.decrypt(encryptedData, key);
    const decryptedData = bytes.toString(CryptoJS.enc.Utf8);
    if (!decryptedData) throw new Error("Decryption failed. Invalid key or data.");
    return decryptedData;
};
