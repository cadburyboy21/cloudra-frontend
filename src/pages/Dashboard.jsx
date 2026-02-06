import { useState, useEffect } from 'react';
import { useFolder } from '../hooks/useFolder';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { useDropzone } from 'react-dropzone';
import api from '../services/api';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { FiFolder, FiFile, FiDownload, FiTrash, FiEdit2, FiEye, FiInfo, FiX, FiChevronLeft, FiChevronRight, FiMoreVertical, FiShare2, FiStar, FiClock, FiMove, FiCheckSquare, FiSquare } from 'react-icons/fi';
import ShareModal from '../components/ShareModal';
import { calculateHash } from '../utils/hash';

const Dashboard = () => {
    const [folderId, setFolderId] = useState(null); // Null = Root
    const { folder, childFolders, childFiles } = useFolder(folderId);
    const [previewIndex, setPreviewIndex] = useState(null); // Index of file in childFiles
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [contextMenu, setContextMenu] = useState(null); // { x, y, type, data }
    const [sharingItem, setSharingItem] = useState(null); // { type, data }
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);

    // Advanced features state
    const [selectedItems, setSelectedItems] = useState({ files: [], folders: [] });
    const [filter, setFilter] = useState('all'); // all, favorites
    const [isBulkToolbarOpen, setIsBulkToolbarOpen] = useState(false);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [historyFile, setHistoryFile] = useState(null);

    // Drag and drop state
    const [draggedItem, setDraggedItem] = useState(null); // { type: 'file'|'folder', id: string }
    const [dropTarget, setDropTarget] = useState(null); // folder id being hovered

    // Search state
    const [searchQuery, setSearchQuery] = useState('');

    const onDrop = async (acceptedFiles) => {
        // Upload Logic
        acceptedFiles.forEach(async (file) => {
            try {
                // 1. Get Signature
                const { data: { data: { signature, timestamp, cloudName, apiKey, folder } } } = await api.post('/files/upload-url');

                // 2. Upload to Cloudinary
                const formData = new FormData();
                formData.append('file', file);
                formData.append('signature', signature);
                formData.append('timestamp', timestamp);
                formData.append('api_key', apiKey);
                formData.append('folder', folder);

                const cloudinaryRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
                    method: 'POST',
                    body: formData,
                });

                const uploadData = await cloudinaryRes.json();

                if (uploadData.error) {
                    throw new Error(uploadData.error.message);
                }

                // 2.5 Calculate Hash
                const fileHash = await calculateHash(file);

                // 3. Save Metadata
                await api.post('/files', {
                    fileName: file.name,
                    fileType: file.type,
                    fileSize: file.size,
                    cloudinaryPublicId: uploadData.public_id,
                    cloudinaryUrl: uploadData.secure_url,
                    folderId: folderId,
                    fileHash
                });

                toast.success(`Uploaded ${file.name}`);
                window.location.reload();
            } catch (err) {
                console.error(err);
                toast.error(`Failed to upload ${file.name}: ${err.message}`);
            }
        });
    };

    const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
        onDrop,
        noClick: true,
        noKeyboard: true
    });

    const handleCreateFolder = async () => {
        const name = prompt("Enter folder name:");
        if (!name) return;
        try {
            await api.post('/folders', { name, parentId: folderId });
            toast.success("Folder created");
            window.location.reload();
        } catch (err) {
            toast.error("Failed to create folder");
        }
    };

    const downloadFile = async (fileId, fileName) => {
        try {
            const res = await api.get(`/files/${fileId}/download`);
            const url = res.data.data.url;
            // Trigger download
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', fileName); // R2 might need Content-Disposition header in SignedUrl for this to work perfectly
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
        } catch (err) {
            toast.error("Download failed");
        }
    };

    const deleteFile = async (id) => {
        if (!confirm("Are you sure?")) return;
        try {
            await api.delete(`/files/${id}`);
            toast.success("Deleted");
            window.location.reload();
        } catch (err) {
            toast.error("Failed");
        }
    }

    const deleteFolder = async (id) => {
        if (!confirm("Are you sure?")) return;
        try {
            await api.delete(`/folders/${id}`);
            toast.success("Deleted");
            window.location.reload();
        } catch (err) {
            toast.error("Failed");
        }
    }

    const renameFile = async (id, currentName) => {
        const newName = prompt("Enter new file name:", currentName);
        if (!newName || newName === currentName) return;
        try {
            await api.patch(`/files/${id}`, { fileName: newName });
            toast.success("File renamed");
            window.location.reload();
        } catch (err) {
            toast.error("Failed to rename file");
        }
    };

    const renameFolder = async (id, currentName) => {
        const newName = prompt("Enter new folder name:", currentName);
        if (!newName || newName === currentName) return;
        try {
            await api.patch(`/folders/${id}`, { name: newName });
            toast.success("Folder renamed");
            window.location.reload();
        } catch (err) {
            toast.error("Failed to rename folder");
        }
    };

    const toggleFavorite = async (type, id) => {
        try {
            await api.patch(`/${type}s/${id}/favorite`);
            toast.success("Updated favorites");
            window.location.reload();
        } catch (err) {
            toast.error("Failed to update favorite");
        }
    };

    const handleSelectItem = (type, id) => {
        setSelectedItems(prev => {
            const list = type === 'file' ? 'files' : 'folders';
            const isSelected = prev[list].includes(id);
            const newList = isSelected
                ? prev[list].filter(itemId => itemId !== id)
                : [...prev[list], id];

            const newSelection = { ...prev, [list]: newList };
            setIsBulkToolbarOpen(newSelection.files.length > 0 || newSelection.folders.length > 0);
            return newSelection;
        });
    };

    const bulkDelete = async () => {
        if (!confirm("Delete selected items?")) return;
        try {
            await api.post('/files/bulk/delete', {
                fileIds: selectedItems.files,
                folderIds: selectedItems.folders
            });
            toast.success("Bulk delete complete");
            window.location.reload();
        } catch (err) {
            toast.error("Bulk delete failed");
        }
    };

    const bulkDownload = async () => {
        if (selectedItems.files.length === 0) {
            toast.info("Only files can be bulk downloaded currently");
            return;
        }
        try {
            const res = await api.post('/files/bulk/download', {
                fileIds: selectedItems.files
            }, { responseType: 'blob' });

            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'cloudra_bulk.zip');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            toast.error("Bulk download failed");
        }
    };

    const bulkMove = async () => {
        const destId = prompt("Enter destination folder ID (leave blank for root):");
        try {
            await api.post('/files/bulk/move', {
                fileIds: selectedItems.files,
                folderIds: selectedItems.folders,
                destinationFolderId: destId || null
            });
            toast.success("Items moved");
            window.location.reload();
        } catch (err) {
            toast.error("Move failed");
        }
    };

    const openHistory = (file) => {
        setHistoryFile(file);
        setIsHistoryOpen(true);
    };

    const restoreVersion = async (versionId) => {
        try {
            await api.post(`/files/${historyFile._id}/versions/${versionId}/restore`);
            toast.success("Version restored");
            window.location.reload();
        } catch (err) {
            toast.error("Restore failed");
        }
    };

    // Drag and Drop Handlers
    const handleDragStart = (e, type, item) => {
        e.stopPropagation();
        setDraggedItem({ type, id: item._id, data: item });
        e.dataTransfer.effectAllowed = 'move';
    };

    const handleDragOver = (e, folderId) => {
        e.preventDefault();
        e.stopPropagation();
        setDropTarget(folderId);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDropTarget(null);
    };

    const handleDrop = async (e, targetFolderId) => {
        e.preventDefault();
        e.stopPropagation();

        if (!draggedItem) return;

        // Prevent dropping folder into itself
        if (draggedItem.type === 'folder' && draggedItem.id === targetFolderId) {
            toast.error("Cannot move folder into itself");
            setDraggedItem(null);
            setDropTarget(null);
            return;
        }

        try {
            if (draggedItem.type === 'file') {
                await api.patch(`/files/${draggedItem.id}`, {
                    folderId: targetFolderId
                });
                toast.success(`Moved "${draggedItem.data.fileName}" successfully`);
            } else if (draggedItem.type === 'folder') {
                await api.patch(`/folders/${draggedItem.id}`, {
                    parentId: targetFolderId
                });
                toast.success(`Moved "${draggedItem.data.name}" successfully`);
            }
            window.location.reload();
        } catch (err) {
            toast.error("Failed to move item");
        } finally {
            setDraggedItem(null);
            setDropTarget(null);
        }
    };
    const handleShare = (type, data) => {
        setSharingItem({ type, data });
        setIsShareModalOpen(true);
    };

    const handleContextMenu = (e, type, data, index = null) => {
        e.preventDefault();
        const x = e.pageX;
        const y = e.pageY;
        setContextMenu({ x, y, type, data, index });
    };

    const handleMenuClick = (e, type, data, index = null) => {
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        setContextMenu({
            x: rect.left,
            y: rect.bottom + window.scrollY,
            type,
            data,
            index
        });
    };

    const closeContextMenu = () => {
        setContextMenu(null);
    };

    // Close context menu on any click
    useEffect(() => {
        const handleClick = () => closeContextMenu();
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, []);

    const previewFile = (url) => {
        window.open(url, '_blank');
    };

    const openCarousel = (index) => {
        setPreviewIndex(index);
        setIsPreviewOpen(true);
    };

    const closeCarousel = () => {
        setIsPreviewOpen(false);
        setPreviewIndex(null);
    };

    const nextFile = (e) => {
        e.stopPropagation();
        if (previewIndex === null) return;
        setPreviewIndex((prev) => (prev + 1) % childFiles.length);
    };

    const prevFile = (e) => {
        e.stopPropagation();
        if (previewIndex === null) return;
        setPreviewIndex((prev) => (prev - 1 + childFiles.length) % childFiles.length);
    };

    const viewDetails = (file) => {
        alert(`File Details:\nName: ${file.fileName}\nType: ${file.fileType}\nSize: ${(file.fileSize / 1024 / 1024).toFixed(2)} MB\nUploaded: ${format(new Date(file.createdAt), 'PPP')}`);
    };

    // Breadcrumbs Logic
    // folder.path usually contains parents.

    return (
        <div className="flex h-screen bg-gray-50 flex-col">
            <Navbar searchQuery={searchQuery} onSearchChange={setSearchQuery} />
            <div className="flex-1 flex overflow-hidden">
                <Sidebar currentFilter={filter} onFilterChange={setFilter} />
                <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-6 md:p-10" {...getRootProps()}>
                    <input {...getInputProps()} />
                    {isDragActive && (
                        <div className="absolute inset-0 z-50 bg-blue-500 bg-opacity-20 flex items-center justify-center border-4 border-blue-500 border-dashed m-4 rounded-lg">
                            <p className="text-2xl font-bold text-blue-700">Drop files to upload</p>
                        </div>
                    )}

                    {/* Toolbar / Breadcrumbs */}
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center space-x-2 text-lg text-gray-600">
                            <button
                                onClick={() => setFolderId(null)}
                                className={`hover:text-blue-600 ${!folderId ? 'font-bold text-gray-800' : ''}`}
                            >
                                My Drive
                            </button>
                            {folder && folder.path && folder.path.map((item) => (
                                <span key={item.id} className="flex items-center">
                                    <span className="mx-2">/</span>
                                    <button
                                        onClick={() => setFolderId(item.id)}
                                        className="hover:text-blue-600"
                                    >
                                        {item.name}
                                    </button>
                                </span>
                            ))}
                            {folder && folderId && (
                                <>
                                    <span className="mx-2">/</span>
                                    <span className="font-bold text-gray-800">{folder.name}</span>
                                </>
                            )}
                        </div>
                        <div className="flex items-center space-x-3">
                            <button
                                onClick={() => setFilter(filter === 'favorites' ? 'all' : 'favorites')}
                                className={`p-2 rounded-lg transition-all ${filter === 'favorites' ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                                title="Show Favorites"
                            >
                                <FiStar className={filter === 'favorites' ? 'fill-current' : ''} />
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); handleCreateFolder(); }}
                                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 shadow flex items-center"
                            >
                                <span className="mr-2">+</span> New Folder
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        {searchQuery ? (
                            /* Search Results List View */
                            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                                    <h3 className="text-sm font-semibold text-gray-700">
                                        Search results for "{searchQuery}"
                                    </h3>
                                    <button
                                        onClick={() => setSearchQuery('')}
                                        className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                                    >
                                        Clear search
                                    </button>
                                </div>

                                {/* Folders in Search Results */}
                                {childFolders
                                    .filter(f => filter === 'all' || (filter === 'favorites' && f.isFavorite))
                                    .filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
                                    .map(childFolder => (
                                        <div
                                            key={childFolder._id}
                                            onClick={() => setFolderId(childFolder._id)}
                                            className="px-6 py-4 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors flex items-center justify-between group"
                                        >
                                            <div className="flex items-center space-x-4 flex-1 min-w-0">
                                                <FiFolder className="text-blue-500 text-xl flex-shrink-0" />
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-sm font-semibold text-gray-800 truncate">{childFolder.name}</h4>
                                                    <p className="text-xs text-gray-500 mt-0.5">Folder</p>
                                                </div>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                {childFolder.isFavorite && (
                                                    <FiStar className="text-yellow-500 fill-current" size={14} />
                                                )}
                                                <span className="text-xs text-gray-400">
                                                    {format(new Date(childFolder.createdAt), 'dd/MM/yyyy')}
                                                </span>
                                            </div>
                                        </div>
                                    ))}

                                {/* Files in Search Results */}
                                {childFiles
                                    .filter(f => filter === 'all' || (filter === 'favorites' && f.isFavorite))
                                    .filter(f => f.fileName.toLowerCase().includes(searchQuery.toLowerCase()))
                                    .map((file, index) => (
                                        <div
                                            key={file._id}
                                            onClick={() => openCarousel(index)}
                                            className="px-6 py-4 border-b border-gray-50 hover:bg-gray-50 cursor-pointer transition-colors flex items-center justify-between group"
                                        >
                                            <div className="flex items-center space-x-4 flex-1 min-w-0">
                                                <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
                                                    <FiFile className="text-red-500" size={20} />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <h4 className="text-sm font-semibold text-gray-800 truncate">{file.fileName}</h4>
                                                    <p className="text-xs text-gray-500 mt-0.5">
                                                        {(file.fileSize / 1024 / 1024).toFixed(2)} MB
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                {file.isFavorite && (
                                                    <FiStar className="text-yellow-500 fill-current" size={14} />
                                                )}
                                                <span className="text-xs text-gray-400">
                                                    {format(new Date(file.createdAt), 'dd/MM/yyyy')}
                                                </span>
                                            </div>
                                        </div>
                                    ))}

                                {/* No Results */}
                                {childFolders.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 &&
                                    childFiles.filter(f => f.fileName.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                                        <div className="px-6 py-12 text-center">
                                            <FiSearch className="mx-auto text-gray-300 mb-3" size={48} />
                                            <p className="text-gray-500 font-medium">No results found for "{searchQuery}"</p>
                                            <p className="text-sm text-gray-400 mt-1">Try searching for something else</p>
                                        </div>
                                    )}
                            </div>
                        ) : (
                            <>
                                {/* Quick Actions */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-10">
                                    <div
                                        onClick={open}
                                        className="bg-white p-6 rounded-xl shadow-sm border-2 border-dashed border-gray-200 hover:border-blue-400 hover:shadow-md cursor-pointer transition-all flex items-center space-x-4 group"
                                    >
                                        <div className="p-3 bg-blue-50 rounded-lg group-hover:bg-blue-100 transition-colors">
                                            <FiFile className="text-blue-600 text-2xl" />
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-semibold text-gray-800">Upload File</h4>
                                            <p className="text-sm text-gray-500">Add new files to your drive</p>
                                        </div>
                                    </div>

                                    <div
                                        onClick={(e) => { e.stopPropagation(); handleCreateFolder(); }}
                                        className="bg-white p-6 rounded-xl shadow-sm border-2 border-dashed border-gray-200 hover:border-green-400 hover:shadow-md cursor-pointer transition-all flex items-center space-x-4 group"
                                    >
                                        <div className="p-3 bg-green-50 rounded-lg group-hover:bg-green-100 transition-colors">
                                            <FiFolder className="text-green-600 text-2xl" />
                                        </div>
                                        <div>
                                            <h4 className="text-lg font-semibold text-gray-800">New Folder</h4>
                                            <p className="text-sm text-gray-500">Organize with a new directory</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Folders */}
                                <h3 className="text-gray-500 text-sm font-medium mb-4 uppercase tracking-wider">Folders</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
                                    {childFolders
                                        .filter(f => filter === 'all' || (filter === 'favorites' && f.isFavorite))
                                        .filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
                                        .map(childFolder => (
                                            <div
                                                key={childFolder._id}
                                                draggable
                                                onDragStart={(e) => handleDragStart(e, 'folder', childFolder)}
                                                onDragOver={(e) => handleDragOver(e, childFolder._id)}
                                                onDragLeave={handleDragLeave}
                                                onDrop={(e) => handleDrop(e, childFolder._id)}
                                                onDoubleClick={() => setFolderId(childFolder._id)}
                                                onContextMenu={(e) => handleContextMenu(e, 'folder', childFolder)}
                                                className={`bg-white p-4 rounded-xl shadow-sm border transition flex items-center justify-between group relative overflow-hidden cursor-move ${selectedItems.folders.includes(childFolder._id)
                                                    ? 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-100'
                                                    : dropTarget === childFolder._id
                                                        ? 'border-green-500 bg-green-50 ring-2 ring-green-200 scale-105'
                                                        : 'border-gray-200 hover:shadow-md'
                                                    }`}
                                            >
                                                <div className="flex items-center truncate pointer-events-none">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleSelectItem('folder', childFolder._id); }}
                                                        className={`mr-2 transition-all pointer-events-auto ${selectedItems.folders.includes(childFolder._id) ? 'text-blue-600' : 'text-gray-300 opacity-0 group-hover:opacity-100'}`}
                                                    >
                                                        {selectedItems.folders.includes(childFolder._id) ? <FiCheckSquare size={16} /> : <FiSquare size={16} />}
                                                    </button>
                                                    <FiFolder className={`text-blue-500 mr-2 text-xl flex-shrink-0 ${childFolder.isFavorite ? 'fill-current' : ''}`} />
                                                    <span className="truncate text-sm font-semibold text-gray-700">{childFolder.name}</span>
                                                </div>
                                                <div className="flex items-center space-x-1 pointer-events-none">
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); toggleFavorite('folder', childFolder._id); }}
                                                        className={`p-1 rounded-full transition-all pointer-events-auto ${childFolder.isFavorite ? 'text-yellow-500' : 'text-gray-300 opacity-0 group-hover:opacity-100 hover:text-yellow-500'}`}
                                                    >
                                                        <FiStar size={14} className={childFolder.isFavorite ? 'fill-current' : ''} />
                                                    </button>
                                                    <button
                                                        onClick={(e) => handleMenuClick(e, 'folder', childFolder)}
                                                        className="p-1 rounded-full hover:bg-gray-100 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-auto"
                                                    >
                                                        <FiMoreVertical size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                </div>

                                {/* Files */}
                                <h3 className="text-gray-500 text-sm font-medium mb-4 uppercase tracking-wider">Files</h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                                    {childFiles
                                        .filter(f => filter === 'all' || (filter === 'favorites' && f.isFavorite))
                                        .filter(f => f.fileName.toLowerCase().includes(searchQuery.toLowerCase()))
                                        .map((file, index) => (
                                            <div
                                                key={file._id}
                                                draggable
                                                onDragStart={(e) => handleDragStart(e, 'file', file)}
                                                onClick={() => openCarousel(index)}
                                                onContextMenu={(e) => handleContextMenu(e, 'file', file, index)}
                                                className={`bg-white rounded-2xl shadow-sm border transition group flex flex-col overflow-hidden cursor-move relative h-[220px] ${selectedItems.files.includes(file._id) ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200 hover:shadow-md'}`}
                                            >
                                                {/* Thumbnail Container */}
                                                <div className="flex-1 bg-gray-50 flex items-center justify-center relative overflow-hidden group-hover:bg-gray-100 transition-colors">
                                                    {file.fileType.startsWith('image/') ? (
                                                        <img
                                                            src={file.cloudinaryUrl}
                                                            alt={file.fileName}
                                                            className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                                                        />
                                                    ) : (
                                                        <div className="p-4 bg-blue-50 rounded-2xl">
                                                            <FiFile className="text-blue-500 text-4xl" />
                                                        </div>
                                                    )}

                                                    {/* Select Overlay */}
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); handleSelectItem('file', file._id); }}
                                                        className={`absolute top-2 left-2 p-1.5 rounded-lg backdrop-blur-md transition-all z-20 ${selectedItems.files.includes(file._id) ? 'bg-blue-600 text-white shadow-lg' : 'bg-white/50 text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-white'}`}
                                                    >
                                                        {selectedItems.files.includes(file._id) ? <FiCheckSquare size={16} /> : <FiSquare size={16} />}
                                                    </button>

                                                    {/* Favorite Overlay */}
                                                    <button
                                                        onClick={(e) => { e.stopPropagation(); toggleFavorite('file', file._id); }}
                                                        className={`absolute top-2 left-12 p-1.5 rounded-lg backdrop-blur-md transition-all z-20 ${file.isFavorite ? 'bg-yellow-100 text-yellow-600' : 'bg-white/50 text-gray-400 opacity-0 group-hover:opacity-100 hover:bg-white'}`}
                                                    >
                                                        <FiStar size={16} className={file.isFavorite ? 'fill-current' : ''} />
                                                    </button>

                                                    {/* Three Dot Menu Trigger */}
                                                    <button
                                                        onClick={(e) => handleMenuClick(e, 'file', file, index)}
                                                        className="absolute top-2 right-2 p-2 rounded-lg bg-white/80 backdrop-blur-sm text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-white shadow-sm z-10"
                                                    >
                                                        <FiMoreVertical size={16} />
                                                    </button>
                                                </div>

                                                {/* File Info */}
                                                <div className="p-4 bg-white border-t border-gray-100">
                                                    <h4 className="text-[13px] font-bold text-gray-800 truncate" title={file.fileName}>{file.fileName}</h4>
                                                    <div className="flex items-center justify-between mt-2">
                                                        <p className="text-[10px] text-gray-400 font-bold uppercase">{(file.fileSize / 1024 / 1024).toFixed(2)} MB</p>
                                                        <div className="flex items-center space-x-1">
                                                            {file.versions?.length > 0 && <FiClock size={12} className="text-indigo-400" title="History available" />}
                                                            <span className="text-[9px] px-2 py-0.5 bg-blue-50 text-blue-600 rounded-lg font-black uppercase tracking-tighter">
                                                                {file.fileType.split('/')[1]?.substring(0, 4) || 'FILE'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                </div>

                                {childFolders.length === 0 && childFiles.length === 0 && (
                                    <div className="text-center mt-20 text-gray-400">
                                        <p className="text-lg">This folder is empty</p>
                                        <p className="text-sm">Drag and drop files to upload</p>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </main>
            </div>

            {/* Preview Carousel Modal */}
            {isPreviewOpen && previewIndex !== null && (
                <div className="fixed inset-0 z-[100] bg-black bg-opacity-90 flex items-center justify-center p-4">
                    <button
                        onClick={closeCarousel}
                        className="absolute top-6 right-6 text-white text-3xl hover:text-gray-300 transition-colors z-[110]"
                    >
                        <FiX />
                    </button>

                    <button
                        onClick={prevFile}
                        className="absolute left-6 top-1/2 -translate-y-1/2 text-white text-5xl hover:text-gray-300 transition-colors z-[110]"
                    >
                        <FiChevronLeft />
                    </button>

                    <button
                        onClick={nextFile}
                        className="absolute right-6 top-1/2 -translate-y-1/2 text-white text-5xl hover:text-gray-300 transition-colors z-[110]"
                    >
                        <FiChevronRight />
                    </button>

                    <div className="w-full h-full max-w-5xl max-h-[85vh] flex flex-col items-center justify-center relative">
                        {/* Rendering Logic based on File Type */}
                        <div className="w-full flex-1 flex items-center justify-center overflow-hidden">
                            {childFiles[previewIndex].fileType.startsWith('image/') ? (
                                <img
                                    src={childFiles[previewIndex].cloudinaryUrl}
                                    alt={childFiles[previewIndex].fileName}
                                    className="max-w-full max-h-full object-contain shadow-2xl rounded-lg"
                                />
                            ) : childFiles[previewIndex].fileType.startsWith('video/') ? (
                                <video
                                    controls
                                    autoPlay
                                    className="max-w-full max-h-full rounded-lg shadow-2xl"
                                    src={childFiles[previewIndex].cloudinaryUrl}
                                />
                            ) : childFiles[previewIndex].fileType.startsWith('audio/') ? (
                                <div className="bg-white/10 backdrop-blur-md p-10 rounded-2xl flex flex-col items-center border border-white/20">
                                    <div className="w-32 h-32 bg-indigo-500 rounded-full flex items-center justify-center mb-6 animate-pulse">
                                        <FiFile className="text-white text-5xl" />
                                    </div>
                                    <audio controls className="w-80" src={childFiles[previewIndex].cloudinaryUrl} />
                                </div>
                            ) : childFiles[previewIndex].fileType === 'application/pdf' ? (
                                <div className="w-full h-full flex flex-col items-center">
                                    <iframe
                                        src={`https://docs.google.com/gview?url=${encodeURIComponent(childFiles[previewIndex].cloudinaryUrl)}&embedded=true`}
                                        className="w-full h-[75vh] rounded-xl shadow-2xl bg-white border-none"
                                        frameBorder="0"
                                    ></iframe>
                                    <div className="mt-4 flex flex-col items-center">
                                        <p className="text-gray-400 text-sm mb-2">
                                            Having trouble viewing? Use the buttons below:
                                        </p>
                                        <div className="flex space-x-4">
                                            <a
                                                href={childFiles[previewIndex].cloudinaryUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-white/10 hover:bg-white/20 text-white px-4 py-1.5 rounded-full text-xs transition-colors flex items-center"
                                            >
                                                <FiEye className="mr-2" /> View Fullscreen
                                            </a>
                                            <button
                                                onClick={() => downloadFile(childFiles[previewIndex]._id, childFiles[previewIndex].fileName)}
                                                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-1.5 rounded-full text-xs transition-colors flex items-center"
                                            >
                                                <FiDownload className="mr-2" /> Download Now
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="bg-gray-900/50 backdrop-blur-xl p-20 rounded-3xl flex flex-col items-center shadow-2xl border border-white/10">
                                    <FiFile className="text-gray-400 text-9xl mb-8" />
                                    <p className="text-white text-2xl font-bold mb-2">{childFiles[previewIndex].fileName}</p>
                                    <p className="text-gray-400 text-lg mb-8 uppercase tracking-widest">{childFiles[previewIndex].fileType.split('/')[1] || 'FILE'}</p>
                                    <button
                                        onClick={() => downloadFile(childFiles[previewIndex]._id, childFiles[previewIndex].fileName)}
                                        className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-10 py-4 rounded-xl font-bold hover:scale-105 transition-all shadow-lg"
                                    >
                                        Download to View
                                    </button>
                                </div>
                            )}
                        </div>

                        <div className="mt-8 text-center bg-black bg-opacity-50 p-6 rounded-xl backdrop-blur-md border border-white/10 w-full max-w-md">
                            <h3 className="text-white text-2xl font-semibold mb-2">{childFiles[previewIndex].fileName}</h3>
                            <p className="text-gray-400 text-sm mb-6">
                                {previewIndex + 1} of {childFiles.length} • {(childFiles[previewIndex].fileSize / 1024 / 1024).toFixed(2)} MB
                            </p>

                            <div className="flex items-center justify-center space-x-6">
                                <button
                                    onClick={() => renameFile(childFiles[previewIndex]._id, childFiles[previewIndex].fileName)}
                                    className="flex flex-col items-center text-gray-300 hover:text-blue-400 transition-colors group"
                                    title="Rename"
                                >
                                    <div className="p-3 bg-white/5 rounded-full group-hover:bg-blue-400/20 mb-2">
                                        <FiEdit2 className="text-xl" />
                                    </div>
                                    <span className="text-xs">Rename</span>
                                </button>

                                <button
                                    onClick={() => downloadFile(childFiles[previewIndex]._id, childFiles[previewIndex].fileName)}
                                    className="flex flex-col items-center text-gray-300 hover:text-green-400 transition-colors group"
                                    title="Download"
                                >
                                    <div className="p-3 bg-white/5 rounded-full group-hover:bg-green-400/20 mb-2">
                                        <FiDownload className="text-xl" />
                                    </div>
                                    <span className="text-xs">Download</span>
                                </button>

                                <button
                                    onClick={() => viewDetails(childFiles[previewIndex])}
                                    className="flex flex-col items-center text-gray-300 hover:text-indigo-400 transition-colors group"
                                    title="Details"
                                >
                                    <div className="p-3 bg-white/5 rounded-full group-hover:bg-indigo-400/20 mb-2">
                                        <FiInfo className="text-xl" />
                                    </div>
                                    <span className="text-xs">Details</span>
                                </button>

                                <button
                                    onClick={() => handleShare('file', childFiles[previewIndex])}
                                    className="flex flex-col items-center text-gray-300 hover:text-blue-400 transition-colors group"
                                    title="Share"
                                >
                                    <div className="p-3 bg-white/5 rounded-full group-hover:bg-blue-400/20 mb-2">
                                        <FiShare2 className="text-xl" />
                                    </div>
                                    <span className="text-xs">Share</span>
                                </button>

                                <button
                                    onClick={() => deleteFile(childFiles[previewIndex]._id)}
                                    className="flex flex-col items-center text-gray-300 hover:text-red-400 transition-colors group"
                                    title="Delete"
                                >
                                    <div className="p-3 bg-white/5 rounded-full group-hover:bg-red-400/20 mb-2">
                                        <FiTrash className="text-xl" />
                                    </div>
                                    <span className="text-xs">Delete</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Context Menu */}
            {contextMenu && (
                <div
                    className="fixed z-[200] bg-white shadow-2xl rounded-lg border border-gray-200 py-2 w-48 animate-in fade-in zoom-in duration-100"
                    style={{ top: contextMenu.y, left: contextMenu.x }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {contextMenu.type === 'file' ? (
                        <>
                            <button onClick={() => { openCarousel(contextMenu.index); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiEye className="mr-3 text-blue-500" /> Preview
                            </button>
                            <button onClick={() => { renameFile(contextMenu.data._id, contextMenu.data.fileName); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiEdit2 className="mr-3 text-green-500" /> Rename
                            </button>
                            <button onClick={() => { downloadFile(contextMenu.data._id, contextMenu.data.fileName); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiDownload className="mr-3 text-indigo-500" /> Download
                            </button>
                            <button onClick={() => { viewDetails(contextMenu.data); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiInfo className="mr-3 text-yellow-500" /> Details
                            </button>
                            <button onClick={() => { handleShare('file', contextMenu.data); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiShare2 className="mr-3 text-blue-500" /> Share
                            </button>
                            <button onClick={() => { toggleFavorite('file', contextMenu.data._id); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiStar className={`mr-3 ${contextMenu.data.isFavorite ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} /> Favorite
                            </button>
                            <button onClick={() => { openHistory(contextMenu.data); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiClock className="mr-3 text-indigo-500" /> Version History
                            </button>
                            <button onClick={() => { deleteFile(contextMenu.data._id); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-red-600 border-t border-gray-100 mt-2 pt-2">
                                <FiTrash className="mr-3" /> Delete
                            </button>
                        </>
                    ) : (
                        <>
                            <button onClick={() => { setFolderId(contextMenu.data._id); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700 font-bold">
                                <FiFolder className="mr-3 text-blue-500" /> Open
                            </button>
                            <button onClick={() => { handleShare('folder', contextMenu.data); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiShare2 className="mr-3 text-blue-500" /> Share
                            </button>
                            <button onClick={() => { toggleFavorite('folder', contextMenu.data._id); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiStar className={`mr-3 ${contextMenu.data.isFavorite ? 'text-yellow-500 fill-current' : 'text-gray-400'}`} /> Favorite
                            </button>
                            <button onClick={() => { renameFolder(contextMenu.data._id, contextMenu.data.name); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-gray-700">
                                <FiEdit2 className="mr-3 text-green-500" /> Rename
                            </button>
                            <button onClick={() => { deleteFolder(contextMenu.data._id); closeContextMenu(); }} className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center text-sm text-red-600 border-t border-gray-100 mt-2 pt-2">
                                <FiTrash className="mr-3" /> Delete
                            </button>
                        </>
                    )}
                </div>
            )}

            <ShareModal
                isOpen={isShareModalOpen}
                onClose={() => setIsShareModalOpen(false)}
                item={sharingItem?.data}
                type={sharingItem?.type}
            />

            {/* Bulk Action Toolbar */}
            {isBulkToolbarOpen && (
                <div className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[200] bg-gray-900 border border-white/10 text-white px-8 py-4 rounded-3xl shadow-2xl flex items-center space-x-8 backdrop-blur-2xl animate-in slide-in-from-bottom-10 duration-500">
                    <div className="flex items-center space-x-2 border-r border-white/10 pr-8">
                        <FiCheckSquare className="text-blue-400" />
                        <span className="text-sm font-bold">
                            {selectedItems.files.length + selectedItems.folders.length} selected
                        </span>
                    </div>

                    <button onClick={bulkDownload} className="flex flex-col items-center hover:text-blue-400 transition-colors group">
                        <FiDownload className="mb-1 group-hover:scale-110 transition-transform" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Download</span>
                    </button>

                    <button onClick={bulkDelete} className="flex flex-col items-center hover:text-red-400 transition-colors group text-red-100">
                        <FiTrash className="mb-1 group-hover:scale-110 transition-transform" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Delete</span>
                    </button>

                    <button
                        onClick={() => { setSelectedItems({ files: [], folders: [] }); setIsBulkToolbarOpen(false); }}
                        className="p-2 hover:bg-white/10 rounded-full transition-colors ml-4"
                    >
                        <FiX size={20} />
                    </button>
                </div>
            )}

            {/* Version History Modal */}
            {isHistoryOpen && historyFile && (
                <div className="fixed inset-0 z-[300] bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-300">
                        <div className="p-8 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                            <div>
                                <h2 className="text-2xl font-black text-gray-800">Version History</h2>
                                <p className="text-sm text-gray-400 font-medium">"{historyFile.fileName}"</p>
                            </div>
                            <button onClick={() => setIsHistoryOpen(false)} className="p-2 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-xl transition-all">
                                <FiX size={24} />
                            </button>
                        </div>

                        <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto">
                            <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-between">
                                <div className="flex items-center">
                                    <div className="p-3 bg-blue-600 text-white rounded-xl mr-4 shadow-lg shadow-blue-200">
                                        <FiCheckSquare size={20} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-800">Current Version</p>
                                        <p className="text-[10px] text-blue-600 font-black uppercase">Active now</p>
                                    </div>
                                </div>
                            </div>

                            {historyFile.versions && historyFile.versions.length > 0 ? (
                                historyFile.versions.map((ver, i) => (
                                    <div key={ver._id} className="p-4 bg-white border border-gray-100 rounded-2xl flex items-center justify-between hover:border-blue-100 transition-all group">
                                        <div className="flex items-center">
                                            <div className="p-3 bg-gray-100 text-gray-400 rounded-xl mr-4 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                                                <FiClock size={20} />
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-gray-800">{format(new Date(ver.createdAt), 'PPp')}</p>
                                                <p className="text-[10px] text-gray-400">{(ver.fileSize / 1024 / 1024).toFixed(2)} MB</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => restoreVersion(ver._id)}
                                            className="px-4 py-2 bg-gray-100 text-gray-600 text-xs font-black rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                                        >
                                            RESTORE
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-10">
                                    <FiClock size={40} className="mx-auto text-gray-200 mb-4" />
                                    <p className="text-gray-400 font-medium">No previous versions found</p>
                                </div>
                            )}
                        </div>

                        <div className="p-6 bg-gray-50 border-t border-gray-100">
                            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest text-center">
                                Cloudra maintains your version history automatically
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
