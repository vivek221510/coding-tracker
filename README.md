# CodeArena — Competitive Programming Tracker

CodeArena is a full-stack competitive programming platform that enables users to track coding statistics, set personal milestones, and compete with friends through squad-based leaderboards.

## Motivation

Maintaining consistency in competitive programming becomes difficult over time. Asking friends about their coding progress every day is neither practical nor efficient.

CodeArena was built to solve this problem by bringing coding statistics, personal goals, and friendly competition into a centralized platform.

## Features

### Authentication & Security

- User registration and login
- JWT-based authentication using access and refresh tokens
- HTTP-only cookie-based authentication
- Automatic access token renewal using Axios interceptors
- Queued request handling during token renewal
- Protected frontend and backend routes
- Squad-specific role-based authorization

### Coding Platform Integration

- LeetCode integration using GraphQL APIs
- Codeforces integration using REST APIs
- Manual synchronization of coding statistics
- Persistent storage of platform profiles and statistics
- Unique solved-problem tracking for Codeforces

### Personal Dashboard

- Centralized coding statistics
- Total solved problems across supported platforms
- Current and maximum contest ratings
- Contest participation statistics
- Custom milestone tracking
- Goal progress visualization
- Persistent milestone storage across sessions

### Squad Management

- Create public and private squads
- Join squads using unique invite codes
- Request-based approval for private squads
- Creator, admin, and member permissions
- Accept and reject join requests
- Promote and demote administrators
- Remove members and leave squads
- Squad-based competitive leaderboards

### Leaderboard

- Ranking based on total solved problems
- Codeforces rating as a secondary ranking criterion
- Top performer visualization
- Centralized backend ranking logic

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, React Router, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose ODM |
| Authentication | JWT, bcrypt, HTTP-only cookies |
| API Communication | Axios, REST APIs, GraphQL |
| Version Control | Git, GitHub |

## System Architecture

CodeArena follows a client-server architecture with a modular monolithic backend.

```text
React Frontend
      |
      | HTTP / Axios
      |
Express.js Backend
      |
      |-- Routes
      |-- Middleware
      |-- Controllers
      |-- Models
      |-- Utilities
      |
      |-- MongoDB (Mongoose)
      |
      |-- LeetCode GraphQL API
      |-- Codeforces REST API
```

The frontend communicates with the backend through REST-style APIs. The backend handles authentication, authorization, business logic, database operations, and external platform integrations.

## Database Design

| Collection | Responsibility |
|---|---|
| User | User identity and authentication |
| PlatformProfile | Linked coding platform accounts |
| PlatformStats | Coding statistics and contest ratings |
| Squad | Squad details, membership and administration |
| SquadRequest | Private squad membership requests |
| Milestone | User-specific coding goals |

## Engineering Decisions

### Manual Data Synchronization

Platform statistics are synchronized on demand rather than through continuous polling. This reduces unnecessary external API requests and gives users control over synchronization.

The trade-off is that stored statistics may become stale until the next sync.

### Automatic Token Renewal

Axios response interceptors handle expired access tokens by requesting a new access token and retrying failed requests.

A shared request queue coordinates concurrent authentication failures while a refresh request is in progress.

### Transaction-Based Squad Operations

MongoDB transactions ensure that accepting a squad join request and updating its status are performed atomically, preventing inconsistent membership records.

### Resource-Specific Authorization

Squad permissions are verified against current database records rather than stored as global roles in JWTs. This allows users to hold different roles across different squads.

### Centralized Error Handling

Reusable middleware and utilities provide consistent API responses, asynchronous error handling, and authentication checks.

### Parallel Platform Synchronization

Independent platform synchronization requests can execute concurrently using `Promise.all`, reducing unnecessary sequential waiting.

## Project Structure

```text
coding-tracker/
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── pages/
│       ├── routes/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   └── src/
│       ├── controllers/
│       ├── models/
│       ├── middlewares/
│       ├── routes/
│       ├── utils/
│       ├── db/
│       └── app.js
│
└── README.md
```

## Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB
- Git

### Clone the Repository

```bash
git clone https://github.com/vivek221510/coding-tracker.git
cd coding-tracker
```

### Backend Setup

```bash
cd server
npm install
npm run dev
```

Configure the backend environment variables for MongoDB connectivity, JWT secrets, token expiration, and frontend origin before starting the server.

### Frontend Setup

Open a separate terminal:

```bash
cd client
npm install
npm run dev
```

Configure `VITE_API_URL` in the frontend environment file to point to the backend API.

Never commit environment files containing credentials or secrets.

## Future Improvements

- Complete CodeChef integration
- Platform-specific synchronization timestamps
- API rate limiting and synchronization cooldowns
- Background job queues for large-scale synchronization
- Refresh token rotation and reuse detection
- Coding streak and historical progress tracking
- Contest calendar
- Automated integration testing
- Personalized problem recommendations

## Author

**Vivek Kurapati**

Computer Science undergraduate interested in software engineering, backend development, and competitive programming.
