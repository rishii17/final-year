/**
 * Reads a File object and converts it to an array of base64 encoded chunks
 * @param {File} file The file to process
 * @param {number} chunkSize Max size of each chunk in bytes (default 10KB = 10240)
 * @returns {Promise<{chunks: string[], mimeType: string, fileSize: number}>} Obj containing chunks array
 */
export const fileToChunks = (file, chunkSize = 10240) => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const base64Data = e.target.result; // Data URL format
                // Extract mime type and the actual base64 string
                const [metaData, rawBase64] = base64Data.split(',');
                const mimeTypeMatch = metaData.match(/:(.*?);/);
                const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'application/octet-stream';

                const chunks = [];
                let offset = 0;

                while (offset < rawBase64.length) {
                    chunks.push(rawBase64.slice(offset, offset + chunkSize));
                    offset += chunkSize;
                }

                resolve({
                    chunks,
                    mimeType,
                    fileSize: file.size
                });
            } catch (err) {
                reject(err);
            }
        };

        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file); // This reads it as Base64 String
    });
};

/**
 * Reconstructs a file Blob from base64 chunks
 * @param {string[]} chunks Array of base64 encoded chunks
 * @param {string} mimeType Mime type of the file
 * @returns {string} Object URL of the reconstructed file blob
 */
export const chunksToFileURL = (chunks, mimeType) => {
    const fullBase64 = chunks.join('');
    const byteCharacters = atob(fullBase64);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: mimeType });
    return URL.createObjectURL(blob);
};
