import React, { createContext, useState, useEffect, useContext } from 'react';
import { ethers } from 'ethers';

const Web3Context = createContext();

export const useWeb3 = () => useContext(Web3Context);

export const Web3Provider = ({ children }) => {
    const [account, setAccount] = useState(null);
    const [provider, setProvider] = useState(null);
    const [signer, setSigner] = useState(null);
    const [contract, setContract] = useState(null);
    const [chainId, setChainId] = useState(null);

    // You will replace this with your deployed contract address later
    const CONTRACT_ADDRESS = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // First deployed hardhat address

    // Dummy ABI for initialization before compilation
    // In a real app, you'd import the compiled ABI from the artifacts folder
    // import DecentralizedStorage from '../artifacts/contracts/DecentralizedStorage.sol/DecentralizedStorage.json';
    const getContractABI = () => {
        try {
            const artifact = require('../artifacts/contracts/DecentralizedStorage.sol/DecentralizedStorage.json');
            return artifact.abi;
        } catch (e) {
            console.warn("Artifacts not yet compiled. Use fallback ABI or wait for compilation.");
            return [
                "function fileCount() external view returns (uint256)",
                "function uploadHybridFile(tuple(uint256 totalChunks, string fileName, uint256 fileSize, string fileType, bool isPublic, string ipfsHash), uint256[], bytes[]) external returns (uint256)",
                "function getChunk(uint256,uint256) external view returns (bytes)",
                "function getOnChainChunkIndices(uint256) external view returns (uint256[])",
                "function getFileMetadata(uint256) external view returns (tuple(address owner,uint256 totalChunks,uint256 timestamp,bool isPublic,string fileName,uint256 fileSize,string fileType,string ipfsHash))",
                "function togglePublic(uint256) external",
                "function grantAccess(uint256,address) external",
                "function revokeAccess(uint256,address) external",
                "function hasAccess(uint256,address) external view returns (bool)",
                "event FileCreated(uint256 indexed fileId, address indexed owner, string fileName)",
                "event ChunkUploaded(uint256 indexed fileId, uint256 chunkIndex)",
                "event AccessGranted(uint256 indexed fileId, address indexed user)",
                "event AccessRevoked(uint256 indexed fileId, address indexed user)"
            ];
        }
    };

    const initEthers = async () => {
        if (window.ethereum) {
            try {
                const web3Provider = new ethers.BrowserProvider(window.ethereum);
                setProvider(web3Provider);

                const accounts = await web3Provider.listAccounts();
                if (accounts.length > 0) {
                    setAccount(accounts[0].address);
                    const web3Signer = await web3Provider.getSigner();
                    setSigner(web3Signer);

                    const network = await web3Provider.getNetwork();
                    setChainId(network.chainId);

                    const storageContract = new ethers.Contract(CONTRACT_ADDRESS, getContractABI(), web3Signer);
                    setContract(storageContract);
                }

                // Listen for account changes
                window.ethereum.on('accountsChanged', handleAccountsChanged);
                window.ethereum.on('chainChanged', handleChainChanged);
            } catch (error) {
                console.error("Error initializing ethers", error);
            }
        } else {
            console.log("MetaMask not installed");
        }
    };

    useEffect(() => {
        initEthers();
        return () => {
            if (window.ethereum) {
                window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
                window.ethereum.removeListener('chainChanged', handleChainChanged);
            }
        };
    }, []);

    const handleAccountsChanged = async (accounts) => {
        if (accounts.length === 0) {
            setAccount(null);
            setSigner(null);
            setContract(null);
        } else if (accounts[0] !== account) {
            setAccount(accounts[0]);
            if (provider) {
                const newSigner = await provider.getSigner();
                setSigner(newSigner);
                const storageContract = new ethers.Contract(CONTRACT_ADDRESS, getContractABI(), newSigner);
                setContract(storageContract);
            }
        }
    };

    const handleChainChanged = () => {
        window.location.reload();
    };

    const connectWallet = async () => {
        if (window.ethereum) {
            try {
                const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
                handleAccountsChanged(accounts);
            } catch (error) {
                console.error("User rejected request");
            }
        } else {
            alert("Please install MetaMask!");
        }
    };

    const value = {
        account,
        provider,
        signer,
        contract,
        chainId,
        connectWallet
    };

    return (
        <Web3Context.Provider value={value}>
            {children}
        </Web3Context.Provider>
    );
};
