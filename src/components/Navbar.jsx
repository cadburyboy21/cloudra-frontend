import { Link } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { FiLogOut, FiSearch, FiUser, FiChevronDown } from 'react-icons/fi';
import { SiGooglecloud } from 'react-icons/si';

const Navbar = ({ searchQuery = '', onSearchChange = () => { } }) => {
    const { logout, user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <nav className="bg-white border-b border-gray-200 px-6 py-3 flex justify-between items-center shadow-sm relative z-50">
            <Link to="/dashboard" className="flex items-center space-x-3 group">
                <SiGooglecloud className="text-3xl text-blue-600 transition-transform group-hover:scale-110" />
                <span className="text-xl font-bold bg-gradient-to-r from-blue-700 to-indigo-600 bg-clip-text text-transparent italic">Cloudra</span>
            </Link>

            <div className="flex-1 max-w-2xl mx-10 hidden md:block">
                <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <FiSearch className="text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    </div>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="bg-gray-100 text-gray-900 text-sm rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:bg-white border-transparent focus:border-blue-500 block w-full pl-10 p-3 outline-none transition-all duration-200"
                        placeholder="Search in your secure drive..."
                    />
                </div>
            </div>

            <div className="flex items-center space-x-4 relative" ref={dropdownRef}>
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="flex items-center space-x-3 p-1 rounded-full hover:bg-gray-100 transition-all border border-transparent hover:border-gray-200"
                >
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md">
                        <FiUser size={18} />
                    </div>
                    <div className="hidden lg:block text-left mr-1">
                        <p className="text-sm font-semibold text-gray-800 leading-none">{user?.firstName} {user?.lastName}</p>
                        <p className="text-[10px] text-gray-500 leading-none mt-1">{user?.email}</p>
                    </div>
                    <FiChevronDown className={`text-gray-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Profile Dropdown */}
                {isOpen && (
                    <div className="absolute right-0 top-full mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-gray-100 py-4 animate-in fade-in slide-in-from-top-2 duration-200 overflow-hidden">
                        <div className="px-6 pb-4 border-b border-gray-50 text-center">
                            <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white text-2xl font-bold mx-auto mb-3 shadow-lg">
                                {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                            </div>
                            <h3 className="text-lg font-bold text-gray-800">{user?.firstName} {user?.lastName}</h3>
                            <p className="text-sm text-gray-500 mt-1">{user?.email}</p>
                            <span className="inline-block mt-3 px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold uppercase tracking-wider rounded-full">
                                Pro Plan Member
                            </span>
                        </div>
                        <div className="mt-2 text-sm">
                            <button className="w-full text-left px-6 py-3 hover:bg-gray-50 flex items-center text-gray-700 transition-colors">
                                <FiUser className="mr-4 text-blue-500" /> Account Settings
                            </button>
                            <button
                                onClick={() => { logout(); setIsOpen(false); }}
                                className="w-full text-left px-6 py-3 hover:bg-red-50 flex items-center text-red-600 transition-colors border-t border-gray-50 mt-2"
                            >
                                <FiLogOut className="mr-4" /> Sign Out from Cloudra
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
