import React, { useEffect, useState } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { FaFileAlt, FaGlobe, FaLock, FaEye, FaShareAlt, FaTrash, FaSpinner } from 'react-icons/fa';
import FileViewer from './FileViewer';

import { useLocation } from 'react-router-dom';

const FileList = () => {
    const { account, contract } = useWeb3();
    const location = useLocation();
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [selectedFileId, setSelectedFileId] = useState(null);
    const [shareFileId, setShareFileId] = useState(null);
    const [shareAddress, setShareAddress] = useState('');
    const [sharing, setSharing] = useState(false);

    const queryParams = new URLSearchParams(location.search);
    const initialTab = queryParams.get('tab') === 'shared' ? 'shared_with_me' : 'my_files';
    const [activeTab, setActiveTab] = useState(initialTab);
    const [sharedDetails, setSharedDetails] = useState({});
    const [revoking, setRevoking] = useState('');

    const fetchFiles = async () => {
        if (!contract || !account) return;
        setLoading(true);

        try {
            // In a production app, you might want to index events using a TheGraph subgraph.
            // Here we query the blockchain directly (can be slow if fileCount is large).
            const fileCount = await contract.fileCount();
            const count = Number(fileCount);

            const fileList = [];

            for (let i = 1; i <= count; i++) {
                try {
                    // Check if user has access or is public
                    const hasAccess = await contract.hasAccess(i, account);
                    if (hasAccess) {
                        const meta = await contract.getFileMetadata(i);
                        fileList.push({
                            id: i,
                            owner: meta.owner,
                            totalChunks: Number(meta.totalChunks),
                            timestamp: Number(meta.timestamp) * 1000,
                            isPublic: meta.isPublic,
                            fileName: meta.fileName,
                            fileSize: Number(meta.fileSize),
                            fileType: meta.fileType || 'Unknown',
                            ipfsHash: meta.ipfsHash || ''
                        });
                    }
                } catch (err) {
                    // Ignore unauthorized files
                }
            }

            setFiles(fileList.sort((a, b) => b.timestamp - a.timestamp));
        } catch (error) {
            console.error("Error fetching files:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchFiles();

        // Listen for new file events to refresh
        if (contract) {
            contract.on("FileCreated", fetchFiles);
            contract.on("AccessGranted", fetchFiles);
            contract.on("PublicAccessToggled", fetchFiles);

            return () => {
                contract.off("FileCreated", fetchFiles);
                contract.off("AccessGranted", fetchFiles);
                contract.off("PublicAccessToggled", fetchFiles);
            };
        }
    }, [contract, account]);

    const togglePublic = async (fileId) => {
        try {
            const tx = await contract.togglePublic(fileId);
            await tx.wait();
            fetchFiles();
        } catch (err) {
            alert("Target file failed: " + err.message);
        }
    };

    const fetchSharedAddresses = async (id) => {
        if (!contract) return;
        try {
            const grantFilter = contract.filters.AccessGranted(id);
            const revokeFilter = contract.filters.AccessRevoked(id);

            const grantEvents = await contract.queryFilter(grantFilter);
            const revokeEvents = await contract.queryFilter(revokeFilter);

            const accessMap = {};
            const allEvents = [...grantEvents, ...revokeEvents].sort((a, b) => {
                if (a.blockNumber === b.blockNumber) {
                    return a.logIndex - b.logIndex;
                }
                return a.blockNumber - b.blockNumber;
            });

            for (const event of allEvents) {
                const isGrant = event.fragment.name === 'AccessGranted';
                const userAddress = event.args[1];
                accessMap[userAddress] = isGrant;
            }

            const activeShares = Object.keys(accessMap).filter(addr => accessMap[addr]);
            setSharedDetails(prev => ({ ...prev, [id]: activeShares }));
        } catch (error) {
            console.error("Error fetching shared addresses", error);
        }
    };

    const toggleSharePanel = (id) => {
        if (shareFileId === id) {
            setShareFileId(null);
        } else {
            setShareFileId(id);
            fetchSharedAddresses(id);
        }
    };

    const handleRevoke = async (id, address) => {
        setRevoking(address);
        try {
            const tx = await contract.revokeAccess(id, address);
            await tx.wait();
            fetchSharedAddresses(id);
        } catch (err) {
            alert("Failed to revoke: " + err.message);
        } finally {
            setRevoking('');
        }
    };

    const handleShare = async (fileId) => {
        if (!shareAddress) return;
        setSharing(true);
        try {
            const tx = await contract.grantAccess(fileId, shareAddress);
            await tx.wait();
            setShareAddress('');
            fetchSharedAddresses(fileId);
        } catch (err) {
            alert("Failed to grant access: " + err.message);
        } finally {
            setSharing(false);
        }
    };

    if (selectedFileId) {
        return <FileViewer fileId={selectedFileId} onBack={() => setSelectedFileId(null)} />;
    }

    return (
        <div className="bg-gray-800/60 backdrop-blur-xl rounded-3xl p-8 border border-gray-700 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl text-white font-bold flex items-center gap-3">
                    <FaFileAlt className="text-indigo-400" /> My Secured Files
                </h2>
                <button onClick={fetchFiles} className="text-sm text-blue-400 hover:text-blue-300">
                    Refresh List
                </button>
            </div>

            <div className="flex gap-4 mb-6 border-b border-gray-700 pb-2 overflow-x-auto">
                {['my_files', 'shared_with_me', 'public', 'all'].map(tab => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`pb-2 px-1 text-sm font-medium whitespace-nowrap transition-colors ${activeTab === tab ? 'text-blue-400 border-b-2 border-blue-400' : 'text-gray-400 hover:text-gray-300'}`}
                    >
                        {tab.replace(/_/g, ' ').toUpperCase()}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="text-center py-10 text-gray-400">Loading your files from the blockchain...</div>
            ) : files.length === 0 ? (
                <div className="text-center py-12 text-gray-500 bg-gray-900/30 rounded-2xl border border-dashed border-gray-700">
                    <FaFileAlt className="text-5xl mx-auto mb-3 opacity-20" />
                    <p>No files found in this category.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {files.filter(file => {
                        if (activeTab === 'my_files') return file.owner.toLowerCase() === account?.toLowerCase();
                        if (activeTab === 'shared_with_me') return file.owner.toLowerCase() !== account?.toLowerCase();
                        if (activeTab === 'public') return file.isPublic;
                        return true;
                    }).map((file) => (
                        <div key={file.id} className="bg-gray-900/50 hover:bg-gray-800 transition-colors rounded-2xl p-5 border border-gray-700 group">
                            <div className="flex justify-between items-start mb-3">
                                <h3 className="text-lg font-semibold text-white truncate w-3/4" title={file.fileName}>
                                    {file.fileName || `File #${file.id}`}
                                </h3>
                                <div className="flex flex-col items-end gap-1">
                                    <span className="flex gap-2">
                                        {file.isPublic ? (
                                            <span className="text-green-400 bg-green-400/10 px-2 py-1 rounded-md text-xs flex items-center gap-1" title="Public">
                                                <FaGlobe />
                                            </span>
                                        ) : (
                                            <span className="text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded-md text-xs flex items-center gap-1" title="Private">
                                                <FaLock />
                                            </span>
                                        )}
                                    </span>
                                    {file.ipfsHash && (
                                        <span className="text-blue-300 bg-blue-900/40 border border-blue-700/50 px-2 py-0.5 rounded text-[10px] font-mono shadow-sm">
                                            Hybrid IPFS
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="text-sm text-gray-400 space-y-1 mb-4">
                                <p>Size: {(file.fileSize / 1024).toFixed(2)} KB</p>
                                <p>Chunks: {file.totalChunks}</p>
                                <p>Date: {new Date(file.timestamp).toLocaleDateString()}</p>
                                {file.owner.toLowerCase() === account?.toLowerCase() ? (
                                    <p className="text-blue-400 text-xs mt-1">Owner: You</p>
                                ) : (
                                    <p className="text-purple-400 text-xs mt-1 truncate">Owner: {file.owner}</p>
                                )}
                            </div>

                            <div className="flex gap-2 mt-auto">
                                <button
                                    onClick={() => setSelectedFileId(file.id)}
                                    className="flex-1 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 py-2 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
                                >
                                    <FaEye /> View & Decrypt
                                </button>

                                {file.owner.toLowerCase() === account?.toLowerCase() && (
                                    <>
                                        <button
                                            onClick={() => togglePublic(file.id)}
                                            className="bg-gray-700 hover:bg-gray-600 text-gray-300 px-4 py-2 rounded-xl transition-colors"
                                            title="Toggle Public/Private"
                                        >
                                            {file.isPublic ? <FaLock /> : <FaGlobe />}
                                        </button>
                                        <button
                                            onClick={() => toggleSharePanel(file.id)}
                                            className="bg-gray-700 hover:bg-gray-600 text-gray-300 px-4 py-2 rounded-xl transition-colors"
                                            title="Share File"
                                        >
                                            <FaShareAlt />
                                        </button>
                                    </>
                                )}
                            </div>
                            {shareFileId === file.id && (
                                <div className="mt-4 p-4 bg-gray-800/80 rounded-xl border border-gray-600 shadow-inner">
                                    <h4 className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-3">Share Access Management</h4>

                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            placeholder="Enter ETH Address (0x...)"
                                            value={shareAddress}
                                            onChange={(e) => setShareAddress(e.target.value)}
                                            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                                        />
                                        <button
                                            onClick={() => handleShare(file.id)}
                                            disabled={sharing || !shareAddress.trim()}
                                            className="bg-blue-600 hover:bg-blue-500 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
                                        >
                                            {sharing ? <FaSpinner className="animate-spin" /> : "Grant"}
                                        </button>
                                    </div>

                                    {sharedDetails[file.id] && sharedDetails[file.id].length > 0 && (
                                        <div className="mt-5 space-y-2">
                                            <p className="text-xs text-gray-400 font-semibold mb-2">CURRENTLY SHARED WITH:</p>
                                            {sharedDetails[file.id].map(addr => (
                                                <div key={addr} className="flex justify-between items-center bg-gray-900/50 p-2.5 rounded-lg border border-gray-700/50">
                                                    <span className="text-xs text-gray-300 font-mono truncate mr-3" title={addr}>{addr}</span>
                                                    <button
                                                        onClick={() => handleRevoke(file.id, addr)}
                                                        disabled={revoking === addr}
                                                        className="text-red-400 hover:text-red-300 bg-red-400/10 hover:bg-red-400/20 px-2.5 py-1.5 rounded transition-colors"
                                                        title="Revoke Access"
                                                    >
                                                        {revoking === addr ? <FaSpinner className="animate-spin" /> : <FaTrash className="text-sm" />}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default FileList;
