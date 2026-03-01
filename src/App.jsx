import React, { useEffect } from 'react';
import { Routes, Route, Link, useLocation, useNavigate, Navigate } from 'react-router-dom';
import { useWeb3 } from './context/Web3Context';
import ConnectWallet from './components/ConnectWallet';
import FileUpload from './components/FileUpload';
import FileList from './components/FileList';
import Dashboard from './components/Dashboard';
import { FaCheckCircle, FaCloudUploadAlt, FaFolder, FaHome } from 'react-icons/fa';
import './App.css';

function App() {
  const { account } = useWeb3();
  const location = useLocation();
  const navigate = useNavigate();

  // Redirect to dashboard if connecting wallet while on Landing
  useEffect(() => {
    if (account && location.pathname === '/') {
      navigate('/dashboard');
    }
  }, [account, location.pathname, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white font-sans selection:bg-blue-500/30 flex flex-col">

      {/* Decorative background elements */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-blue-600/20 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-indigo-600/10 rounded-full blur-[150px]"></div>
        <div className="absolute top-[20%] right-[20%] w-64 h-64 bg-purple-600/15 rounded-full blur-[100px]"></div>
      </div>

      <nav className="border-b border-gray-700/50 bg-gray-900/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link to={account ? "/dashboard" : "/"} className="flex-shrink-0 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-tr from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path>
                </svg>
              </div>
              <div>
                <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">VaultBlock</h1>
                <p className="text-[10px] text-gray-400 font-medium tracking-widest uppercase truncate hidden sm:block">Decentralized Storage</p>
              </div>
            </Link>

            {account && (
              <div className="hidden md:flex space-x-1 border border-gray-700/50 bg-gray-800/50 rounded-full p-1">
                <Link
                  to="/dashboard"
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${location.pathname === '/dashboard' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-gray-700/50'}`}
                >
                  <FaHome /> Hub
                </Link>
                <Link
                  to="/upload"
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${location.pathname === '/upload' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-gray-700/50'}`}
                >
                  <FaCloudUploadAlt /> Secure Upload
                </Link>
                <Link
                  to="/files"
                  className={`px-5 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${location.pathname.startsWith('/files') ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' : 'text-gray-400 hover:text-white hover:bg-gray-700/50'}`}
                >
                  <FaFolder /> Vault Explorer
                </Link>
              </div>
            )}

            <ConnectWallet />
          </div>
        </div>
      </nav>

      {/* Mobile Nav */}
      {account && (
        <div className="md:hidden flex justify-center mt-4 space-x-2 relative z-10 px-4">
          <Link
            to="/dashboard"
            className={`flex-1 py-2 text-center rounded-full text-sm font-medium transition-all flex justify-center items-center gap-2 ${location.pathname === '/dashboard' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400'}`}
          >
            Hub
          </Link>
          <Link
            to="/upload"
            className={`flex-1 py-2 text-center rounded-full text-sm font-medium transition-all flex justify-center items-center gap-2 ${location.pathname === '/upload' ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400'}`}
          >
            Upload
          </Link>
          <Link
            to="/files"
            className={`flex-1 py-2 text-center rounded-full text-sm font-medium transition-all flex justify-center items-center gap-2 ${location.pathname.startsWith('/files') ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg' : 'bg-gray-800 text-gray-400'}`}
          >
            Vault
          </Link>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 md:py-12 relative z-10">
        <Routes>
          <Route path="/" element={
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

              {/* SaaS Tiers Block */}
              <div className="mt-24">
                <h3 className="text-2xl font-bold mb-10 text-center text-gray-200">Flexible Storage Architectures</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left max-w-4xl mx-auto px-4">

                  {/* Standard Tier */}
                  <div className="p-8 bg-gray-900/60 rounded-3xl border border-gray-700/50 shadow-xl backdrop-blur-md relative overflow-hidden group hover:border-blue-500/50 transition-all duration-300">
                    <div className="absolute top-0 right-0 bg-gray-800 text-xs font-bold px-3 py-1 rounded-bl-xl text-gray-300 border-b border-l border-gray-700/50">Most Popular</div>
                    <h4 className="text-xl font-bold text-white mb-2">Standard Protocol</h4>
                    <p className="text-gray-400 text-sm mb-6 h-10">Optimized for large media, videos, and bulk data archiving.</p>
                    <div className="mb-6 flex items-end">
                      <span className="text-4xl font-extrabold text-white">Free</span>
                      <span className="text-gray-500 ml-2 mb-1">/ upload</span>
                    </div>
                    <ul className="space-y-3 mb-8 text-sm text-gray-300">
                      <li className="flex items-center gap-3"><FaCheckCircle className="text-blue-400 shrink-0" /> 100% IPFS Distributed Storage</li>
                      <li className="flex items-center gap-3"><FaCheckCircle className="text-blue-400 shrink-0" /> Zero Gas Cost for Data (Metadata Only)</li>
                      <li className="flex items-center gap-3"><FaCheckCircle className="text-blue-400 shrink-0" /> Ideal for Large Files (MP4, ZIP, ISO)</li>
                      <li className="flex items-center gap-3"><FaCheckCircle className="text-blue-400 shrink-0" /> AES-256 Client-Side Encryption</li>
                    </ul>
                  </div>

                  {/* Premium Tier */}
                  <div className="p-8 bg-gradient-to-b from-blue-900/20 to-purple-900/20 rounded-3xl border border-blue-500/30 shadow-2xl backdrop-blur-md relative overflow-hidden group hover:border-blue-400/80 transition-all duration-300">
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    <div className="absolute top-0 right-0 bg-gradient-to-r from-blue-600 to-purple-600 text-xs font-bold px-3 py-1 rounded-bl-xl text-white shadow-lg">Maximum Security</div>
                    <h4 className="text-xl font-bold text-white mb-2">Vault Hybrid</h4>
                    <p className="text-blue-200/70 text-sm mb-6 h-10">Anchor partial byte data natively into the Ethereum L1 blockchain.</p>
                    <div className="mb-6 flex items-end">
                      <span className="text-4xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">Gas</span>
                      <span className="text-gray-500 ml-2 mb-1">/ EVM execution</span>
                    </div>
                    <ul className="space-y-3 mb-8 text-sm text-gray-300 relative z-10">
                      <li className="flex items-center gap-3"><FaCheckCircle className="text-purple-400 shrink-0" /> Native Smart Contract Byte Storage</li>
                      <li className="flex items-center gap-3"><FaCheckCircle className="text-purple-400 shrink-0" /> Immutable Mathematical Proof of Existence</li>
                      <li className="flex items-center gap-3"><FaCheckCircle className="text-purple-400 shrink-0" /> Best for small files (Documents, Keys)</li>
                      <li className="flex items-center gap-3"><FaCheckCircle className="text-purple-400 shrink-0" /> Hybrid IPFS Fallback included</li>
                    </ul>
                  </div>

                </div>
              </div>
            </div>
          } />

          <Route path="/dashboard" element={
            account ? <Dashboard /> : <Navigate to="/" replace />
          } />

          <Route path="/upload" element={
            account ? (
              <div className="max-w-4xl mx-auto w-full animate-fade-in">
                <FileUpload onUploadSuccess={() => navigate('/files')} />
              </div>
            ) : <Navigate to="/" replace />
          } />

          <Route path="/files" element={
            account ? (
              <div className="w-full animate-fade-in">
                <FileList />
              </div>
            ) : <Navigate to="/" replace />
          } />

          {/* Catch all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <footer className="border-t border-gray-800 text-center py-6 text-sm text-gray-500 mt-auto relative z-10 px-4 pb-8">
        <p>VaultBlock Decentralized Mainnet. Secure Your Assets.</p>
      </footer>
    </div>
  );
}

export default App;
