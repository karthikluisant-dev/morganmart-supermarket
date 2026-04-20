# Morgan Smart Mart - Backend

.NET 8 Web API + EF Core + SQL Server + JWT/Identity (Clean Architecture)

## Structure
- `MorganSmartMart.Domain` — Entities & domain primitives
- `MorganSmartMart.Application` — DTOs, services, validators, mapping
- `MorganSmartMart.Infrastructure` — DbContext, Identity, JWT, migrations
- `MorganSmartMart.API` — Controllers, Program.cs, Swagger

## Module 1
Brands, Categories, Subcategories, Products + JWT Auth (Admin / Manager / Cashier roles)

## Setup

1. Update `appsettings.json` connection string if needed (defaults to LocalDB)
2. From `backend/` folder:
   ```
   dotnet restore
   dotnet build
   dotnet ef migrations add InitialCreate -p src/MorganSmartMart.Infrastructure -s src/MorganSmartMart.API
   dotnet run --project src/MorganSmartMart.API
   ```
3. Open Swagger: `https://localhost:5001/swagger`

## Default Admin
- Email: `admin@morganmart.com`
- Password: `Admin@123`

## Endpoints
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET/POST/PUT/DELETE /api/brands`
- `GET/POST/PUT/DELETE /api/categories`
- `GET/POST/PUT/DELETE /api/subcategories?categoryId=`
- `GET/POST/PUT/DELETE /api/products?search=&brandId=&subcategoryId=`
