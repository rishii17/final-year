import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { decryptData } from '../utils/encryption';
import { chunksToFileURL } from '../utils/fileProcessor';
import { FaArrowLeft, FaLock, FaDownload, FaEye, FaSpinner, FaExclamationTriangle, FaFileAlt, FaGlobe } from 'react-icons/fa';

const FileViewer = ({ fileId, onBack }) => {
    const { account, contract } = useWeb3();
    const [fileMeta, setFileMeta] = useState(null);
    const [encryptionKey, setEncryptionKey] = useState('');
    const [imageSrc, setImageSrc] = useState(null);
    const [loading, setLoading] = useState(true);
    const [decrypting, setDecrypting] = useState(false);
    const [error, setError] = useState('');
    const [progress, setProgress] = useState(0);

    useEffect(() => {
        const fetchMeta = async () => {
            if (!contract) return;
            try {
                setLoading(true);
                const meta = await contract.getFileMetadata(fileId);
                setFileMeta({
                    owner: meta.owner,
                    totalChunks: Number(meta.totalChunks),
                    fileName: meta.fileName,
                    fileSize: Number(meta.fileSize),
                    fileType: meta.fileType || 'image/png',
                    isPublic: meta.isPublic,
                    ipfsHash: meta.ipfsHash || ''
                });
            } catch (err) {
                setError("Error fetching file metadata. You may not have access to this file.");
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchMeta();
    }, [fileId, contract]);

    const handleDecrypt = async () => {
        if (!encryptionKey) {
            setError("Please enter the decryption key.");
            return;
        }
        setError('');
        setDecrypting(true);
        setProgress(0);

        try {
            if (!fileMeta) throw new Error("Metadata missing.");

            const decryptedChunks = [];
            const total = fileMeta.totalChunks;
            const hash = fileMeta.ipfsHash;

            console.log(`Starting retrieval of ${total} chunks for File ID: ${fileId}...`);
            setProgress(10);

            // Fetch on-chain indices
            const onChainIndicesRaw = await contract.getOnChainChunkIndices(fileId);
            const onChainIndices = onChainIndicesRaw.map(idx => Number(idx));
            console.log(`On-chain chunk indices:`, onChainIndices);

            setProgress(30);

            // Fetch IPFS JSON if exists
            let offChainChunks = {};
            if (hash) {
                console.log(`Fetching from IPFS: ${hash}`);
                const gateways = [
                    `https://gateway.pinata.cloud/ipfs/${hash}`,
                    `https://ipfs.io/ipfs/${hash}`,
                    `https://cloudflare-ipfs.com/ipfs/${hash}`,
                    `https://dweb.link/ipfs/${hash}`
                ];

                let fetched = false;
                for (const url of gateways) {
                    try {
                        const res = await fetch(url);
                        if (res.ok) {
                            offChainChunks = await res.json();
                            fetched = true;
                            break;
                        }
                    } catch (e) {
                        console.warn(`Gateway failed: ${url}`);
                    }
                }

                if (!fetched) {
                    throw new Error(`Failed to fetch IPFS payload from all gateways. Data might still be propagating.`);
                }
            }

            setProgress(60);

            for (let i = 0; i < total; i++) {
                setProgress(60 + Math.round((i / total) * 35));
                let encryptedString;

                if (onChainIndices.includes(i)) {
                    // Fetch hex chunk from blockchain
                    const hexChunk = await contract.getChunk(fileId, i);
                    if (!hexChunk || hexChunk === '0x') {
                        throw new Error(`Chunk ${i} is missing on the blockchain.`);
                    }
                    const { ethers } = await import('ethers');
                    encryptedString = ethers.toUtf8String(hexChunk);
                } else {
                    // Get from IPFS JSON
                    encryptedString = offChainChunks[i];
                    if (!encryptedString) throw new Error(`Chunk ${i} missing from IPFS payload.`);
                }

                // Decrypt 
                const decryptedBase64 = decryptData(encryptedString, encryptionKey);
                decryptedChunks.push(decryptedBase64);
            }

            setProgress(100);

            // Reconstruct image
            console.log("Reconstructing file...");
            const url = chunksToFileURL(decryptedChunks, fileMeta.fileType);
            setImageSrc(url);

        } catch (err) {
            console.error(err);
            setError(err.message || "Decryption failed. Incorrect key or corrupt data (Note: files uploaded before the array-sort patch will fail permanently).");
        } finally {
            setDecrypting(false);
        }
    };

    if (loading) return <div className="text-center py-10 text-white">Loading File details from Blockchain...</div>;
    if (error && !fileMeta) return (
        <div className="bg-gray-800 rounded-3xl p-8 border border-gray-700">
            <button onClick={onBack} className="text-gray-400 hover:text-white mb-6 flex items-center gap-2"><FaArrowLeft /> Back to Files</button>
            <div className="text-red-400 p-4 bg-red-900/30 rounded-xl border border-red-800 flex items-center gap-3">
                <FaExclamationTriangle className="text-xl" /> {error}
            </div>
        </div>
    );

    return (
        <div className="bg-gray-800/60 backdrop-blur-xl rounded-3xl p-8 border border-gray-700 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
            <button onClick={onBack} className="text-gray-400 hover:text-white mb-6 flex items-center gap-2 transition-colors">
                <FaArrowLeft /> Back to Files
            </button>

            <div className="flex justify-between items-start mb-6">
                <div>
                    <h2 className="text-3xl font-bold text-white mb-2">{fileMeta.fileName}</h2>
                    <div className="text-sm text-gray-400 space-x-4 flex">
                        <span>Size: {(fileMeta.fileSize / 1024).toFixed(2)} KB</span>
                        <span>•</span>
                        <span>Chunks: {fileMeta.totalChunks}</span>
                        <span>•</span>
                        <span className={fileMeta.isPublic ? "text-green-400" : "text-yellow-500"}>
                            {fileMeta.isPublic ? "Public File" : "Private File"}
                        </span>
                    </div>
                </div>
            </div>

            {!imageSrc ? (
                <div className="bg-gray-900/50 p-6 rounded-2xl border border-gray-700 max-w-xl mx-auto mt-8">
                    <h3 className="text-xl text-white font-semibold mb-4 flex items-center gap-2"><FaLock className="text-blue-500" /> Decrypt File Data</h3>
                    <p className="text-sm text-gray-400 mb-6">
                        This file is securely split into {fileMeta.totalChunks} encrypted chunks on the Ethereum blockchain. Enter the secret key to reconstruct it.
                    </p>

                    <div className="space-y-4">
                        <input
                            type="password"
                            placeholder="Enter Decryption Key"
                            value={encryptionKey}
                            onChange={(e) => setEncryptionKey(e.target.value)}
                            disabled={decrypting}
                            className="w-full bg-gray-800 border border-gray-600 rounded-xl py-3 px-4 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />

                        {error && <p className="text-red-400 text-sm mt-2 font-medium">{error}</p>}
                        {fileMeta.ipfsHash && (
                            <p className="text-xs text-blue-300 mt-2 flex items-center gap-1">
                                <FaGlobe className="inline" /> Hybrid File (Includes IPFS Retrieval: {fileMeta.ipfsHash})
                            </p>
                        )}

                        {decrypting && (
                            <div className="space-y-2 mt-4">
                                <div className="flex justify-between text-xs text-blue-400">
                                    <span>Fetching and decrypting chunks...</span>
                                    <span>{progress}%</span>
                                </div>
                                <div className="w-full bg-gray-700 rounded-full h-1.5">
                                    <div className="bg-blue-500 h-1.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
                                </div>
                            </div>
                        )}

                        <button
                            onClick={handleDecrypt}
                            disabled={!encryptionKey || decrypting}
                            className={`w-full py-3 rounded-xl font-bold transition-all shadow-lg flex items-center justify-center gap-2 mt-4 ${!encryptionKey || decrypting
                                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                                : 'bg-blue-600 hover:bg-blue-500 text-white transform hover:-translate-y-0.5'
                                }`}
                        >
                            {decrypting ? <><FaSpinner className="animate-spin" /> Processing...</> : <><FaEye /> Retrieve & Decrypt</>}
                        </button>
                    </div>
                </div>
            ) : (
                <div className="mt-8 animate-fadeIn">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-lg font-semibold text-green-400 flex items-center gap-2"><FaEye /> Decryption Successful</h3>
                        <a
                            href={imageSrc}
                            download={fileMeta.fileName}
                            className="bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/50 text-indigo-300 px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 text-sm"
                        >
                            <FaDownload /> Download Original
                        </a>
                    </div>
                    <div className="bg-gray-900 p-4 rounded-2xl border border-gray-700 w-full flex justify-center backdrop-blur-md shadow-inner overflow-hidden">
                        {fileMeta.fileType.startsWith('image/') ? (
                            <img src={imageSrc} alt="Decrypted file" className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-2xl" />
                        ) : (
                            <div className="py-20 text-center text-gray-400">
                                <FaFileAlt className="text-6xl mx-auto mb-4 opacity-50" />
                                <p>File decrypted. Please use the download button to view.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default FileViewer;
