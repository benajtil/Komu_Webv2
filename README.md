# KOMU – Local Community Social Platform

A barangay-based social media platform that allows users to:
- interact within their local community
- post updates
- verify identities via barangay officials
- search within local scope

## Tech Stack
- Frontend: React (Vite)
- Backend: PHP
- Database: PostgreSQL

## Features
- Barangay-scoped feed
- Role-based access (admin, officials)
- Verification system
- Local search (people, posts, comments)
- Profile system

## Note
Sensitive files and uploads are excluded for security.

## Running it locally

1. Create a PostgreSQL database named `Komu`.
2. Copy `Komu_api/config/database.local.example.php` to `Komu_api/config/database.local.php` and add your database details.
3. Start the API: `php -S localhost:8000 -t Komu_api`
4. Start the frontend: `cd Komu_client`, then `npm install` and `npm run dev`

`Komu_api/sql/schema.sql` is an early version of the database and does not include every table the API uses yet.
