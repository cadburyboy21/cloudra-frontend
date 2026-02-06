import { useState, useEffect, useRef } from 'react';
import { FiX, FiCopy, FiCheck, FiClock, FiLock, FiGlobe, FiUserPlus, FiUserMinus, FiMail, FiSearch, FiChevronDown } from 'react-icons/fi';
import api from '../services/api';
import { toast } from 'react-toastify';

const ShareModal = ({ isOpen, onClose, item, type }) => {
    const [isPublic, setIsPublic] = useState(item?.isPublic || false);
    const [expiresIn, setExpiresIn] = useState('');
    const [shareLink, setShareLink] = useState('');
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    // User searching/sharing state
    const [searchEmail, setSearchEmail] = useState('');
    const [searchResults, setSearchResults] = useState([]);
    const [sharedWith, setSharedWith] = useState([]);
    const [searching, setSearching] = useState(false);
    const searchTimeout = useRef(null);

    useEffect(() => {
        if (isOpen && item) {
            fetchShareSettings();
        }
    }, [isOpen, item]);

    const fetchShareSettings = async () => {
        try {
            const res = await api.get(`/${type}s/${item._id}/share`, { params: { type } });
            const { data } = res.data;
            setIsPublic(data.isPublic);
            setShareLink(data.shareLink || '');
            setSharedWith(data.sharedWith || []);
            // Expiry is handled separately or not stored in a way we want to pre-fill here? 
            // In a real app we'd fetch the actual expiry date and show it.
        } catch (err) {
            console.error("Failed to fetch share settings", err);
        }
    };

    const handleShare = async () => {
        setLoading(true);
        try {
            const endpoint = type === 'file' ? `/files/${item._id}/share` : `/folders/${item._id}/share`;
            const res = await api.post(endpoint, {
                isPublic,
                expiresIn: expiresIn || null
            });

            setShareLink(res.data.data.shareLink);
            toast.success("Sharing settings updated");
        } catch (err) {
            toast.error("Failed to update sharing settings");
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (val) => {
        setSearchEmail(val);
        if (searchTimeout.current) clearTimeout(searchTimeout.current);

        if (val.length < 2) {
            setSearchResults([]);
            return;
        }

        searchTimeout.current = setTimeout(async () => {
            setSearching(true);
            try {
                const res = await api.get('/users/search', { params: { email: val } });
                setSearchResults(res.data.data);
            } catch (err) {
                console.error("Search failed", err);
            } finally {
                setSearching(false);
            }
        }, 300);
    };

    const addUser = async (email) => {
        try {
            const endpoint = type === 'file' ? `/files/${item._id}/share/user` : `/folders/${item._id}/share/user`;
            const res = await api.post(endpoint, { email, type });
            setSharedWith(res.data.data);
            setSearchEmail('');
            setSearchResults([]);
            toast.success(`Access granted to ${email}`);
        } catch (err) {
            toast.error(err.response?.data?.error || "Failed to add user");
        }
    };

    const removeUser = async (userId) => {
        try {
            const endpoint = type === 'file' ? `/files/${item._id}/share/user/${userId}` : `/folders/${item._id}/share/user/${userId}`;
            const res = await api.delete(endpoint, { data: { type } });
            setSharedWith(res.data.data);
            toast.info("Access revoked");
        } catch (err) {
            toast.error("Failed to remove user");
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(shareLink);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
        toast.info("Link copied to clipboard");
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[300] bg-black bg-opacity-70 flex items-center justify-center p-4 backdrop-blur-md">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden animate-in fade-in zoom-in duration-300">
                {/* Header */}
                <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-gray-50 to-white">
                    <div>
                        <h2 className="text-2xl font-black text-gray-800">Share "{type === 'file' ? item.fileName : item.name}"</h2>
                        <p className="text-sm text-gray-400 mt-1">Manage who can see or edit this {type}</p>
                    </div>
                    <button onClick={onClose} className="p-3 hover:bg-red-50 hover:text-red-500 rounded-2xl transition-all group">
                        <FiX size={24} className="text-gray-400 group-hover:rotate-90 transition-transform" />
                    </button>
                </div>

                <div className="p-8 space-y-8 max-h-[70vh] overflow-y-auto">
                    {/* Add People */}
                    <div className="space-y-4">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center">
                            <FiUserPlus className="mr-2 text-blue-500" /> Invite People
                        </label>
                        <div className="relative">
                            <div className="flex items-center bg-gray-50 border-2 border-transparent focus-within:border-blue-500 rounded-2xl p-4 transition-all shadow-inner">
                                <FiMail className="text-gray-400 mr-3" />
                                <input
                                    type="text"
                                    placeholder="Enter email address..."
                                    value={searchEmail}
                                    onChange={(e) => handleSearch(e.target.value)}
                                    className="bg-transparent flex-1 text-sm font-semibold outline-none text-gray-800 placeholder-gray-300"
                                />
                                {searching && <div className="animate-spin rounded-full h-4 w-4 border-2 border-blue-500 border-t-transparent"></div>}
                            </div>

                            {searchResults.length > 0 && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 z-10 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                    {searchResults.map(user => (
                                        <button
                                            key={user._id}
                                            onClick={() => addUser(user.email)}
                                            className="w-full p-4 flex items-center hover:bg-blue-50 transition-colors text-left"
                                        >
                                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold mr-4">
                                                {user.firstName[0]}{user.lastName[0]}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-gray-800">{user.firstName} {user.lastName}</p>
                                                <p className="text-xs text-gray-400 font-medium">{user.email}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Shared With List */}
                    {sharedWith.length > 0 && (
                        <div className="space-y-4">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center">
                                <FiSearch className="mr-2 text-indigo-500" /> People with access
                            </label>
                            <div className="space-y-3">
                                {sharedWith.map(user => (
                                    <div key={user._id} className="flex items-center justify-between p-4 bg-white border border-gray-100 rounded-2xl hover:border-indigo-100 transition-all shadow-sm">
                                        <div className="flex items-center space-x-4">
                                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-500 font-black text-sm">
                                                {user.firstName[0]}{user.lastName[0]}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-gray-800">{user.firstName} {user.lastName}</p>
                                                <p className="text-xs text-gray-400">{user.email}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => removeUser(user._id)}
                                            className="p-2 hover:bg-red-50 text-red-400 hover:text-red-500 rounded-xl transition-all"
                                            title="Revoke access"
                                        >
                                            <FiUserMinus size={18} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Access Level Toggle */}
                    <div className="space-y-4">
                        <label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center">
                            <FiLock className="mr-2 text-blue-600" /> General Access
                        </label>
                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setIsPublic(false)}
                                className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center space-y-3 ${!isPublic ? 'border-blue-600 bg-blue-50/50 shadow-lg shadow-blue-100/50' : 'border-gray-50 hover:border-gray-100 text-gray-400'}`}
                            >
                                <div className={`p-4 rounded-2xl ${!isPublic ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-gray-100 text-gray-400'}`}>
                                    <FiLock size={24} />
                                </div>
                                <div className="text-center">
                                    <span className={`block text-sm font-black ${!isPublic ? 'text-blue-700' : 'text-gray-500'}`}>Restricted</span>
                                    <span className="text-[10px] font-medium text-gray-400">Only invited people</span>
                                </div>
                            </button>
                            <button
                                onClick={() => setIsPublic(true)}
                                className={`p-6 rounded-3xl border-2 transition-all flex flex-col items-center space-y-3 ${isPublic ? 'border-green-600 bg-green-50/50 shadow-lg shadow-green-100/50' : 'border-gray-50 hover:border-gray-100 text-gray-400'}`}
                            >
                                <div className={`p-4 rounded-2xl ${isPublic ? 'bg-green-600 text-white shadow-lg shadow-green-200' : 'bg-gray-100 text-gray-400'}`}>
                                    <FiGlobe size={24} />
                                </div>
                                <div className="text-center">
                                    <span className={`block text-sm font-black ${isPublic ? 'text-green-700' : 'text-gray-500'}`}>Public</span>
                                    <span className="text-[10px] font-medium text-gray-400">Anyone with the link</span>
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* Expiry & Actions */}
                    <div className="flex flex-col md:flex-row gap-6">
                        <div className="flex-1 space-y-3">
                            <label className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center">
                                <FiClock className="mr-2" /> Link Expiry
                            </label>
                            <div className="relative">
                                <select
                                    value={expiresIn}
                                    onChange={(e) => setExpiresIn(e.target.value)}
                                    className="w-full p-4 bg-gray-50 border-2 border-transparent focus:border-blue-500 rounded-2xl text-sm text-gray-900 font-bold outline-none transition-all cursor-pointer appearance-none"
                                >
                                    <option value="" className="text-gray-900">Permanent Link</option>
                                    <option value="1" className="text-gray-900">1 Hour</option>
                                    <option value="24" className="text-gray-900">1 Day</option>
                                    <option value="168" className="text-gray-900">7 Days</option>
                                    <option value="720" className="text-gray-900">30 Days</option>
                                </select>
                                <FiChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col justify-end">
                            <button
                                onClick={handleShare}
                                disabled={loading}
                                className="w-full p-4 bg-gray-900 text-white font-black rounded-2xl hover:bg-black transition-all shadow-xl shadow-gray-200 disabled:opacity-50 flex items-center justify-center space-x-2"
                            >
                                {loading ? (
                                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                                ) : (
                                    <>
                                        <span>Apply Settings</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Share Link Field */}
                    {shareLink && (
                        <div className="space-y-3 p-6 bg-blue-50 rounded-3xl border-2 border-blue-100 animate-in slide-in-from-bottom-2 duration-500">
                            <label className="text-xs font-bold text-blue-600 uppercase tracking-widest">Your Private Link</label>
                            <div className="flex items-center space-x-3">
                                <input
                                    type="text"
                                    readOnly
                                    value={shareLink}
                                    className="flex-1 p-3 bg-white border border-blue-100 rounded-xl text-[10px] font-mono font-bold text-blue-800 truncate focus:outline-none"
                                />
                                <button
                                    onClick={copyToClipboard}
                                    className="p-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
                                >
                                    {copied ? <FiCheck size={18} /> : <FiCopy size={18} />}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Tip */}
                <div className="p-6 bg-gray-50 border-t border-gray-100 text-center">
                    <p className="text-[10px] font-bold text-gray-400 flex items-center justify-center uppercase tracking-widest">
                        <FiLock className="mr-2" /> Secure Peer-to-Peer Sharing powered by Cloudra
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ShareModal;
