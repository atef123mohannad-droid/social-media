# Full-Stack MERN Social Media App

A modern, responsive, full-stack social media application built using the MERN stack (MongoDB, Express, React, Node.js). 

## Features

- **Authentication:** JWT-based user registration and login with bcrypt hashing.
- **User Profiles:** View profiles, edit bios, upload avatars, and see follower counts.
- **Social Graph:** Follow and unfollow users.
- **Posts & Feed:** Create posts with text and image uploads (Cloudinary). View a chronological feed of posts from users you follow.
- **Interactions:** Like and comment on posts.
- **Real-Time Notifications:** Socket.io integration to instantly notify you when someone likes your post, comments on it, or follows you.
- **Modern UI:** Built with Vite, React, Tailwind CSS. Features an infinite scroll feed and a fully functioning Dark Mode toggle.

## Project Structure

- `/server`: Node.js Express backend.
- `/client`: React Vite frontend.

## Getting Started

### Prerequisites
- Node.js installed
- MongoDB (local or Atlas)
- Cloudinary Account (for image uploads)

### 1. Backend Setup

1. Open a terminal and navigate to the `server` directory:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy the example `.env` file:
   ```bash
   cp .env.example .env
   ```
4. Fill in your `.env` file with your credentials (MongoDB URI, JWT secret, and Cloudinary keys).
5. Start the backend server:
   ```bash
   npm run dev
   ```
   *The server should now be running on `http://localhost:5000`*

### 2. Frontend Setup

1. Open another terminal and navigate to the `client` directory:
   ```bash
   cd client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the frontend development server:
   ```bash
   npm run dev
   ```
   *The client should now be running on `http://localhost:5173`*

Enjoy testing the app! You can create two separate accounts in two different browser windows to test the real-time Socket.io notifications.
