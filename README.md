# ProductWise

ProductWise is a product transparency platform for manufacturers, administrators, and future consumer-facing clients. The current repository is focused on the web application:

- Angular web frontend for authentication, manufacturer workflows, and admin dashboards.
- Node.js/Express backend API.
- MongoDB database.
- Docker Compose setup for local development and review.

The project is designed around a simple workflow: manufacturers register their company, upload verification information, and manage products after approval. Administrators review manufacturer applications, manage users, categories, products, and platform notifications. The next planned product surface is a mobile experience for consumers, with product lookup, QR scanning, reviews, and an AI chatbot to answer questions about products and sustainability signals.

## Prerequisites

Install these tools before running the project:

- Git
- Docker Desktop, recommended for the fastest setup
- Node.js 20 LTS, only required for non-Docker development
- npm, included with Node.js
- A code editor such as VS Code

For Windows, make sure Docker Desktop is running before using Docker commands.

## Quick Start With Docker

From the repository root:

```bash
docker compose up -d --build
```

Open the app:

```text
Frontend: http://localhost:4200
Backend API: http://localhost:5001
MongoDB: localhost:27017
```

Create a local test admin account on demand:

```bash
docker compose exec backend npm run create-admin
```

Default local admin credentials:

```text
Username: admin
Password: change-me-admin
Email: admin@productwise.dev
```

You can override the admin values:

```bash
docker compose exec backend npm run create-admin -- --username=admin --email=admin@example.com --password=strong-password
```

The command is safe to run more than once. If the admin already exists, it reports that and exits.

## Non-Docker Setup

Install dependencies:

```bash
cd backend
npm install
cd ../frontend
npm install
```

Create a backend environment file:

```bash
cd backend
cp .env.example .env
```

On Windows PowerShell, use:

```powershell
cd backend
Copy-Item .env.example .env
```

Edit `backend/.env` and set at least:

```text
PORT=5001
MONGODB_URI=mongodb://localhost:27017/PFEproductwiseDB
JWT_SECRET=replace-with-a-strong-secret
FRONTEND_URL_WEB=http://localhost:4200
```

Start MongoDB locally, then run the backend:

```bash
cd backend
npm run dev
```

Create a test admin account:

```bash
npm run create-admin
```

In a second terminal, run the frontend:

```bash
cd frontend
npm start
```

Open:

```text
http://localhost:4200
```

## Environment Variables

Backend variables live in `backend/.env`. Do not commit real `.env` files.

Common variables:

```text
PORT=5001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/PFEproductwiseDB
JWT_SECRET=replace-with-a-strong-secret
JWT_EXPIRES_IN=1h
FRONTEND_URL_WEB=http://localhost:4200

GEMINI_API_KEY=replace-with-your-gemini-api-key
GEMINI_API_BASE_URL=https://generativelanguage.googleapis.com/v1beta/models
GEMINI_MODEL_NAME=gemini-2.0-flash

SENDGRID_API_KEY=replace-with-your-sendgrid-api-key
EMAIL_FROM_ADDRESS=no-reply@example.com

ADMIN_USERNAME=admin
ADMIN_EMAIL=admin@productwise.dev
ADMIN_PASSWORD=change-me-admin
ADMIN_FIRST_NAME=ProductWise
ADMIN_LAST_NAME=Admin
```

Rotate any API keys that were previously committed or shared. Removing a secret from the working tree prevents future exposure, but it does not make the old key safe again.

## Useful Commands

Docker:

```bash
docker compose up -d --build
docker compose ps
docker compose logs -f backend
docker compose exec backend npm run create-admin
docker compose down
```

Backend:

```bash
cd backend
npm run dev
npm start
npm run create-admin
npm run create-admin -- --username=admin --email=admin@example.com --password=strong-password
```

Frontend:

```bash
cd frontend
npm start
npm run build
npm test
```

## Jenkins CI

The repository includes a root `Jenkinsfile` for a quick continuous integration check.

The pipeline runs:

1. `npm ci` in `backend`
2. `npm ci` in `frontend`
3. `npm run build` in `frontend`
4. `docker compose config`
5. `docker compose build`

Jenkins agent requirements:

- Git
- Node.js 20 and npm
- Docker with Docker Compose
- Access to the Docker daemon if the Docker stages are enabled

The pipeline is written to run on either Windows or Linux Jenkins agents. It uses `bat` on Windows and `sh` on Linux.

Backend tests are not enabled yet because the current backend `npm test` script is still a placeholder that exits with an error. Once real tests exist, add a backend test stage after `Backend Install`.

## Main Workflows

Admin workflow:

1. Log in with an admin account.
2. Review pending manufacturer registrations.
3. Approve, reject, or request more information.
4. Manage users, categories, products, and notifications.

Manufacturer workflow:

1. Register a manufacturer account.
2. Submit company information and verification documents.
3. Wait for admin approval.
4. Manage the company profile and product catalog after approval.

Future consumer workflow:

1. Use a mobile app to scan a QR code or search for a product.
2. View product details, manufacturer information, reviews, and sustainability signals.
3. Ask a chatbot questions about ingredients, certifications, usage, safety, comparisons, or environmental impact.
4. Leave reviews and save product history.

## Planned Expansion

The repository is currently being cleaned into a web-first project. A mobile client can be added later as a separate app that consumes the same backend API.

Possible future additions:

- Consumer mobile app with QR scanning and product lookup.
- AI chatbot connected to the product catalog and review data.
- Product comparison and recommendation features.
- Manufacturer analytics for views, scans, reviews, and approval status.
- Admin moderation tools for reviews and chatbot safety.
- Public product pages for search engine visibility.
- CI pipeline with Jenkins to install, build, test, and optionally build Docker images.
- Stronger production deployment setup with managed secrets, backups, HTTPS, and environment-specific configuration.

## Troubleshooting

If admin login fails:

```bash
docker compose exec backend npm run create-admin
```

Then try:

```text
Username: admin
Password: change-me-admin
```

If the backend cannot connect to MongoDB in Docker, check that `MONGODB_URI` is:

```text
mongodb://mongo:27017/PFEproductwiseDB
```

If the frontend cannot reach the API, confirm the backend is running:

```bash
docker compose ps
```

If Docker still uses old code after edits:

```bash
docker compose up -d --build
```

If ports are already in use, stop the conflicting service or change the published ports in `docker-compose.yml`.

## Repository Notes

Keep these files tracked:

- `package.json`
- `package-lock.json`
- `Dockerfile`
- `docker-compose.yml`
- `.env.example`

Do not track:

- `node_modules/`
- `backend/.env`
- real API keys
- uploaded user files
- build output such as `dist/`, `.angular/`, and `coverage/`
