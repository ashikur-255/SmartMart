# SmartMart POS & Inventory Management System

Full-stack Point of Sale (POS), Inventory, Purchase, Sales Returns, Refunds, Master Data, Reports & Analytics platform built with **ASP.NET Core (.NET 9)**, **Entity Framework Core (SQL Server)**, and **Angular 19 + Angular Material**.

## Tech Stack
- **Backend**: ASP.NET Core Web API (.NET 9), Entity Framework Core, SQL Server, JWT Authentication, Serilog, Swagger
- **Frontend**: Angular 19 (Standalone Components), Angular Material, Chart.js, pdfMake, SheetJS (`xlsx`)
- **Containers & CI/CD**: Docker, Docker Compose (SQL Server 2022 + .NET API + Nginx Angular SPA), GitHub Actions + GitHub Container Registry (`ghcr.io`)

## Run with Docker (Recommended)
1. Copy the sample environment file and adjust secrets if needed:
   ```bash
   cp .env.example .env
   ```
2. Build and start all services (`sqlserver`, `backend`, `frontend`):
   ```bash
   docker compose up --build -d
   ```
3. Open the app:
   - **Frontend**: http://localhost:4200
   - **Backend Swagger**: http://localhost:5188/swagger
   - **API Health**: http://localhost:5188/health

## Run Locally (Without Docker)
1. **Backend API**:
   ```powershell
   dotnet run --project Backend\SmartMart.API\SmartMart.API.csproj --launch-profile https
   ```
2. **Frontend Angular**:
   ```powershell
   cd Frontend
   npm install
   npm start
   ```
3. Access http://localhost:4200 (`https://localhost:7135` API).

## Default Seeded Admin Credentials
- **Username**: `admin`
- **Password**: `Admin@123`

## CI/CD Pipeline
Defined in `.github/workflows/ci-cd.yml`:
- **`backend`**: Restores, builds (`Release`), and publishes `SmartMart.API`.
- **`frontend`**: Installs dependencies (`npm ci`) and builds the production Angular bundle (`npm run build`).
- **`docker`**: Validates `docker compose config`, builds both `Backend/Dockerfile` and `Frontend/Dockerfile`, and publishes images to GitHub Container Registry (`ghcr.io`) on pushes to `main`.

