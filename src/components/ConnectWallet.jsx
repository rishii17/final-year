import React from 'react';
import { useWeb3 } from '../context/Web3Context';
import { FaWallet, FaCheckCircle, FaExclamationCircle } from 'react-icons/fa';

const ConnectWallet = () => {
    const { account, chainId, connectWallet } = useWeb3();

    // Format the address for display (e.g., 0x123...456)
    const formatAddress = (address) => {
        if (!address) return '';
        return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
    };

    const getNetworkName = (id) => {
        switch (Number(id)) {
            case 1: return 'Mainnet';
            case 11155111: return 'Sepolia';
            case 1337: return 'Localhost';
            case 31337: return 'Hardhat';
            default: return `Chain ${id}`;
        }
    };

    return (
        <div className="flex items-center space-x-4">
            {account ? (
                <div className="flex items-center space-x-3 bg-gray-800 border border-gray-700 rounded-full px-4 py-2 shadow-lg backdrop-blur-md">
                    {chainId && (
                        <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 font-medium ${Number(chainId) === 11155111 || Number(chainId) === 31337
                                ? 'bg-blue-500/20 text-blue-400'
                                : 'bg-red-500/20 text-red-400'
                            }`}>
                            {Number(chainId) === 11155111 || Number(chainId) === 31337 ? (
                                <FaCheckCircle className="text-[10px]" />
                            ) : (
                                <FaExclamationCircle className="text-[10px]" />
                            )}
                            {getNetworkName(chainId)}
                        </span>
                    )}

                    <div className="flex items-center space-x-2 text-gray-300 font-mono text-sm group cursor-pointer">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-xs shadow-inner">
                            {account.substring(2, 4)}
                        </div>
                        <span className="hidden sm:inline-block tracking-wide group-hover:text-white transition-colors duration-200">
                            {formatAddress(account)}
                        </span>
                    </div>
                </div>
            ) : (
                <button
                    onClick={connectWallet}
                    className="group relative flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-2.5 px-6 rounded-full transition-all duration-300 transform hover:scale-105 shadow-[0_0_15px_rgba(79,70,229,0.4)]"
                >
                    <FaWallet className="text-blue-200 group-hover:text-white transition-colors" />
                    <span>Connect Wallet</span>

                    <div className="absolute inset-0 rounded-full border border-white/20 opacity-0 group-hover:opacity-100 group-hover:animate-pulse transition-opacity duration-300 pointer-events-none"></div>
                </button>
            )}
        </div>
    );
};

export default ConnectWallet;
