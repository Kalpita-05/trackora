# Trackora — QR-Based Product Warranty & Batch Tracking Platform

Trackora is an enterprise-grade full-stack platform delivering individual QR-based electronic product tracking, digital warranty management, batch-level expiry tracking, inventory management, and multi-channel alerts across three core user roles:
- 🏭 **Manufacturer**: Issues durable batches, generates unique unit QR codes, tracks product lifecycles, and manages warranty policies.
- 🏪 **Shopkeeper**: Receives durable inventory batches, activates product sales, registers digital customer warranties, and manages shelf stock.
- 👤 **Customer**: Scans product QR codes to verify product authenticity, views digital warranty coverage and service schedules, and receives automated maintenance notifications.

---

## 🛠 Technology Stack & Port Allocation

| Component | Technology | Runtime / Build Tool | Port |
| :--- | :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript/JavaScript, Vite 8, Tailwind CSS | Node.js (v18+ / v20+ LTS) | `http://localhost:3000` |
| **Backend** | Java 17, Spring Boot 3.3.5, Spring Security 6, JJWT | Maven Wrapper (`mvnw` / `mvnw.cmd`) | `http://localhost:8080` |
| **Database** | MongoDB Atlas (Cloud) / Local MongoDB | Database Name: `trackora_db` | Cloud / 27017 |

---

## 📋 Prerequisites & Required Software

Before setting up Trackora, ensure the following software is installed on your machine:

1. **Git**: [Download Git](https://git-scm.com/downloads) (verify with `git --version`)
2. **Java 17 JDK**: Eclipse Temurin 17 or OpenJDK 17 LTS:
   - [Download Eclipse Temurin 17 (Adoptium)](https://adoptium.net/temurin/releases/?version=17)
   - Verify in your terminal:
     ```bash
     java -version
     javac -version
     ```
   - Ensure your `JAVA_HOME` environment variable points to your JDK 17 installation folder.
3. **Node.js & npm**: Node.js v18.x or v20.x LTS:
   - [Download Node.js](https://nodejs.org/)
   - Verify in your terminal:
     ```bash
     node -v
     npm -v
     ```
4. **Apache Maven**: **Not required!** The project includes the official **Maven Wrapper** (`mvnw` / `mvnw.cmd`), which downloads and runs the exact required Maven version (3.10.2) automatically.

### Recommended IDE & Extensions
- **Visual Studio Code**:
  - *Extension Pack for Java* (Microsoft)
  - *Spring Boot Extension Pack* (VMware)
  - *Tailwind CSS IntelliSense*
  - *ESLint* & *Prettier*
- **IntelliJ IDEA** (Community or Ultimate):
  - Automatically imports Maven projects upon opening `backend/pom.xml`.

---

## 🚀 Cloning and Initial Repository Setup

Clone the repository to your local computer:

```bash
git clone https://github.com/Kalpita-05/trackora.git
cd trackora
```

Make sure your local branch is synchronized with the latest upstream code:

```bash
git checkout main
git pull origin main
```

---

## ⚙️ Environment Variables Configuration

Trackora separates configuration from code. You must set environment variables for both the backend and frontend.

### 1. Frontend Environment (`frontend/`)

The frontend uses Vite environment variables prefixed with `VITE_`.

1. Navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Copy the template file `.env.example` to create your local `.env`:
   - **Windows (PowerShell)**:
     ```powershell
     Copy-Item .env.example .env
     ```
   - **Windows (CMD)**:
     ```cmd
     copy .env.example .env
     ```
   - **macOS / Linux**:
     ```bash
     cp .env.example .env
     ```
3. Default contents of `frontend/.env`:
   ```properties
   # Points to the Spring Boot backend
   VITE_API_URL=http://localhost:8080
   ```

---

### 2. Backend Environment (`backend/`)

> [!IMPORTANT]
> **Why Spring Boot Does NOT Automatically Read `.env` Files:**
> Unlike Node.js applications that often use the `dotenv` package, standard Spring Boot applications read configuration from:
> 1. Operating system environment variables
> 2. Java system properties passed via `-D` flags
> 3. IDE Run/Debug configuration parameters
> 4. `application.properties`
>
> Therefore, placing values inside a `backend/.env` file will **not** automatically inject them into Spring Boot unless you export them in your terminal or configure them in your IDE.

#### Identified Backend Environment Variables:

| Variable Name | Required | Default / Fallback | Description |
| :--- | :--- | :--- | :--- |
| `MONGO_URI` | **Yes (for Atlas)** | `mongodb://localhost:27017/trackora_db?serverSelectionTimeoutMS=3000` | MongoDB Atlas cluster connection string. |
| `MONGO_DB` | No | `trackora_db` | Target MongoDB database name. |
| `PORT` | No | `8080` | Backend HTTP listening port. |
| `FRONTEND_URL` | No | `http://localhost:3000,http://localhost:5173,...` | Whitelisted frontend origins for CORS. |
| `JWT_SECRET` | Recommended | Built-in fallback | Minimum 256-bit secret key used to sign and verify JWT authentication tokens. |
| `JWT_EXPIRATION_MS` | No | `86400000` (24 Hours) | Lifespan of generated JWT tokens in milliseconds. |

---

## ☁️ Connecting to Our Shared MongoDB Atlas Database (`trackora_db`)

Follow these steps to connect your local backend instance to our team's MongoDB Atlas cluster:

### Step 1: Whitelist Your IP Address in MongoDB Atlas
1. Log in to [MongoDB Atlas](https://cloud.mongodb.com/).
2. In the left navigation sidebar, select **Security** → **Network Access**.
3. Click **Add IP Address**.
4. Select **Add Current IP Address** (or `0.0.0.0/0` to allow access from any network during development).
5. Click **Confirm**.

### Step 2: Obtain or Confirm Your Database User Credentials
1. In the Atlas sidebar, select **Security** → **Database Access**.
2. Ensure you have a database user with **Read and write to any database** (or specific permissions on `trackora_db`).
3. Note down your `<db_username>` and `<db_password>`.

### Step 3: Format the Connection URI
Substitute your actual credentials and cluster URL:
```text
mongodb+srv://<db_username>:<db_password>@<your-cluster-url>/trackora_db?retryWrites=true&w=majority
```
> [!WARNING]
> If your database password contains special characters (such as `@`, `:`, `/`, `?`, `#`, `!`), you must [URL-encode](https://www.w3schools.com/tags/ref_urlencode.ASP) them (e.g. `@` becomes `%40`, `#` becomes `%23`).

---

## 🏃 Running the Application (Two-Terminal Workflow)

Always run the backend and frontend in **two separate terminal windows**.

```
┌─────────────────────────────────┐       ┌─────────────────────────────────┐
│     TERMINAL 1 (Backend)        │       │     TERMINAL 2 (Frontend)       │
│  Spring Boot REST API           │       │  React 19 + Vite Application    │
│  Port: http://localhost:8080    │ ◄──── │  Port: http://localhost:3000    │
└────────────────┬────────────────┘       └─────────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│     SHARED DATABASE             │
│  MongoDB Atlas: trackora_db     │
└─────────────────────────────────┘
```

### Terminal 1: Start the Backend (Port 8080)

1. Open Terminal 1 and navigate to `backend/`:
   ```bash
   cd backend
   ```

2. Configure environment variables and run using the Maven Wrapper:

   #### On Windows (PowerShell):
   ```powershell
   # 1. Set MongoDB Atlas connection string (replace credentials)
   $env:MONGO_URI="mongodb+srv://<db_username>:<db_password>@<cluster-url>/trackora_db?retryWrites=true&w=majority"

   # 2. (Optional) Set custom JWT secret
   $env:JWT_SECRET="trackora_super_secret_jwt_signing_key_must_be_at_least_256_bits_length_12345"

   # 3. Start Spring Boot using the Maven Wrapper
   .\mvnw.cmd spring-boot:run
   ```

   #### On Windows (Command Prompt - CMD):
   ```cmd
   set MONGO_URI=mongodb+srv://<db_username>:<db_password>@<cluster-url>/trackora_db?retryWrites=true&w=majority
   set JWT_SECRET=trackora_super_secret_jwt_signing_key_must_be_at_least_256_bits_length_12345
   mvnw.cmd spring-boot:run
   ```

   #### On macOS / Linux (Terminal):
   ```bash
   # Ensure wrapper script has execute permissions
   chmod +x ./mvnw

   # Export environment variables
   export MONGO_URI="mongodb+srv://<db_username>:<db_password>@<cluster-url>/trackora_db?retryWrites=true&w=majority"
   export JWT_SECRET="trackora_super_secret_jwt_signing_key_must_be_at_least_256_bits_length_12345"

   # Start Spring Boot
   ./mvnw spring-boot:run
   ```

   *When the backend starts successfully, you will see:*
   ```text
   Tomcat started on port 8080 (http) with context path '/'
   Started TrackoraApplication in X.XXX seconds
   ```

---

### Terminal 2: Start the Frontend (Port 3000)

1. Open Terminal 2 and navigate to `frontend/`:
   ```bash
   cd frontend
   ```

2. Install dependencies (only required the first time or after `package.json` changes):
   ```bash
   npm install
   ```

3. Launch the frontend development server:
   ```bash
   npm run dev
   ```

4. Open your web browser and navigate to:
   ```
   http://localhost:3000
   ```

---

## 🔍 Verification & Health Checking

### 1. Verify Backend Health & MongoDB Connection

Run this in your terminal or open in your browser:
```bash
curl http://localhost:8080/api/health
```

**Expected JSON Response:**
```json
{
  "status": "UP",
  "database": "CONNECTED",
  "databaseName": "trackora_db",
  "service": "Trackora Backend API",
  "environment": "development",
  "timestamp": "2026-11-27T15:30:00.000Z"
}
```
- If `"database": "CONNECTED"`, the backend has successfully pinged `trackora_db` on MongoDB Atlas.
- If `"database": "DISCONNECTED"`, check the terminal logs for IP access or authentication errors (see Troubleshooting).

### 2. Verify Authentication Endpoints

#### Register a Manufacturer:
```bash
curl -X POST http://localhost:8080/api/auth/manufacturer/register \
  -H "Content-Type: application/json" \
  -d '{
    "companyName": "Apex Technologies India Ltd",
    "representativeName": "Rajesh Kumar",
    "email": "rajesh@apextech.com",
    "mobileNumber": "+91 98201 11223",
    "password": "Password@123",
    "gstin": "27AAPCA1234F1Z5"
  }'
```
*Expected: HTTP 201 Created with signed JWT token and user profile.*

#### Authenticate with Login:
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "rajesh@apextech.com",
    "password": "Password@123"
  }'
```
*Expected: HTTP 200 OK with JWT token.*

#### Verify Protected Route (`GET /api/auth/me`):
```bash
curl http://localhost:8080/api/auth/me \
  -H "Authorization: Bearer <PASTE_JWT_TOKEN_HERE>"
```
*Expected: HTTP 200 OK returning authenticated profile. Without the token, it returns HTTP 401 Unauthorized.*

### 3. Verify in Browser UI
1. Visit `http://localhost:3000`. The **Trackora Authentication Portal** opens.
2. Select **Manufacturer** or **Shopkeeper** and register an account.
3. Upon registration, you are redirected directly to your role-specific dashboard.
4. Verify your company/shop name and role badge appear in the sidebar.
5. Click **Sign Out** at the bottom of the sidebar to return to the login screen.

---

## 🔧 Troubleshooting Common Errors

### 1. MongoDB IP Whitelist Error (`MongoSocketOpenException` / `MongoTimeoutException`)
- **Symptom**: Backend startup takes 30 seconds or `/api/health` reports `"database": "DISCONNECTED"`.
- **Cause**: Your current public IP address is not whitelisted in MongoDB Atlas.
- **Solution**:
  1. Open [MongoDB Atlas](https://cloud.mongodb.com/).
  2. Navigate to **Network Access**.
  3. Click **Add IP Address** → **Add Current IP Address**.
  4. Wait 1 minute for Atlas to apply the change, then re-check `/api/health`.

### 2. MongoDB Authentication Error (`MongoSecurityException` / `Auth failed`)
- **Symptom**: `Command failed with error 18 (AuthenticationFailed)`.
- **Cause**: Incorrect username or password in `MONGO_URI`.
- **Solution**:
  1. Double check the username in Atlas under **Database Access**.
  2. If the password has symbols like `@`, `#`, `$`, URL-encode them.
  3. Ensure the database user has permissions for `trackora_db`.

### 3. Java Version Conflict (`Unsupported class file major version` or `java: command not found`)
- **Symptom**: Maven build fails with class format errors or cannot locate `javac`.
- **Cause**: An older Java version (e.g., Java 8 or 11) is active on your PATH instead of Java 17.
- **Solution**:
  1. Run `java -version`. Ensure it outputs `openjdk version "17.x.x"`.
  2. On Windows, verify your `JAVA_HOME` System Variable is set to `C:\Program Files\Eclipse Adoptium\jdk-17...`.

### 4. CORS Policy Blocked in Browser
- **Symptom**: Browser console error: `Access to XMLHttpRequest at 'http://localhost:8080/api/...' from origin 'http://localhost:3000' has been blocked by CORS policy`.
- **Solution**:
  - The Spring Boot backend whitelist includes `http://localhost:3000` and `http://localhost:5173` by default.
  - Ensure the backend is actively running on port 8080.
  - If accessing from a custom IP/port, set `FRONTEND_URL` in the backend environment.

### 5. Port Already in Use (`Port 8080 was already in use` or `Port 3000 in use`)
- **Symptom**: Web server fails to bind to port 8080 or port 3000.
- **Solution**:
  - **Windows (PowerShell)**:
    ```powershell
    # Find process holding port 8080
    Get-NetTCPConnection -LocalPort 8080 | Select-Object OwningProcess
    # Terminate process (replace <PID>)
    Stop-Process -Id <PID> -Force
    ```
  - **macOS / Linux**:
    ```bash
    lsof -i :8080
    kill -9 <PID>
    ```

---

## 🌿 Git Branching & Team Contribution Guidelines

To ensure smooth teamwork and avoid merge conflicts or overwriting each other's code, follow these standard practices:

### 1. Never Commit Directly to `main`
- The `main` branch must always remain functional, tested, and deployable.
- All new features, enhancements, and fixes must be developed on isolated branches.

### 2. Branch Naming Conventions
Use clear, descriptive branch names:
- Features: `feature/<feature-name>` (e.g. `feature/qr-scanner`, `feature/warranty-claims`)
- Bug fixes: `bugfix/<issue-name>` (e.g. `bugfix/token-expiry`, `bugfix/cors-preflight`)
- Refactoring: `refactor/<module-name>` (e.g. `refactor/user-service`)

### 3. Step-by-Step Contribution Workflow

```bash
# 1. Switch to main and pull latest upstream changes
git checkout main
git pull origin main

# 2. Create and switch to your new feature branch
git checkout -b feature/qr-scanner-integration

# 3. Work on your feature, test both backend and frontend
# Run backend tests
cd backend && ./mvnw test

# Run frontend build check
cd ../frontend && npm run lint

# 4. Stage and commit your changes with clear messages
git add .
git commit -m "feat: implement shopkeeper QR scanning camera modal"

# 5. Before pushing, sync with latest main to resolve any conflicts locally
git checkout main
git pull origin main
git checkout feature/qr-scanner-integration
git merge main

# 6. Push your branch to GitHub
git push -u origin feature/qr-scanner-integration

# 7. Open a Pull Request (PR) on GitHub for code review before merging into main!
```

---

## 🔒 Security & Repository Hygiene Reminders

- **Never Commit Secrets**: Never commit `.env`, private keys, passwords, or Atlas URIs to Git.
- **Gitignore Protection**: Root `.gitignore` and `backend/.gitignore` are pre-configured to strictly ignore `target/`, `node_modules/`, `dist/`, `.env`, and IDE workspace files.
- **Keep Maven Wrapper Intact**: Always commit `mvnw`, `mvnw.cmd`, and `.mvn/wrapper/maven-wrapper.properties` so every teammate can execute builds without manual setup.
