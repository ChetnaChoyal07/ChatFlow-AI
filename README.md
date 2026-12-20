# ChatFlow AI 🤖

A full-stack AI chatbot application built with React, TypeScript, Node.js, Google Gemini AI, and MySQL.

ChatFlow AI provides an interactive workspace where users can chat with an AI assistant, maintain conversation history, and manage their conversations.

## ✨ Features

- AI-powered conversations using Google Gemini
- Real-time streaming responses
- Persistent conversation history using MySQL
- Create and delete conversations
- Edit previous messages and regenerate responses
- Markdown rendering and code syntax highlighting
- Copy AI responses and code snippets
- Light and dark mode
- Search conversation history
- Export conversation history as JSON
- Responsive user interface

## 🛠️ Tech Stack

**Frontend**

- React
- TypeScript
- Vite
- Tailwind CSS
- Lucide React
- React Markdown

**Backend**

- Node.js
- Express.js
- Google Gemini API
- MySQL
- Helmet
- CORS
- Express Rate Limit

## 📁 Project Structure

```text
ChatFlow-AI/
├── public/
├── src/
│   ├── assets/
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
├── server/
│   ├── db.js
│   ├── server.js
│   └── package.json
├── .gitignore
├── package.json
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/ChetnaChoyal07/ChatFlow-AI.git
cd ChatFlow-AI
```

### 2. Install frontend dependencies

```bash
npm install
```

### 3. Install backend dependencies

```bash
cd server
npm install
```

### 4. Configure environment variables

Create a file named `.env` inside the `server` folder.

Add your own configuration:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_supported_gemini_model
FRONTEND_URL=http://localhost:5173

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=chatflow_ai
```

Never upload your actual `.env` file or API keys to GitHub.

### 5. Set up MySQL

Create a database named `chatflow_ai` and create the required `conversations` and `messages` tables.

### 6. Start the backend

Open a terminal:

```bash
cd server
node server.js
```

Backend runs at:

`http://localhost:5000`

### 7. Start the frontend

Open a second terminal from the project root:

```bash
npm run dev
```

Frontend runs at:

`http://localhost:5173`

## 🔐 Security

- API keys and database credentials are stored in environment variables.
- Environment files are excluded using `.gitignore`.
- Never commit private credentials to the repository.

## 👩‍💻 Developer

**Chetna Choyal**

GitHub: https://github.com/ChetnaChoyal07

## 📌 Project

ChatFlow AI — A full-stack AI chatbot project developed to explore modern frontend development, backend integration, AI APIs, and database management.
