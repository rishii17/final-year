import React, { useState } from 'react';
import { useWeb3 } from './context/Web3Context';
import ConnectWallet from './components/ConnectWallet';
import FileUpload from './components/FileUpload';
import FileList from './components/FileList';
import './App.css';

function App() {
  const { account } = useWeb3();
  const [activeTab, setActiveTab] = useState('upload');

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white font-sans selection:bg-blue-500/30">

      {/* Decorative background elements */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-indigo-600/10 rounded-full blur-[150px]"></div>
        <div className="absolute top-[20%] right-[20%] w-64 h-64 bg-purple-600/15 rounded-full blur-[100px]"></div>
      </div>

      <nav className="border-b border-gray-700/50 bg-gray-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex-shrink-0 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">VaultBlock</h1>
                <p className="text-[10px] text-gray-400 font-medium tracking-widest uppercase truncate hidden sm:block">Decentralized Chunk Storage</p>
              </div>
            </div>

            {account && (
              <div className="hidden md:flex space-x-1 border border-gray-700/50 bg-gray-800/50 rounded-full p-1">
                <button
                  onClick={() => setActiveTab('upload')}
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 ${activeTab === 'upload' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-gray-700/50'}`}
                >
                  Upload File
                </button>
                <button
                  onClick={() => setActiveTab('files')}
                  className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-300 ${activeTab === 'files' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-gray-700/50'}`}
                >
                  My Files
                </button>
              </div>
            )}

            <ConnectWallet />
          </div>
        </div>
      </nav>

      {account && (
        <div className="md:hidden flex justify-center mt-4 space-x-2 relative z-10 px-4">
          <button
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-2 rounded-full text-sm font-medium transition-all duration-300 ${activeTab === 'upload' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white' : 'bg-gray-800 text-gray-400'}`}
          >
            Upload
          </button>
          <button
            onClick={() => setActiveTab('files')}
            className={`flex-1 py-2 rounded-full text-sm font-medium transition-all duration-300 ${activeTab === 'files' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white' : 'bg-gray-800 text-gray-400'}`}
          >
            My Files
          </button>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 relative z-10 min-h-[70vh]">
        {!account ? (
          <div className="text-center py-10 sm:py-20 animate-fade-in-up">
            <h2 className="text-5xl md:text-6xl font-extrabold mb-6 tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400">
              Own Your Data. <br /> Truly.
            </h2>
            <p className="text-lg md:text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed px-4">
              VaultBlock splits your files into encrypted shards and stores them permanently on the Ethereum blockchain. No centralized servers. No points of failure.
            </p>
            <div className="flex justify-center flex-col items-center gap-4">
              <ConnectWallet />
              <p className="text-xs text-gray-500 uppercase tracking-widest mt-2">Connect MetaMask to begin</p>
            </div>

            {/* Feats block */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 text-left px-4">
              <div className="p-6 bg-gray-900/40 rounded-3xl border border-gray-700/50 shadow-sm backdrop-blur-sm">
                <div className="w-12 h-12 bg-blue-500/10 text-blue-400 rounded-2xl flex items-center justify-center mb-4 text-xl">1</div>
                <h3 className="font-semibold text-lg mb-2">AES-256 Encryption</h3>
                <p className="text-sm text-gray-400 leading-relaxed">Files are military-grade encrypted in your browser before ever touching the network.</p>
              </div>
              <div className="p-6 bg-gray-900/40 rounded-3xl border border-gray-700/50 shadow-sm backdrop-blur-sm">
                <div className="w-12 h-12 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center mb-4 text-xl">2</div>
                <h3 className="font-semibold text-lg mb-2">Chunk Sharding</h3>
                <p className="text-sm text-gray-400 leading-relaxed">Large files are split into efficient 10KB shards to bypass EVM maximum transaction sizes.</p>
              </div>
              <div className="p-6 bg-gray-900/40 rounded-3xl border border-gray-700/50 shadow-sm backdrop-blur-sm">
                <div className="w-12 h-12 bg-purple-500/10 text-purple-400 rounded-2xl flex items-center justify-center mb-4 text-xl">3</div>
                <h3 className="font-semibold text-lg mb-2">Pure L1 Storage</h3>
                <p className="text-sm text-gray-400 leading-relaxed">Zero dependencies on IPFS or Filecoin. Shards are stored directly in smart contract state.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in transition-all duration-300">
            {activeTab === 'upload' ? (
              <FileUpload onUploadSuccess={() => setActiveTab('files')} />
            ) : (
              <FileList />
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-gray-800 text-center py-8 text-sm text-gray-500 mt-20 relative z-10 px-4">
        <p>Warning: Storing large files directly on Ethereum Mainnet is highly cost-prohibitive. Intended for Layer-2 networks or small critical data preservation.</p>
      </footer>
    </div>
  );
}

export default App;
