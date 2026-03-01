// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "hardhat/console.sol";

contract DecentralizedStorage {
    struct FileMetadata {
        address owner;
        uint256 totalChunks;
        uint256 timestamp;
        bool isPublic;
        string fileName;
        uint256 fileSize;
        string fileType;
        string ipfsHash;
    }

    // Mapping from fileId to FileMetadata
    mapping(uint256 => FileMetadata) public files;
    
    // Mapping from fileId to chunkIndex to chunkData
    mapping(uint256 => mapping(uint256 => bytes)) private fileChunks;
    
    // Mapping from fileId to array of chunk indices stored on-chain
    mapping(uint256 => uint256[]) private onChainChunkIndices;

    // Mapping from fileId to userAddress to access granted
    mapping(uint256 => mapping(address => bool)) private accessControl;

    uint256 public fileCount;

    // Events
    event FileCreated(uint256 indexed fileId, address indexed owner, string fileName);
    event ChunkUploaded(uint256 indexed fileId, uint256 chunkIndex);
    event AccessGranted(uint256 indexed fileId, address indexed user);
    event AccessRevoked(uint256 indexed fileId, address indexed user);
    event PublicAccessToggled(uint256 indexed fileId, bool isPublic);

    // Modifiers
    modifier onlyOwner(uint256 _fileId) {
        require(files[_fileId].owner == msg.sender, "Not file owner");
        _;
    }

    modifier fileExists(uint256 _fileId) {
        require(_fileId > 0 && _fileId <= fileCount, "File does not exist");
        _;
    }

    struct UploadParams {
        uint256 totalChunks;
        string fileName;
        uint256 fileSize;
        string fileType;
        bool isPublic;
        string ipfsHash;
    }

    /**
     * @dev Upload a file metadata, its IPFS hash, and up to 5 on-chain chunks in a single transaction
     */
    function uploadHybridFile(
        UploadParams calldata _params,
        uint256[] calldata _chunkIndices,
        bytes[] calldata _chunkData
    ) external returns (uint256) {
        require(_params.totalChunks > 0, "Total chunks must be > 0");
        require(_chunkIndices.length == _chunkData.length, "Mismatched chunks data");
        require(_chunkIndices.length <= 5, "Too many on-chain chunks. Max 5 allowed.");
        
        fileCount++;
        uint256 newFileId = fileCount;

        files[newFileId] = FileMetadata({
            owner: msg.sender,
            totalChunks: _params.totalChunks,
            timestamp: block.timestamp,
            isPublic: _params.isPublic,
            fileName: _params.fileName,
            fileSize: _params.fileSize,
            fileType: _params.fileType,
            ipfsHash: _params.ipfsHash
        });

        // Store the selected chunks on-chain
        for (uint256 i = 0; i < _chunkIndices.length; i++) {
            uint256 idx = _chunkIndices[i];
            require(idx < _params.totalChunks, "Invalid chunk index");
            fileChunks[newFileId][idx] = _chunkData[i];
            onChainChunkIndices[newFileId].push(idx);
            
            emit ChunkUploaded(newFileId, idx);
        }

        emit FileCreated(newFileId, msg.sender, _params.fileName);
        return newFileId;
    }

    /**
     * @dev Read a chunk of data. Sender must be owner, granted access, or file must be public
     */
    function getChunk(uint256 _fileId, uint256 _chunkIndex) 
        external 
        view 
        fileExists(_fileId) 
        returns (bytes memory) 
    {
        require(_chunkIndex < files[_fileId].totalChunks, "Invalid chunk index");
        
        FileMetadata memory fileMeta = files[_fileId];
        
        bool isAuthorized = (
            fileMeta.isPublic || 
            fileMeta.owner == msg.sender || 
            accessControl[_fileId][msg.sender]
        );
        require(isAuthorized, "Unauthorized access");

        return fileChunks[_fileId][_chunkIndex];
    }
    
    /**
     * @dev Get the list of chunk indices that are stored fully on-chain
     */
    function getOnChainChunkIndices(uint256 _fileId) 
        external 
        view 
        fileExists(_fileId) 
        returns (uint256[] memory) 
    {
        FileMetadata memory fileMeta = files[_fileId];
        
        bool isAuthorized = (
            fileMeta.isPublic || 
            fileMeta.owner == msg.sender || 
            accessControl[_fileId][msg.sender]
        );
        require(isAuthorized, "Unauthorized access");

        return onChainChunkIndices[_fileId];
    }

    /**
     * @dev Grant access to a specific user for a file
     */
    function grantAccess(uint256 _fileId, address _user) 
        external 
        fileExists(_fileId) 
        onlyOwner(_fileId) 
    {
        require(_user != address(0), "Invalid address");
        accessControl[_fileId][_user] = true;
        emit AccessGranted(_fileId, _user);
    }

    /**
     * @dev Revoke access from a specific user for a file
     */
    function revokeAccess(uint256 _fileId, address _user) 
        external 
        fileExists(_fileId) 
        onlyOwner(_fileId) 
    {
        require(_user != address(0), "Invalid address");
        accessControl[_fileId][_user] = false;
        emit AccessRevoked(_fileId, _user);
    }

    /**
     * @dev Check if a user has access to a file
     */
    function hasAccess(uint256 _fileId, address _user) 
        external 
        view 
        fileExists(_fileId) 
        returns (bool) 
    {
        FileMetadata memory fileMeta = files[_fileId];
        if (fileMeta.isPublic || fileMeta.owner == _user) {
            return true;
        }
        return accessControl[_fileId][_user];
    }

    /**
     * @dev Toggle public accessibility of a file
     */
    function togglePublic(uint256 _fileId) 
        external 
        fileExists(_fileId) 
        onlyOwner(_fileId) 
    {
        files[_fileId].isPublic = !files[_fileId].isPublic;
        emit PublicAccessToggled(_fileId, files[_fileId].isPublic);
    }

    /**
     * @dev Helper to get file metadata and basic info
     */
    function getFileMetadata(uint256 _fileId) 
        external 
        view 
        fileExists(_fileId) 
        returns (FileMetadata memory) 
    {
        bool isAuthorized = (
            files[_fileId].isPublic || 
            files[_fileId].owner == msg.sender || 
            accessControl[_fileId][msg.sender]
        );
        require(isAuthorized, "Unauthorized access");
        
        return files[_fileId];
    }
}
