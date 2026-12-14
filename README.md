# ResolveX — IT Support Ticket Management System

**ResolveX** is a full-stack MERN (MongoDB, Express.js, React, Node.js) web-based IT support management platform that centralizes how organizations report, assign, track, and resolve employee technical issues.

Instead of scattered phone calls, emails, or chat messages, employees submit structured support tickets, administrators triage and assign technicians based on workload and specialty, and IT technicians resolve issues with full status tracking, resolution notes, and SLA analytics.

---

## Features and Functionality

### Core Modules & Role-Based Workflows
- **Authentication & Security**: JWT-based registration, login, logout, password hashing with `bcryptjs`, and protected routes.
- **Three User Roles (RBAC)**:
  - **Employee**: Register and log in, create support tickets with category/priority and file attachments, track live status, edit/delete their own `Open` tickets, and post comments.
  - **IT Support Technician**: View assigned tickets, accept support requests (`Open` → `In Progress`), update status (`In Progress` → `Resolved` / `Closed`), record mandatory resolution notes, and collaborate via comments.
  - **Admin**: View all organization tickets, assign/reassign technicians with live active workload counts, manage employee/technician/admin accounts, monitor priorities, and inspect service desk analytics.
- **Ticket Management**: Full CRUD lifecycle with permission checks, auto-generated sequential ticket IDs (`RX-1001+`), and an immutable activity audit trail (`activityLog`).
- **Search & Filters**: Search across ticket number, title, and description; filter by status (`Open`, `In Progress`, `Resolved`, `Closed`), priority (`Low`, `Medium`, `High`, `Critical`), category (`Hardware`, `Software`, `Network`, `Access & Accounts`, `Security`, `Other`), assignee, and sort order.
- **Dashboard Statistics**: Role-specific KPI cards, 7-day created-vs-resolved ticket chart, priority distribution bars, and recent ticket feed.
- **Error Handling & Validation**: Centralized Express error middleware (Mongoose validation, duplicate keys, invalid ObjectIds, JWT, and Multer limits) paired with inline frontend validation and toast alerts.

### Extra Features Included
- **Ticket Comments**: Threaded discussion inside each ticket with author role badges.
- **Email Notifications**: Nodemailer integration triggered on ticket creation, assignment, acceptance, status updates, and comments (uses SMTP when configured, or logs inspectable events in the Admin Analytics view).
- **File Attachments**: Multi-file upload (images, PDF, TXT, CSV, JSON, ZIP up to 5 MB each) via Multer.
- **Resolution Time Analytics**: Average, min, and max resolution hours, SLA breakdown by priority, category hotspots, and technician performance table.
- **Dark Mode**: Persistent light/dark theme toggle stored in `localStorage`.

---

## Technologies Used

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, React Router DOM 7, Tailwind CSS v4, Axios, Lucide React |
| **Backend** | Node.js, Express.js, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Multer, Nodemailer, `dotenv`, `cors` |
| **Database** | MongoDB (with `mongodb-memory-server` fallback for zero-config local development and testing) |
| **Testing** | Node.js built-in test runner (`node:test`), `node:assert/strict`, Supertest |

---

## Application Architecture

```text
ResolveX/
├── package.json                 # Root scripts (dev, server, client, build, test, seed)
├── client/                      # React + Vite + Tailwind CSS v4 frontend
│   ├── vite.config.js           # Proxies /api and /uploads to Express (:5000)
│   └── src/
│       ├── api/client.js        # Axios client with JWT interceptor
│       ├── context/             # AuthContext, ThemeContext, ToastContext
│       ├── components/          # Layout, Badges, TicketFormModal
│       └── pages/               # AuthPage, DashboardPage, TicketsPage,
│                                # TicketDetailPage, AnalyticsPage, UsersPage
└── server/                      # Express + Mongoose REST API
    ├── config/db.js             # MongoDB connection + memory-server fallback
    ├── models/                  # User.js, Ticket.js
    ├── middleware/              # auth.js (JWT + RBAC), errorHandler.js, upload.js
    ├── controllers/             # authController, ticketController,
    │                            # userController, analyticsController
    ├── routes/                  # authRoutes, ticketRoutes, userRoutes, analyticsRoutes
    ├── utils/                   # mailer.js, seed.js, seedCli.js, validators.js
    ├── tests/api.test.js        # Automated API integration test suite
    └── server.js                # Express app & startup
```

### Request Flow
```mermaid
flowchart LR
    UI["React SPA (:5173)"] -->|"Axios + Bearer JWT (/api/*)"| API["Express API (:5000)"]
    API --> MW["JWT Auth & RBAC Middleware"]
    MW --> CTRL["Controllers (Auth, Tickets, Users, Analytics)"]
    CTRL --> DB["MongoDB / Mongoose"]
    CTRL --> FS["Local Uploads (/uploads)"]
    CTRL --> MAIL["Nodemailer Dispatcher"]
```

### Key API Endpoints
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Tickets**: `GET /api/tickets`, `POST /api/tickets`, `GET /api/tickets/:id`, `PATCH /api/tickets/:id`, `DELETE /api/tickets/:id`
- **Workflow & Collaboration**: `PATCH /api/tickets/:id/assign` (Admin), `PATCH /api/tickets/:id/accept` (Tech/Admin), `PATCH /api/tickets/:id/status` (Tech/Admin), `POST /api/tickets/:id/comments`, `POST /api/tickets/:id/attachments`
- **Users (Admin)**: `GET /api/users`, `GET /api/users/technicians`, `POST /api/users`, `PATCH /api/users/:id`, `DELETE /api/users/:id`
- **Analytics**: `GET /api/analytics/dashboard`, `GET /api/analytics/notifications` (Admin)

---

## Setup and Installation Instructions

### Prerequisites
- **Node.js** v18+ (tested on Node v22.18.0) and **npm**
- **MongoDB** (optional for local dev — if MongoDB is not running locally, the server falls back to `mongodb-memory-server` automatically when `ALLOW_MEMORY_FALLBACK=true`)

### Steps
1. **Clone the repository**
   ```bash
   git clone https://github.com/nethradevi924-sys/ResolveX.git
   cd ResolveX
   ```
2. **Install dependencies** (root, server, and client)
   ```bash
   npm install
   npm install --prefix server
   npm install --prefix client
   ```
3. **Configure environment variables**
   Copy `server/.env.example` to `server/.env` (if not already present) and adjust values as needed:
   ```env
   PORT=5000
   NODE_ENV=development
   MONGODB_URI=mongodb://127.0.0.1:27017/resolvex
   ALLOW_MEMORY_FALLBACK=true
   JWT_SECRET=change_this_to_a_long_random_secret_in_production
   JWT_EXPIRES_IN=7d
   CLIENT_URL=http://localhost:5173
   ```
   *(Optional: add `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` to dispatch real emails instead of simulated logs.)*

---

## Instructions to Run the Application

1. **Start both Backend and Frontend in development mode**:
   ```bash
   npm run dev
   ```
   - Frontend UI: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
   *(Or run `npm run server` and `npm run client` in separate terminals.)*

2. **Sign in using pre-seeded demo accounts** (all demo accounts use password `password123`):
   | Role | Email | Password |
   | :--- | :--- | :--- |
   | **Admin** | `admin@resolvex.com` | `password123` |
   | **IT Technician** | `tech@resolvex.com` | `password123` |
   | **Employee** | `employee@resolvex.com` | `password123` |

3. **Run automated backend tests & production build**:
   ```bash
   npm test
   npm run build
   ```

---

## Application Screenshots

### Login Page
![Login Page](screenshots/login.png)

### Employee Dashboard
![Dashboard](screenshots/dashboard.png)

### Ticket Management
![Tickets](screenshots/tickets.png)

### Admin Analytics
![Analytics](screenshots/analytics.png)

---

## Short Demonstration (End-to-End Workflow)

1. **Employee Reports an Issue**: Sign in as `employee@resolvex.com` (or register a new Employee account), click **New Support Ticket**, enter a title, category (`Network`), priority (`Critical`), description, and optionally attach a diagnostic log or screenshot. The ticket is created with an `RX-XXXX` ID and `Open` status.
2. **Admin Triages & Assigns**: Sign in as `admin@resolvex.com`, view the unassigned ticket on the **Dashboard** or **All Tickets** table, and assign it to an IT technician (each technician shows their live active ticket count).
3. **Technician Accepts & Resolves**: Sign in as `tech@resolvex.com`, open **Assigned Tickets**, click **Accept** (`Open` → `In Progress`), post comments with the employee, enter **Resolution Notes**, and mark the ticket **Resolved**.
4. **Analytics & Audit Trail**: Admins and Technicians can open **Analytics & SLA** to inspect average resolution hours by priority, category hotspots, technician performance, and dispatched email notification events.

---

## AI Development Experience (Code0)

During the development of ResolveX, **Code0** was used as an AI pair-programming assistant to accelerate design, implementation, testing, and debugging while keeping code modular and maintainable.

### Specific Tasks Completed with Code0
1. **Database Schema & Counter Architecture**: Designed the Mongoose models in `server/models/User.js` and `server/models/Ticket.js`, including atomic sequential ticket numbering (`RX-1001+`), password hashing hooks, embedded comments/attachments, and the `activityLog` audit schema.
2. **REST API & Role-Based Access Control (RBAC)**: Implemented the Express controllers and middleware (`auth.js`, `ticketController.js`, `userController.js`, `analyticsController.js`) enforcing strict permissions—such as restricting employees to editing/deleting only their own `Open` tickets and requiring resolution notes before marking tickets `Resolved`.
3. **Role-Adaptive React + Tailwind CSS v4 UI**: Built the multi-role frontend (`AuthPage.jsx`, `DashboardPage.jsx`, `TicketsPage.jsx`, `TicketDetailPage.jsx`, `AnalyticsPage.jsx`, `UsersPage.jsx`) with real-time search/filters, file upload modals, SVG/CSS analytics visuals, and persistent light/dark mode.
4. **Automated API Integration Testing**: Created the 7-test integration suite in `server/tests/api.test.js` using `node:test`, `supertest`, and `mongodb-memory-server` to verify auth, RBAC boundaries, file uploads, workflow transitions, comments, search, and analytics.
5. **Environment & Connectivity Debugging**: Diagnosed and resolved relative `.env` loading issues when launching `server/server.js` from the repository root (`path.resolve(__dirname, '.env')`) and wired a graceful `mongodb-memory-server` fallback in `server/config/db.js` when local `mongod` is unavailable.
