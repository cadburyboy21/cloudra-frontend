import { FiHardDrive, FiClock, FiTrash2, FiUsers, FiStar } from 'react-icons/fi';

const Sidebar = ({ currentFilter, onFilterChange }) => {
    return (
        <aside className="w-64 bg-white border-r border-gray-200 hidden md:block flex-shrink-0">
            <div className="p-4">
                <button className="flex items-center justify-center w-full px-4 py-2 mb-4 text-sm font-medium text-blue-600 bg-white border border-gray-200 rounded-lg shadow-sm hover:bg-gray-50 uppercase tracking-wider">
                    + New
                </button>
                <ul className="space-y-1">
                    <li>
                        <button
                            onClick={() => onFilterChange('all')}
                            className={`flex items-center w-full px-4 py-2 text-sm font-medium rounded-r-full transition-all ${currentFilter === 'all' ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <FiHardDrive className={`mr-3 ${currentFilter === 'all' ? 'text-blue-600' : 'text-gray-400'}`} />
                            My Drive
                        </button>
                    </li>
                    <li>
                        <button
                            onClick={() => onFilterChange('favorites')}
                            className={`flex items-center w-full px-4 py-2 text-sm font-medium rounded-r-full transition-all ${currentFilter === 'favorites' ? 'bg-yellow-50 text-yellow-600' : 'text-gray-600 hover:bg-gray-50'}`}
                        >
                            <FiStar className={`mr-3 ${currentFilter === 'favorites' ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} />
                            Favorites
                        </button>
                    </li>
                    <li>
                        <a href="#" className="flex items-center px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-r-full">
                            <FiUsers className="mr-3" />
                            Shared with me
                        </a>
                    </li>
                    <li>
                        <a href="#" className="flex items-center px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-r-full">
                            <FiClock className="mr-3" />
                            Recent
                        </a>
                    </li>
                    <li>
                        <a href="#" className="flex items-center px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-r-full">
                            <FiTrash2 className="mr-3" />
                            Trash
                        </a>
                    </li>
                </ul>
            </div>
            <div className="border-t border-gray-200 p-4">
                <div className="text-xs text-gray-500 mb-1 font-bold uppercase tracking-wider">Storage used</div>
                <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
                    <div className="bg-blue-600 h-2 rounded-full shadow-sm" style={{ width: '15%' }}></div>
                </div>
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">1.2 GB of 15 GB used</div>
            </div>
        </aside>
    );
};

export default Sidebar;
