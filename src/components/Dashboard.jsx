import React from 'react';
import { Link } from 'react-router-dom';
import { FaCloudUploadAlt, FaFolderOpen, FaShareAlt, FaShieldAlt, FaServer, FaChartLine } from 'react-icons/fa';
import { useWeb3 } from '../context/Web3Context';

const Dashboard = () => {
    const { account } = useWeb3();

    return (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in-up">

            {/* Header Section */}
            <div className="mb-12">
                <h1 className="text-4xl font-extrabold text-white mb-4">Command Center</h1>
                <p className="text-gray-400 text-lg">Welcome back. Matrix connected to <span className="text-blue-400 font-mono text-sm bg-blue-900/30 px-2 py-1 rounded">{account ? `${account.substring(0, 6)}...${account.substring(account.length - 4)}` : 'Unknown User'}</span></p>
            </div>

            {/* Quick Actions Grid */}
            <h2 className="text-xl font-bold text-gray-200 mb-6 flex items-center gap-2"><FaChartLine className="text-blue-500" /> Core Operations</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">

                {/* Upload Action */}
                <Link to="/upload" className="group p-6 bg-gray-800/50 hover:bg-gray-800 rounded-3xl border border-gray-700/50 shadow-lg hover:border-blue-500/50 transition-all duration-300 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl group-hover:bg-blue-500/20 transition-all"></div>
                    <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform">
                        <FaCloudUploadAlt className="text-2xl text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">Secure Upload</h3>
                    <p className="text-gray-400 text-sm">Encrypt and shard your files across IPFS and Ethereum using our Hybrid Architecture.</p>
                </Link>

                {/* My Files Action */}
                <Link to="/files" className="group p-6 bg-gray-800/50 hover:bg-gray-800 rounded-3xl border border-gray-700/50 shadow-lg hover:border-purple-500/50 transition-all duration-300 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl group-hover:bg-purple-500/20 transition-all"></div>
                    <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-pink-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-purple-500/20 group-hover:scale-110 transition-transform">
                        <FaFolderOpen className="text-2xl text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">My Vault</h3>
                    <p className="text-gray-400 text-sm">Access, decrypt, and download your secured assets. Manage public/private visibility.</p>
                </Link>

                {/* Share Action */}
                <Link to="/files?tab=shared" className="group p-6 bg-gray-800/50 hover:bg-gray-800 rounded-3xl border border-gray-700/50 shadow-lg hover:border-green-500/50 transition-all duration-300 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-green-500/10 rounded-full blur-3xl group-hover:bg-green-500/20 transition-all"></div>
                    <div className="w-14 h-14 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-green-500/20 group-hover:scale-110 transition-transform">
                        <FaShareAlt className="text-2xl text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-white mb-2">Access Control</h3>
                    <p className="text-gray-400 text-sm">Cryptographically share your files with specific Ethereum addresses or revoke access.</p>
                </Link>

            </div>

            {/* Platform Capabilities Explanation */}
            <h2 className="text-xl font-bold text-gray-200 mb-6">Platform Capabilities</h2>
            <div className="bg-gray-900/40 rounded-3xl border border-gray-700/50 p-8 backdrop-blur-sm">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">

                    <div className="flex gap-4">
                        <div className="w-12 h-12 shrink-0 bg-indigo-500/20 rounded-xl flex items-center justify-center border border-indigo-500/30">
                            <FaShieldAlt className="text-xl text-indigo-400" />
                        </div>
                        <div>
                            <h4 className="text-lg font-bold text-white mb-2">Military-Grade Privacy</h4>
                            <p className="text-sm text-gray-400 leading-relaxed">
                                Every file is chopped into fragments and encrypted locally in your browser using AES-256 before upload. Even if IPFS nodes were compromised, your data reads as mathematical gibberish without your secret key.
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-4">
                        <div className="w-12 h-12 shrink-0 bg-blue-500/20 rounded-xl flex items-center justify-center border border-blue-500/30">
                            <FaServer className="text-xl text-blue-400" />
                        </div>
                        <div>
                            <h4 className="text-lg font-bold text-white mb-2">The Hybrid Matrix</h4>
                            <p className="text-sm text-gray-400 leading-relaxed">
                                Choose between 0-gas IPFS archival for massive media files, or Vault Hybrid to natively embed single encrypted chunks into EVM smart contract logic for immutable proof-of-existence.
                            </p>
                        </div>
                    </div>

                </div>
            </div>

        </div>
    );
};

export default Dashboard;
