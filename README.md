# ☁️ Cloudra

Cloudra is a **Google Drive–like cloud storage web application** that allows users to securely upload, organize, preview, download, and share files and folders from any device. The project is designed to follow **real-world architecture, security best practices, and scalable system design**, making it ideal for portfolios, final-year projects, and technical interviews.

---

## 🚀 Features Overview

### 🔐 Authentication & Security

* User registration with email verification (account activation)
* Secure login using JWT (Access + Refresh tokens)
* Password hashing using bcrypt
* Forgot password & reset via email token
* Optional Two-Factor Authentication (email OTP)
* Session tracking and revocation
* Rate limiting & input validation

---

### 📦 File & Folder Management

* Upload files (PDF, DOCX, images, ZIP, etc.)
* Drag & drop file uploads
* Resumable uploads for large files
* Create folders & nested subfolders
* Rename, move, delete files and folders
* Recursive folder tree structure per user
* Private storage with signed URL access

---

### 🗑️ Trash & Lifecycle Management

* Soft delete (move to Trash)
* Restore files/folders from Trash
* Automatic permanent deletion after 30 days (cron jobs)

---

### 🔗 File & Folder Sharing

* Secure shareable links (token-based)
* Public or restricted access
* Optional expiry time
* Option to disable downloads

---

### 📂 Advanced File Features

* File versioning with restore capability
* File deduplication using hashing
* Bulk operations (delete, move, ZIP download)
* Favorites (starred files/folders)

---

### 👁️ Preview & Metadata

* Image preview
* PDF preview
* Text file preview
* File metadata (size, type, timestamps, owner)

---

### 🔍 Search & Organization

* Full-text search
* Filter by file type
* Sort by name, size, or date
* Pagination with optimized MongoDB indexing

---

### 📊 Analytics & Activity Logs

* Storage usage analytics (used space, file count)
* Activity logs for:

  * Upload
  * Download
  * Rename
  * Delete
  * Share
  * Restore

---

### ⏱️ Automation

* Background cron jobs for:

  * Cleaning expired share links
  * Deleting old trash files
  * Token rotation

---

## 🛠️ Tech Stack

### Frontend

* React (Vite)
* Tailwind CSS

### Backend

* Node.js
* Express.js

### Database

* MongoDB Atlas

### Storage

* **Cloudflare R2 (S3-compatible, private bucket)**
* Signed URLs for secure access

### Optional Media Preview

* Cloudinary (images only)

### Email Service

* Gmail SMTP (App Password)

### Other Tools & Libraries

* Multer (file uploads)
* bcrypt (password hashing)
* jsonwebtoken (JWT auth)
* node-cron (background jobs)

---

## 📡 API Overview

Base URL:

```
http://localhost:5000/api
```

### Authentication

* `POST /auth/register`
* `POST /auth/login`
* `GET /auth/me`
* `PUT /auth/activate/:token`
* `POST /auth/forgotpassword`
* `PUT /auth/resetpassword/:token`

### Files

* `GET /files`
* `POST /files`
* `GET /files/:id`
* `PATCH /files/:id`
* `DELETE /files/:id`
* `GET /files/:id/download`
* `GET /files/:id/preview`
* `POST /files/bulk`

### Folders

* `GET /folders`
* `POST /folders`
* `GET /folders/:id`
* `PATCH /folders/:id`
* `DELETE /folders/:id`

### Sharing

* `POST /share/file/:id`
* `POST /share/folder/:id`
* `GET /share/:token`

### Trash

* `GET /trash`
* `POST /trash/:id/restore`
* `DELETE /trash/:id/permanent`

### Analytics

* `GET /storage/usage`
* `GET /activity`

---

## 🔐 Environment Variables

Create a `.env` file in the server directory:

```env
# Server
PORT=5000
JWT_SECRET=your_jwt_secret
JWT_REFRESH_SECRET=your_refresh_secret

# MongoDB
MONGODB_URI=your_mongodb_atlas_uri

# Gmail SMTP
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_EMAIL=your_email@gmail.com
SMTP_PASSWORD=your_app_password
FROM_EMAIL=your_email@gmail.com
FROM_NAME=Cloudra

# Cloudflare R2
R2_ACCOUNT_ID=your_r2_account_id
R2_ACCESS_KEY_ID=your_r2_access_key
R2_SECRET_ACCESS_KEY=your_r2_secret_key
R2_BUCKET_NAME=your_bucket_name
R2_REGION=auto

# Optional Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

---

## ▶️ Getting Started

### Backend

```bash
cd server
npm install
npm run dev
```

### Frontend

```bash
cd client
npm install
npm run dev
```

---

## 🎯 Project Goals

* Demonstrate real-world backend & frontend architecture
* Implement secure authentication and authorization
* Build a scalable cloud storage system
* Create an interview-ready, production-style project

---

## 📌 Use Cases

* Final-year academic project
* Portfolio showcase
* Full-stack interview demonstration
* Learning cloud storage & security concepts

---

## 🏁 Conclusion

Cloudra is a **feature-rich, secure, and scalable cloud storage platform** inspired by Google Drive. It showcases modern full-stack development practices, cloud storage integration, and real-world system design principles.

---

**Built with ❤️ for learning, growth, and real-world impact.**
