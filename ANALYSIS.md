# Decentralized File Storage Analysis

## 1. Gas Estimation Discussion

Storing arbitrary data directly on the Ethereum blockchain is expensive. The main cost driver is the `SSTORE` opcode, which costs 20,000 gas to initialize a new storage slot (32 bytes) and 2,900 gas to modify it.

### Cost breakdown for a 10KB chunk:
- 10KB = 10,240 bytes.
- This requires 320 slots of 32 bytes each.
- **`bytes` array** vs **`bytes32`**: 
  - Using `mapping(uint256 => bytes)` is flexible but incurs dynamic array overhead. 
  - Using `mapping(uint256 => bytes32)` could save slightly on framing overhead but makes chunk reconstruction more complex. The standard dynamic `bytes` array is preferred for practical file storage.
- Storage Cost: 320 slots * ~20,000 gas = **6,400,000 gas**.
- Base transaction cost: 21,000 gas.
- Call data cost (16 gas per non-zero byte): 10,240 * 16 = **163,840 gas**.
- Total Estimated Gas per 10KB chunk: **~6.6 million gas.**

At 15 gwei gas price, 6.6 million gas = ~0.099 ETH. 
If ETH is $3000, **one 10KB chunk costs ~$300 USD** to store directly on Ethereum Mainnet.

### Using Events instead of Storage:
Storing data in transaction events (`LOG` opcode) costs only 8 gas per byte.
- 10KB event logging = ~80,000 gas.
- This is nearly **100x cheaper**.
- **Drawback:** Smart contracts cannot natively read event data once emitted. It can only be read off-chain (e.g., heavily relying on the frontend/RPC node to reconstruct it).

## 2. Scalability Limits and Maximum File Size

### Ethereum Block Gas Limit
The current block gas limit on Ethereum mainnet is 30 million gas.
- If one 10KB chunk costs 6.6 million gas to store in state, a single transaction can fit at most **~4.5 chunks (45KB)** before hitting the block gas limit.
- Therefore, the **maximum feasible chunk size** per transaction is bounded strictly around ~40KB.
- To upload a 1MB image, you would need exactly 100 chunks of 10KB, requiring 100 separate transactions. This would take several minutes to confirm and cost a massive fortune (~$30,000 on L1).

## 3. Comparison with IPFS-based Approach

| Feature | On-Chain Storage (Our implementation) | IPFS + On-Chain Hash |
|---|---|---|
| **Storage Cost** | Astronomically high ($30M/GB) | Very low / Free (if pinned yourself) |
| **Persistence** | Guaranteed permanently by all nodes | Depends on pinning (Filecoin/Pinata) |
| **Immutability** | Absolute | Content-addressable (Hash guarantees immutability) |
| **Throughput limits**| Extremely constrained (45KB max per tx) | Effectively unlimited file sizes |
| **Privacy / Encryption**| Required (All data is public on L1) | Strongly Recommended |

**Why full on-chain storage is expensive:** 
Ethereum is fundamentally a distributed state machine meant for financial settlement and logic computation, not a file server. Every full node must replicate and store your 10KB chunk in SSD state databases forever, creating significant chain bloat.

## 4. Hybrid Architecture Suggestion (Best Practice)

For a production environment, the canonical approach is a **Hybrid Architecture**:
1. Frontend encrypts the file (AES).
2. Frontend uploads the encrypted file blob directly to IPFS or Arweave.
3. The upload returns a Content Identifier (CID) hash.
4. Smart Contract stores only the CID (e.g., `ipfs://Qm...`) and the access control mapping.
5. Storage cost reduces to 1 `SSTORE` (20,000 gas), making it affordable and instantly scalable to any file size.

## 5. Layer 2 Recommendation

If full on-chain data *must* be maintained for absolute data availability without off-chain networks, you should strongly consider **Layer 2 (L2) Rollups**:
* **Polygon (PoS):** Gas limits are higher and base fees are fractions of a cent. 6M gas costs ~0.1 MATIC (<$0.10).
* **Arbitrum / Optimism (Rollups):** Using EIP-4844 (Proto-Danksharding), calldata and blobs are significantly cheaper. You can store data as L2 calldata for fractions of a cent, avoiding L1 state execution costs entirely.

## Smart Contract Pseudocode Overview

```solidity
contract DecentralizedStorage {
    struct File { address owner; uint totalChunks; bool isPublic; }
    mapping(uint => File) files;
    mapping(uint => mapping(uint => bytes)) fileChunks;
    mapping(uint => mapping(address => bool)) accessControl;
    
    // Core logic
    function uploadChunk(uint fileId, uint chunkId, bytes data) {
         require(msg.sender == files[fileId].owner);
         fileChunks[fileId][chunkId] = data;
    }
    
    function getChunk(uint fileId, uint chunkId) returns (bytes) {
         require(files[fileId].isPublic || accessControl[fileId][msg.sender]);
         return fileChunks[fileId][chunkId];
    }
}
```
