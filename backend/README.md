# Trackora Backend Service

Trackora Backend is a Spring Boot 3 RESTful service providing individual QR-based electronic product tracking, digital warranty management, batch-level expiry tracking, inventory management, and role-based access for Manufacturers, Shopkeepers, and Customers.

---

## Tech Stack

- **Java**: 17 (Eclipse Temurin / OpenJDK 17)
- **Framework**: Spring Boot 3.3.5
- **Build Tool**: Apache Maven (via included Maven Wrapper `mvnw` / `mvnw.cmd`)
- **Database**: MongoDB Atlas / Spring Data MongoDB
- **Security**: Spring Security 6 (Stateless, CSRF-disabled, JWT-ready)
- **Validation**: Jakarta Bean Validation (`spring-boot-starter-validation`)
- **Tokens**: JJWT (Java JWT) `0.12.6`

---

## Project Structure

```
backend/
├── .mvn/
│   └── wrapper/
│       ├── maven-wrapper.properties   # Maven Wrapper settings
├── src/
│   ├── main/
│   │   ├── java/com/trackora/
│   │   │   ├── TrackoraApplication.java     # Main Spring Boot application entry point
│   │   │   ├── config/
│   │   │   │   ├── CorsConfig.java          # Cross-Origin Resource Sharing (CORS) setup
│   │   │   │   └── SecurityConfig.java      # Spring Security & endpoint authorization rules
│   │   │   ├── controller/
│   │   │   │   └── HealthController.java    # GET /api/health endpoint
│   │   │   ├── dto/
│   │   │   │   └── HealthResponse.java      # Response payload record
│   │   │   ├── exception/
│   │   │   │   ├── ErrorResponse.java       # Centralized error DTO
│   │   │   │   └── GlobalExceptionHandler.java # @RestControllerAdvice error handler
│   │   │   ├── model/                       # MongoDB @Document entity models (placeholder)
│   │   │   ├── repository/                  # Spring Data MongoRepository interfaces (placeholder)
│   │   │   ├── security/                    # JWT token providers and filters (placeholder)
│   │   │   └── service/                     # Business logic services (placeholder)
│   │   └── resources/
│   │       └── application.properties       # Core application configuration
│   └── test/
│       └── java/com/trackora/
│           ├── TrackoraApplicationTests.java # Context loading test
│           └── controller/
│               └── HealthControllerTest.java # WebMvc + Security tests
├── .env.example                             # Environment variable template
├── .gitignore                               # Git ignore configuration
├── mvnw                                     # Linux / macOS Maven wrapper script
├── mvnw.cmd                                 # Windows Maven wrapper script
├── pom.xml                                  # Maven project object model & dependencies
└── README.md                                # This documentation
```

---

## Configuration & Environment Variables

Trackora Backend connects to MongoDB Atlas using the `MONGO_URI` environment variable.

| Variable Name | Required | Default Value | Description |
| :--- | :--- | :--- | :--- |
| `MONGO_URI` | Yes (for Atlas) | `mongodb://localhost:27017/trackora` | MongoDB Atlas or local connection string |
| `PORT` | No | `8080` | Server HTTP port |
| `FRONTEND_URL` | No | `http://localhost:3000,http://localhost:5173,...` | Allowed CORS origins |

> **Security Note**: Never commit actual database passwords or credentials to source control. Use environment variables or a `.env` file (which is git-ignored).

---

## Prerequisites

1. **Java 17 JDK** installed:
   ```bash
   java -version
   javac -version
   ```
2. You do **not** need Maven installed globally; the included Maven Wrapper (`mvnw` / `mvnw.cmd`) handles Maven automatically.

---

## Setup & Execution Instructions

### Windows (PowerShell)

1. Open PowerShell and navigate to the `backend` folder:
   ```powershell
   cd backend
   ```

2. (Optional) Set your MongoDB Atlas connection string:
   ```powershell
   $env:MONGO_URI="mongodb+srv://<username>:<password>@cluster0.mongodb.net/trackora?retryWrites=true&w=majority"
   ```

3. Build and run tests:
   ```powershell
   .\mvnw.cmd test
   ```

4. Start the backend application:
   ```powershell
   .\mvnw.cmd spring-boot:run
   ```

---

### Windows (Command Prompt - CMD)

1. Open CMD and navigate to the `backend` folder:
   ```cmd
   cd backend
   ```

2. (Optional) Set your MongoDB Atlas connection string:
   ```cmd
   set MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/trackora?retryWrites=true&w=majority
   ```

3. Build and run tests:
   ```cmd
   mvnw.cmd test
   ```

4. Start the backend application:
   ```cmd
   mvnw.cmd spring-boot:run
   ```

---

### macOS / Linux (Bash / Zsh)

1. Open Terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```

2. Ensure the wrapper script has execute permissions:
   ```bash
   chmod +x ./mvnw
   ```

3. (Optional) Set your MongoDB Atlas connection string:
   ```bash
   export MONGO_URI="mongodb+srv://<username>:<password>@cluster0.mongodb.net/trackora?retryWrites=true&w=majority"
   ```

4. Build and run tests:
   ```bash
   ./mvnw test
   ```

5. Start the backend application:
   ```bash
   ./mvnw spring-boot:run
   ```

---

## Verification

### Customer sign-in in local development

Use a test electronic sale registered by a Shopkeeper and sign in with the mobile number on that sale. Start the backend from `backend` with the explicit Spring `development` profile to enable the simulated Customer login code. In PowerShell, set `$env:DEMO_OTP_ENABLED = 'true'` and run `./mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=development'`. Keep this profile on your local test backend, since the sign-in form displays the simulated code.

Once running, the backend will be active at `http://localhost:8080`.

### 1. Test Health Endpoint (Public)

In your browser or terminal:
```bash
curl http://localhost:8080/api/health
```

Expected HTTP 200 Response:
```json
{
  "status": "UP",
  "service": "Trackora Backend API",
  "environment": "development",
  "timestamp": "2026-11-27T19:24:50.000Z"
}
```

### 2. Verify Security (Protected Endpoints)

Attempt to access any other endpoint without authentication:
```bash
curl -i http://localhost:8080/api/protected
```

Expected Response:
```http
HTTP/1.1 401 Unauthorized
```
