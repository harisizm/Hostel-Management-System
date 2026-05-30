# 🏢 Paradise Hostel Management System

[![Node.js Version](https://img.shields.io/badge/node-%3E%3D%2018.0.0-blue.svg)](https://nodejs.org)
[![React Version](https://img.shields.io/badge/react-18.x-orange.svg)](https://react.dev)
[![MySQL Version](https://img.shields.io/badge/mysql-%3E%3D%208.0-blue.svg)](https://www.mysql.com)
[![Vite](https://img.shields.io/badge/vite-5.x-purple.svg)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/tailwind-3.x-teal.svg)](https://tailwindcss.com)

A premium, full-stack hostel management web application designed to streamline and automate day-to-day hostel operations. Built using a robust **MySQL, Express, React, and Node.js (MERN with MySQL)** architecture, the system provides high-fidelity, role-based dashboard panels tailored individually for hostel residents (**Students**) and administrative supervisors (**Managers**).

This system replaces manual paperwork, spreadsheets, and physical registry logs with centralized databases. It contains modules for room allotment requests, weekly cafeteria mess menu scheduling, digital gate checkpoint registries (Attendance), billing invoice statements, account password recovery mechanisms, and maintenance ticket logs.

---

## ✨ Key Features

- **Double-Sided Portals**: Fully independent Student and Admin/Manager views with distinct user experiences and security boundaries.
- **Room Allotment Cockpit**: Interactive room map visualization showing block-wise room vacancy, bed allotment states, and instant pending request approvals.
- **Weekly Cafeteria Mess Menu**: Real-time weekly menu display with fully integrated CRUD capabilities for managers to update daily dishes.
- **Digital Gate Checkpoint (Attendance)**: Quick log registry tracking check-in and check-out times for students.
- **Billing & Invoice Ledger**: Dynamically generated monthly invoice statements with active transaction histories and ledger records.
- **Maintenance Tickets (Complaints)**: Interactive system enabling students to lodge maintenance requests (plumbing, WiFi, electrical) and track status changes in real-time.
- **Smart Password Reset**: Integrated secure wizard for account recovery, password changes, and admin approval workflows.
- **Database Auto-Seeding**: Fully automated schema synchronization and baseline data injection on initial boot.

---

## 🛠️ Tech Stack & Architecture

- **Frontend**: React (Vite-powered), React Router, Tailwind CSS, Axios, Context API (for global state management).
- **Backend**: Node.js, Express.js, JWT (JSON Web Tokens) for security.
- **Database**: MySQL (Connection pooling, structured relational schemas).
- **Design System**: Harmonious color palettes (Emerald themes for Students, Rose/Red themes for Admins), premium typography (Outfit & Inter via Google Fonts), sleek layout cards, and dynamic hover feedback.

---

## 📂 Project Structure & Directory Index

### 🖥️ Frontend (`frontend/`)

- [index.html](file:///d:/Coding/PROJECTS/FINISHED/MERN/Hostel%20Management%20System/frontend/index.html): The base template document. Loads Google Fonts and sets up the root React anchor `<div id="root">`.
- [vite.config.js](file:///d:/Coding/PROJECTS/FINISHED/MERN/Hostel%20Management%20System/frontend/vite.config.js) / `tailwind.config.js`: Build profiles, API dev server proxies, and layout utility presets.
- `src/main.jsx`: Bootstraps the React virtual DOM tree and wraps the application inside session providers.
- `src/App.jsx`: Declares the master React Routing table, mapping paths and protecting private sub-pages.
- `src/context/AuthContext.jsx`: Global authentication and session state provider syncing tokens with `localStorage`.
- `src/components/DashboardLayout.jsx`: Master navigation wrapper containing responsive sidebars, system announcements, and real-time clocks.
- `src/components/DashboardRoutes.jsx`: Role-verification guard checking privileges before rendering sub-pages.
- `src/components/Login.jsx`: Premium, unified login portal with sliding registration forms and secure account recovery wizards.
- `src/views/`: Individual client views:
  - *Student Views*: `RoomRequest`, `HostelHelp` (Complaints registry), `FeesLedger`, `Profile`.
  - *Admin Views*: `RoomAllotmentRequests` (visual room cockpit), `StatsDashboard`, `ManageAccounts`, `StudentDirectory`, `MessMenu` editor.

### ⚙️ Backend (`backend/`)

- [server.js](file:///d:/Coding/PROJECTS/FINISHED/MERN/Hostel%20Management%20System/backend/server.js): Entrypoint for the backend Express application. Mounts routing systems and defines global error handling middlewares.
- `config/db.js`: Manages the MySQL connection pool, triggers relational schema creations via structured raw DDLs, and performs automated auto-seeding when empty.
- `config/dbHelpers.js`: Utility helpers containing password-hashing hooks and response formatting wrappers.
- `middleware/authMiddleware.js`: Intercepts API requests to validate JWT Bearer signatures and filter roles.
- `routes/`: Express endpoint controllers segmented by logical features:
  - `auth.routes.js` — Self-registration, logins, profiles, and password request pipelines.
  - `student.routes.js` — Student rosters, profile records, and status updates.
  - `room.routes.js` — Allotment requests, floor layouts, vacancy charts, and bed maps.
  - `fee.routes.js` — Invoices, invoice modifications, and payment registry.
  - `complaint.routes.js` — Lodging complaints, updating resolution status, and tracking active queues.
  - `attendance.routes.js` — Clock-in/out gate checkpoint logs.
  - `staff.routes.js` — Employee directories and active personnel logs.
  - `mess.routes.js` — Cafeteria menu timetables and weekly schedulers.
  - `dashboard.routes.js` — Aggregate aggregations (occupancy rates, active complaints count, monthly income) for manager dashboards.

---

## ⚡ Step-by-Step Installation & Local Setup

Follow these simple instructions to launch the application on your computer.

### Step 1: Initialize the MySQL Database

1. Ensure a MySQL Server instance is running on your machine (e.g. via standard MySQL Installer, XAMPP, Docker, etc.).
2. Connect to your database using a manager tool like **MySQL Workbench** or the **command-line CLI**.
3. Create a clean database schema using the SQL query:
   ```sql
   CREATE DATABASE hostel_db;
   ```

### Step 2: Configure Backend Environment

1. Navigate into the `backend/` directory.
2. Create or verify a file named `.env` and configure your credentials:
   ```env
   # MySQL Database Configurations
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=YOUR_MYSQL_ROOT_PASSWORD_HERE
   DB_NAME=hostel_db
   DB_PORT=3306

   # Default Administrator Profile (Will auto-seed on initial launch)
   ADMIN_EMAIL=admin@gmail.com
   ADMIN_PASSWORD=admin123

   # Security Token Secret Signature
   JWT_SECRET=secret123
   PORT=5000
   ```
   *Replace `YOUR_MYSQL_ROOT_PASSWORD_HERE` with your actual MySQL password. If you don't have a password, leave it blank.*

### Step 3: Install Dependencies and Start Servers

Open two separate terminal windows:

#### Terminal 1: Backend Server
```bash
cd backend
npm install
npm run dev
```
> [!NOTE]
> The database schema synchronization and baseline data seeder are entirely **automated**. When the server starts up, it automatically creates the tables, builds relationships, and seeds baseline mock data (rooms, mess menus, staff entries, announcements, portals). You do not need to run manual migration or seeder scripts.

#### Terminal 2: Frontend Client
```bash
cd frontend
npm install
npm run dev
```
The React development server compiles and boots the frontend application. Open your browser to [http://localhost:5173](http://localhost:5173) to see the application running.

---

## 🔐 Credentials & Role-Based Portals

The application implements strict role-based access controls and boundary redirections. Try logging in in separate private windows to view both dashboard experiences:

| Portal Role | Target URL | Default Email | Default Password |
| :--- | :--- | :--- | :--- |
| **Student / Resident** | [http://localhost:5173/login](http://localhost:5173/login) | `student1@hostel.com` | `password123` |
| **Admin / Manager** | [http://localhost:5173/admin](http://localhost:5173/admin) | `admin@gmail.com` | `admin123` |

> [!WARNING]
> If a user attempts to cross-log (e.g. inputting Admin credentials inside the Student login form), the server will block the authentication handshake and return an unauthorized error to protect data boundaries.

---

## 📸 Application Screenshots

Here are high-resolution visual previews of the application interfaces:

### 🔑 Authentication Portals
*   **Admin Panel Login Interface**
    ![Admin Panel Login](screenshots/admin%20login.png)
*   **Student Account Registration & Authentication**
    ![Student Account Creation](screenshots/student%20login.png)
*   **Account Recovery & Password Reset Wizard**
    ![Password Reset Flow](screenshots/password%20reset.png)

### 📈 Resident Dashboards (Students)
*   **Student Master Dashboard Interface**
    ![Student Dashboard](screenshots/dashboard.png)
*   **Personal Profile & Announcement Feed**
    ![Student Profile](screenshots/profile%20and%20notifications.png)
*   **Active Maintenance Ticket Tracker**
    ![Complains](screenshots/complain%20track.png)

### ⚙️ Management Panels (Managers)
*   **Admin Central Management Console**
    ![Admin Panel](screenshots/admin%20panel.png)
*   **Automated Billing & Digital Fee Challan**
    ![Fee Challan](screenshots/challan.png)
*   **Cafeteria Mess Menu Weekly Scheduler**
    ![Mess Menu](screenshots/menu.png)
*   **Hostel Staff Roster Directory**
    ![Hostel Staff Management](screenshots/staff.png)

---

## 🚀 Cloud Deployment Masterclass: Deploying to Vercel with MySQL

To deploy a MERN app with a MySQL database (originally developed locally on your laptop) to a production-ready cloud environment like Vercel, you need to address a core challenge: **Vercel is a serverless, public-cloud platform, while your database is private and locked inside your physical laptop.**

To make the system fully running and functional online, follow this detailed roadmap.

```mermaid
graph TD
    subgraph Local Machine
        LocalDB[(MySQL Local)]
        LocalCode[Git Code Repository]
    end
    subgraph Cloud Infrastructure
        CloudDB[(Cloud MySQL - Aiven/Railway)]
        VercelFront[Vercel - Frontend React]
        RenderBack[Render/Railway - Node Backend]
    end
    LocalCode -->|Push to GitHub| GitHub[GitHub Repo]
    GitHub -->|Continuous Deployment| VercelFront
    GitHub -->|Continuous Deployment| RenderBack
    LocalDB -->|Export SQL Dump & Import| CloudDB
    RenderBack -->|Queries & Updates| CloudDB
    VercelFront -->|API Handshakes| RenderBack
```

---

### Step 1: Migrate Your Database to the Cloud

Since Vercel cannot reach `localhost:3306` inside your laptop, you must move your MySQL database to an online database provider.

#### Recommended Cloud MySQL Providers:
- **Aiven.io** (Has a highly robust free tier hosting MySQL)
- **Railway.app** (Offers cheap/free MySQL instances)
- **Clever Cloud** (Provides free-tier MySQL instances)

#### Migration Steps:
1. Create a free account on [Aiven.io](https://aiven.io) or [Railway](https://railway.app) and spawn a new **MySQL Database** service.
2. Once provisioned, note down the connection string parameters:
   - Host (e.g., `mysql-yourname.aivencloud.com`)
   - User (e.g., `avnadmin`)
   - Password (provided securely in the console)
   - Port (e.g., `12345`)
   - Database Name (`defaultdb` or create `hostel_db`)
3. Export your local MySQL schema and data (if any):
   ```bash
   mysqldump -u root -p hostel_db > backup.sql
   ```
4. Import your database schema and data into the cloud instance using your database client (like DBeaver or MySQL Workbench) or running the command:
   ```bash
   mysql -h YOUR_CLOUD_HOST -P YOUR_CLOUD_PORT -u YOUR_CLOUD_USER -p YOUR_CLOUD_DBNAME < backup.sql
   ```
   > [!TIP]
   > Since the backend automatically runs auto-seeding if tables are empty, you don't even have to import data! Simply creating the database on the cloud and letting the backend connect to it will trigger the auto-seeder to build the database automatically on first boot.

---

### Step 2: Deploy the Backend API Server

While you can technically configure Vercel to run Express via Serverless Functions, it is **highly recommended** to deploy a traditional Express backend to a containerized platform like **Render** or **Railway** because:
- Serverless functions have standard timeouts (e.g. 10s on Vercel Free).
- Connection pooling in traditional SQL databases doesn't work well with ephemeral serverless containers, leading to database exhaustion.
- Traditional Express servers stay warm, avoiding startup latency.

#### Recommended Hosting: [Render.com](https://render.com) (Completely Free for Hobby Projects)

1. **Commit your code to GitHub**: Create a repository and push your project files. Ensure your `node_modules` folders and local `.env` files are excluded via `.gitignore`.
2. **Create a Render Web Service**:
   - Sign up on Render and click **New > Web Service**.
   - Connect your GitHub repository.
3. **Configure Settings**:
   - **Root Directory**: `backend` (Since the backend files reside in the sub-folder).
   - **Build Command**: `npm install`
   - **Start Command**: `node server.js` (or whatever your production start command is in `package.json`).
4. **Define Environment Variables**:
   Click on the **Environment** tab and add the key-value pairs matching your `.env`, replacing localhost details with your cloud MySQL credentials:
   - `DB_HOST` = *Your Aiven/Railway host string*
   - `DB_PORT` = *Your cloud MySQL port*
   - `DB_USER` = *Your cloud MySQL user*
   - `DB_PASSWORD` = *Your cloud MySQL password*
   - `DB_NAME` = *Your cloud MySQL database name*
   - `JWT_SECRET` = *A strong random key*
   - `PORT` = `10000` (Render binds the service automatically, but this ensures a clean backup value)
5. **Launch Service**: Click **Create Web Service**. Once built, Render will provide you with a public URL (e.g., `https://hostel-backend.onrender.com`).

---

### Step 3: Deploy the Frontend on Vercel

With the Backend live on Render and the Database running on Aiven/Railway, you can deploy your React client on Vercel.

1. **Prepare Frontend Configuration**:
   Before deployment, double-check where your frontend is querying the backend API.
   - If your codebase contains a hardcoded URL like `http://localhost:5000` in your Axios configs, swap it to read from environment variables or a configuration helper, e.g.:
     ```javascript
     const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
     ```
2. **Deploy on Vercel**:
   - Log in to your [Vercel Dashboard](https://vercel.com) and click **Add New > Project**.
   - Import your GitHub repository.
3. **Configure Build Settings**:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend` (Since the React files reside in the sub-folder).
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. **Set Environment Variables**:
   Under the **Environment Variables** section, add:
   - Key: `VITE_API_URL`
   - Value: `https://hostel-backend.onrender.com` (Your Render API URL from Step 2)
5. **Deploy**: Click **Deploy**. Vercel will compile the React code and serve it via a global CDN.

---

### Step 4: Add CORS Authorization (Crucial Security Check)

Because your React app now lives at a custom URL (e.g., `https://hostel-frontend.vercel.app`) and requests files from Render, your backend must explicitly trust the Vercel domain to prevent **CORS (Cross-Origin Resource Sharing)** blocks.

1. Locate the CORS middleware configuration inside your `backend/server.js` or corresponding configuration.
2. Verify that CORS allows all origins `*` or includes your Vercel address:
   ```javascript
   // backend/server.js
   const cors = require('cors');
   app.use(cors({
     origin: ['https://hostel-frontend.vercel.app', 'http://localhost:5173'],
     credentials: true
   }));
   ```
3. Commit and push this change to your repository. Render will automatically redeploy the backend server, and everything will be fully functional.

---

## 📄 License & Attribution

This project is a standalone Hostel Management System. Documentation compiled from operational guides and codebase configurations.
