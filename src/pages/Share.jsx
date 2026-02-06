import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import { FiDownload, FiFile, FiFolder, FiLock, FiAlertCircle, FiEye, FiClock, FiInfo } from 'react-icons/fi';
import { format } from 'date-fns';

const Share = () => {
    const { token } = useParams();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [shareData, setShareData] = useState(null);

    useEffect(() => {
        const fetchSharedItem = async () => {
            try {
                const res = await api.get(`/share/${token}`);
                setShareData(res.data.data);
            } catch (err) {
                setError(err.response?.data?.error || "This share link is invalid or has expired.");
            } finally {
                setLoading(false);
            }
        };

        fetchSharedItem();
    }, [token]);

    if (loading) return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-500 font-medium">Loading secure link...</p>
        </div>
    );

    if (error) return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
            <div className="bg-white p-10 rounded-3xl shadow-xl max-w-md w-full text-center border border-red-100">
                <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
                    <FiAlertCircle className="text-red-500 text-4xl" />
                </div>
                <h1 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h1>
                <p className="text-gray-500 mb-8">{error}</p>
                <Link to="/login" className="inline-block bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-200">
                    Back to Cloudra
                </Link>
            </div>
        </div>
    );

    const { type, item, subItems } = shareData;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4 py-20">
            <div className="bg-white rounded-3xl shadow-2xl overflow-hidden max-w-4xl w-full flex flex-col md:flex-row border border-gray-100">
                {/* Left Side: Preview or Icon */}
                <div className="md:w-1/2 bg-gray-100 flex items-center justify-center p-12 relative overflow-hidden group">
                    <div className="absolute top-4 left-4 flex space-x-2">
                        <span className="bg-blue-600 text-white text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider shadow-sm">
                            {type}
                        </span>
                        {item.shareExpiresAt && (
                            <span className="bg-orange-500 text-white text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-wider shadow-sm flex items-center">
                                <FiClock className="mr-1" /> Expiring Soon
                            </span>
                        )}
                    </div>

                    {type === 'file' && item.fileType.startsWith('image/') ? (
                        <img
                            src={item.cloudinaryUrl}
                            alt={item.fileName}
                            className="max-w-full max-h-[400px] object-contain rounded-xl shadow-lg group-hover:scale-105 transition-transform duration-500"
                        />
                    ) : (
                        <div className="text-center">
                            <div className="p-10 bg-white rounded-full shadow-inner mb-6 mx-auto inline-block">
                                {type === 'file' ? (
                                    <FiFile className="text-blue-500 text-7xl" />
                                ) : (
                                    <FiFolder className="text-blue-500 text-7xl" />
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* Right Side: Details & Actions */}
                <div className="md:w-1/2 p-10 flex flex-col bg-white">
                    <div className="mb-auto">
                        <h1 className="text-3xl font-black text-gray-800 mb-2 leading-tight">
                            {type === 'file' ? item.fileName : item.name}
                        </h1>
                        <p className="text-gray-400 text-sm mb-8 flex items-center italic">
                            Shared by <span className="font-bold text-gray-600 mx-1">{item.owner.name}</span>
                        </p>

                        <div className="space-y-4 mb-10">
                            <div className="flex items-center text-gray-600 bg-gray-50 p-4 rounded-xl border border-gray-100">
                                <FiInfo className="mr-3 text-blue-500" />
                                <div>
                                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">Size</p>
                                    <p className="text-sm font-semibold">
                                        {type === 'file' ? `${(item.fileSize / 1024 / 1024).toFixed(2)} MB` : `${subItems.files.length + subItems.folders.length} items`}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center text-gray-600 bg-gray-50 p-4 rounded-xl border border-gray-100">
                                <FiClock className="mr-3 text-green-500" />
                                <div>
                                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-widest">Created</p>
                                    <p className="text-sm font-semibold">{format(new Date(item.createdAt), 'PPp')}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {type === 'file' ? (
                            <a
                                href={item.cloudinaryUrl}
                                download={item.fileName}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full flex items-center justify-center bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 group"
                            >
                                <FiDownload className="mr-2 group-hover:translate-y-1 transition-transform" /> Download File
                            </a>
                        ) : (
                            <button className="w-full flex items-center justify-center bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-100">
                                <FiEye className="mr-2" /> View Folder Contents
                            </button>
                        )}
                        <p className="text-[10px] text-center text-gray-400 mt-4 px-10">
                            Cloudra secure sharing ensures your data is only accessible to those with the unique link.
                        </p>
                    </div>
                </div>
            </div>

            {/* If folder, show sub items below */}
            {type === 'folder' && (
                <div className="max-w-4xl w-full mt-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {subItems.folders.map(f => (
                        <div key={f._id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center hover:shadow-md transition-shadow">
                            <FiFolder className="text-blue-500 mr-3 text-xl" />
                            <span className="truncate text-sm font-semibold text-gray-700">{f.name}</span>
                        </div>
                    ))}
                    {subItems.files.map(f => (
                        <div key={f._id} className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex items-center hover:shadow-md transition-shadow">
                            <FiFile className="text-blue-500 mr-3 text-xl" />
                            <span className="truncate text-sm font-semibold text-gray-700">{f.fileName}</span>
                        </div>
                    ))}
                </div>
            )}

            <div className="mt-12 opacity-50">
                <p className="text-sm font-bold tracking-tighter text-gray-600">CLOUD<span className="text-blue-600 uppercase">RA</span></p>
            </div>
        </div>
    );
};

export default Share;
