# Sri Priya Textiles

Full-stack ecommerce starter for a wholesale and retail textile business in Madurai, Tamil Nadu.

## Technology
- Frontend: React + Vite
- Backend: Java 21 + Spring Boot 3.5
- Database: MongoDB Atlas (connection configured through an environment variable)

## Project structure
```text
Sri-Priya-Textiles/
├── frontend/
└── backend/
```

## Prerequisites
- Java 21+
- Node.js LTS and npm
- Git
- MongoDB Atlas account (not required just to start the backend)

## Run the frontend
Open a terminal in `frontend`:
```powershell
npm.cmd install
npm.cmd run dev
```
Open the local URL printed by Vite (usually http://localhost:5173).

## Run the backend
Open another terminal in `backend`:
```powershell
.\mvnw.cmd spring-boot:run
```
On macOS/Linux:
```bash
./mvnw spring-boot:run
```
Backend health endpoint: http://localhost:8080/api/health

If the Maven wrapper has not been downloaded yet, the first run requires internet access.
Alternatively, use installed Maven:
```powershell
mvn spring-boot:run
```

## MongoDB Atlas
Set `MONGODB_URI` to your Atlas connection string before running the backend. Keep credentials private; never commit them to GitHub.
PowerShell example for the current terminal only:
```powershell
$env:MONGODB_URI="mongodb+srv://<username>:<password>@<cluster-url>/sri_priya_textiles"
```

## Current scope
This is Stage 1: project scaffold, starter storefront page, backend health endpoint, and environment-based configuration. Product management, accounts, cart, checkout, payments, and admin features will be added in later stages.
