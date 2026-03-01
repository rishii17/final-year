import React, { useState, useRef } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { encryptData, decryptData } from '../utils/encryption';
import { fileToChunks } from '../utils/fileProcessor';
import { FaCloudUploadAlt, FaLock, FaSpinner, FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';

const FileUpload = ({ onUploadSuccess }) => {
    const { account, contract } = useWeb3();
    const [file, setFile] = useState(null);
    const [encryptionKey, setEncryptionKey] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isPublic, setIsPublic] = useState(false);
    const [storageTier, setStorageTier] = useState('standard');
    const fileInputRef = useRef(null);

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setError('');
            setSuccess('');
        }
    };

    // Helper to generate pseudo-random indices based on a string seed (encryption key)
    const getDeterministicIndices = (seedString, max, countLimit) => {
        let seed = seedString.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        const random = () => {
            let x = Math.sin(seed++) * 10000;
            return x - Math.floor(x);
        };

        let indices = [];
        const limit = Math.min(max, countLimit);
        while (indices.length < limit) {
            let val = Math.floor(random() * max);
            if (!indices.includes(val)) indices.push(val);
        }
        return indices;
    };

    const calculateGasEstimate = (chunksLength) => {
        // Basic estimation: ~6.6M gas per 10KB chunk. This is just for UI warning.
        const pricePerChunk = 0.099; // ETH approximation
        return (chunksLength * pricePerChunk).toFixed(3);
    };

    const uploadFile = async () => {
        if (!account) {
            setError("Please connect your wallet first.");
            return;
        }
        if (!contract) {
            setError("Smart contract not loaded.");
            return;
        }
        if (!file) {
            setError("Please select a file to upload.");
            return;
        }
        if (!encryptionKey) {
            setError("Encryption key is required to secure your file.");
            return;
        }

        const envJWT = import.meta.env.VITE_PINATA_JWT;
        const envApiKey = import.meta.env.VITE_PINATA_API_KEY;
        const envApiSecret = import.meta.env.VITE_PINATA_API_SECRET;

        const hasJWT = envJWT && envJWT !== 'your_pinata_jwt_token_here';
        const hasAPI = envApiKey && envApiSecret && envApiKey !== 'your_pinata_api_key_here';

        if (!hasJWT && !hasAPI) {
            setError("Pinata Auth missing. Please add VITE_PINATA_JWT OR VITE_PINATA_API_KEY/SECRET to your .env file and RESTART 'npm run dev'.");
            return;
        }

        try {
            setIsUploading(true);
            setError('');
            setProgress(0);
            setSuccess('');

            console.log("Splitting file into chunks...");
            // Balanced at 10KB (10240 bytes) to ensure Fast Pinata payload but prevent local RPC calldata revert errors
            const { chunks, mimeType, fileSize } = await fileToChunks(file, 10240);
            console.log(`File split into ${chunks.length} chunks. Mimetype: ${mimeType}`);

            setProgress(10);

            // Step 1: Determine on-chain chunk count based on Tier
            const onChainCount = storageTier === 'premium' ? 1 : 0;
            const onChainIndices = getDeterministicIndices(encryptionKey, chunks.length, onChainCount).sort((a, b) => a - b);
            console.log("On-chain chunk indices assigned:", onChainIndices);

            // Step 2: Encrypt and partition chunks
            const onChainChunksHex = [];
            const offChainChunksJson = {};
            const { ethers } = await import('ethers');

            setProgress(20);
            for (let i = 0; i < chunks.length; i++) {
                const encryptedChunk = encryptData(chunks[i], encryptionKey);

                if (onChainIndices.includes(i)) {
                    onChainChunksHex.push(ethers.hexlify(ethers.toUtf8Bytes(encryptedChunk)));
                } else {
                    offChainChunksJson[i] = encryptedChunk;
                }
            }

            // Step 3: Pin off-chain chunks to IPFS via Pinata
            let ipfsHash = "";
            if (Object.keys(offChainChunksJson).length > 0) {
                setProgress(40);
                console.log("Uploading off-chain chunks to IPFS (Pinata)...");
                const pinataPayload = JSON.stringify({
                    pinataOptions: { cidVersion: 1 },
                    pinataMetadata: { name: `VaultBlock_${file.name}_chunks.json` },
                    pinataContent: offChainChunksJson
                });

                const authHeaders = { "Content-Type": "application/json" };
                if (hasJWT) {
                    authHeaders["Authorization"] = `Bearer ${envJWT.trim()}`;
                } else {
                    authHeaders["pinata_api_key"] = envApiKey.trim();
                    authHeaders["pinata_secret_api_key"] = envApiSecret.trim();
                }

                const res = await fetch("https://api.pinata.cloud/pinning/pinJSONToIPFS", {
                    method: "POST",
                    headers: authHeaders,
                    body: pinataPayload
                });

                if (!res.ok) {
                    const errText = await res.text();
                    throw new Error(`Pinata upload failed: ${errText}`);
                }

                const data = await res.json();
                ipfsHash = data.IpfsHash;
                console.log("Successfully pinned to IPFS. CID:", ipfsHash);
            }

            setProgress(75);

            // Step 4: Execute single hybrid uploaded transaction
            console.log("Executing Hybrid Smart Contract Transaction...");
            const createTx = await contract.uploadHybridFile(
                [
                    chunks.length,
                    file.name,
                    fileSize,
                    mimeType,
                    isPublic,
                    ipfsHash
                ],
                onChainIndices,
                onChainChunksHex,
                { gasLimit: 15000000, maxFeePerGas: ethers.parseUnits('100', 'gwei'), maxPriorityFeePerGas: ethers.parseUnits('2', 'gwei') }
            );

            setProgress(90);
            const createReceipt = await createTx.wait();

            // Extract FileId from event
            let fileId;
            for (const log of createReceipt.logs) {
                try {
                    const parsed = contract.interface.parseLog(log);
                    if (parsed && parsed.name === 'FileCreated') {
                        fileId = parsed.args.fileId;
                        break;
                    }
                } catch (e) {
                    // Ignore unparseable logs
                }
            }

            if (!fileId) throw new Error("Failed to retrieve fileId from transaction events.");
            console.log(`File entirely secured! ID: ${fileId}`);

            setProgress(100);
            setSuccess(`File "${file.name}" securely processed and encrypted (IPFS Hash: ${ipfsHash || 'None, fully on-chain'})!`);
            setFile(null);
            setEncryptionKey('');
            if (fileInputRef.current) fileInputRef.current.value = '';

            if (onUploadSuccess) onUploadSuccess();

        } catch (err) {
            console.error(err);
            setError(err.reason || err.message || "An error occurred during upload.");
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <div className="bg-gray-800/60 backdrop-blur-xl rounded-3xl p-8 border border-gray-700 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
            <h2 className="text-2xl text-white font-bold mb-6 flex items-center gap-3">
                <FaCloudUploadAlt className="text-blue-500 text-3xl" /> Secure Upload
            </h2>

            <div className="space-y-6">
                {/* File Dropzone */}
                <div
                    onClick={() => fileInputRef.current.click()}
                    className="relative group border-2 border-dashed border-gray-600 hover:border-blue-500 rounded-2xl p-10 flex flex-col items-center justify-center cursor-pointer transition-all duration-300 bg-gray-900/50 hover:bg-gray-800"
                >
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                        accept="*/*"
                    />
                    {file ? (
                        <div className="text-center text-green-400">
                            <FaCheckCircle className="text-5xl mx-auto mb-3" />
                            <p className="font-semibold truncate max-w-[200px] sm:max-w-xs">{file.name}</p>
                            <p className="text-xs text-gray-400 mt-1">{(file.size / 1024).toFixed(2)} KB</p>
                        </div>
                    ) : (
                        <div className="text-center text-gray-500 group-hover:text-gray-300">
                            <FaCloudUploadAlt className="text-5xl mx-auto mb-4 text-gray-600 group-hover:text-blue-400 transition-colors" />
                            <p className="font-medium text-lg">Click or drag file to upload</p>
                            <p className="text-sm mt-2 opacity-70">Any file format up to 50MB supported</p>
                        </div>
                    )}
                </div>

                {/* Storage Tier Selection */}
                <div className="bg-gray-900/40 border border-gray-700/50 rounded-xl p-5 text-sm">
                    <p className="font-semibold text-gray-300 mb-3">Select Storage Architecture Tier:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className={`cursor-pointer rounded-lg border p-4 transition-all duration-300 ${storageTier === 'standard' ? 'border-blue-500 bg-blue-900/20' : 'border-gray-700 hover:border-gray-500'}`}>
                            <div className="flex items-center gap-3 mb-1">
                                <input type="radio" value="standard" checked={storageTier === 'standard'} onChange={() => setStorageTier('standard')} className="w-4 h-4 text-blue-500 focus:ring-blue-500 bg-gray-700 border-gray-600" />
                                <span className="font-bold text-white">Standard (IPFS Only)</span>
                            </div>
                            <p className="text-gray-400 text-xs ml-7">0% Gas Fees. Best for images, videos, large archives.</p>
                        </label>
                        <label className={`cursor-pointer rounded-lg border p-4 transition-all duration-300 ${storageTier === 'premium' ? 'border-purple-500 bg-purple-900/20' : 'border-gray-700 hover:border-gray-500'}`}>
                            <div className="flex items-center gap-3 mb-1">
                                <input type="radio" value="premium" checked={storageTier === 'premium'} onChange={() => setStorageTier('premium')} className="w-4 h-4 text-purple-500 focus:ring-purple-500 bg-gray-700 border-gray-600" />
                                <span className="font-bold text-white flex items-center gap-2">Vault Hybrid <span className="bg-purple-600/30 text-purple-400 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider">Premium</span></span>
                            </div>
                            <p className="text-gray-400 text-xs ml-7">Stores partial data natively in EVM for ultimate proof-of-existence.</p>
                        </label>
                    </div>
                </div>

                {file && (
                    <div className="bg-blue-900/20 border border-blue-800/50 rounded-xl p-4 text-sm text-blue-300 flex items-start gap-3">
                        <FaExclamationCircle className="mt-0.5 flex-shrink-0" />
                        <div>
                            <p className="font-semibold mb-1">{storageTier === 'premium' ? 'Vault Hybrid Pipeline Active' : 'Standard IPFS Pipeline Active'}</p>
                            <p>This file takes ~{Math.ceil(file.size / 10240)} encrypted chunks.</p>
                            <p className="mt-1">
                                {storageTier === 'premium' ? 'We will store exactly 1 chunk inside the smart contract, and the remainder safely on IPFS.' : 'All chunks will be stored safely off-chain via Pinata IPFS. Only the file metadata and CID are sent to the smart contract.'}
                            </p>
                        </div>
                    </div>
                )}

                {/* Encryption Key */}
                <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <FaLock className="text-gray-500" />
                    </div>
                    <input
                        type="password"
                        placeholder="Enter Encryption Key (Secret Phase)"
                        value={encryptionKey}
                        onChange={(e) => setEncryptionKey(e.target.value)}
                        disabled={isUploading}
                        className="w-full bg-gray-900 border border-gray-700 rounded-xl py-3.5 pl-11 pr-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    />
                </div>

                {/* Access Control Toggle */}
                <div className="flex items-center space-x-3 bg-gray-900/50 p-4 rounded-xl border border-gray-700">
                    <label className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" className="sr-only peer" checked={isPublic} onChange={() => setIsPublic(!isPublic)} disabled={isUploading} />
                        <div className="w-11 h-6 bg-gray-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-500"></div>
                    </label>
                    <span className="text-sm font-medium text-gray-300">
                        Make File Public (Anyone with encryption key can view)
                    </span>
                </div>

                {/* Progress Bar & Status */}
                {isUploading && (
                    <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                            <span className="text-blue-400 flex items-center gap-2">
                                <FaSpinner className="animate-spin" /> Uploading chunks to blockchain...
                            </span>
                            <span className="text-gray-400 font-mono">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-700 rounded-full h-2">
                            <div
                                className="bg-gradient-to-r from-blue-500 to-indigo-500 h-2 rounded-full transition-all duration-300"
                                style={{ width: `${progress}%` }}
                            ></div>
                        </div>
                    </div>
                )}

                {/* Messages */}
                {error && (
                    <div className="bg-red-900/50 border border-red-500/50 text-red-200 p-4 rounded-xl text-sm">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="bg-green-900/50 border border-green-500/50 text-green-200 p-4 rounded-xl text-sm flex items-center gap-2">
                        <FaCheckCircle /> {success}
                    </div>
                )}

                {/* Submit */}
                <button
                    onClick={uploadFile}
                    disabled={!file || !encryptionKey || isUploading}
                    className={`w-full py-4 rounded-xl font-bold text-lg flex justify-center items-center gap-3 transition-all duration-300 shadow-lg ${!file || !encryptionKey || isUploading
                        ? 'bg-gray-700 text-gray-500 cursor-not-allowed shadow-none'
                        : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white transform hover:-translate-y-1 hover:shadow-blue-500/25'
                        }`}
                >
                    {isUploading ? 'Encrypting & Uploading...' : 'Encrypt & Store On-Chain'}
                </button>
            </div>
        </div>
    );
};

export default FileUpload;
