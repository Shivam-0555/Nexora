# WinterAid

WinterAid is a MERN-stack winter-relief coordination platform for NGOs, donors and volunteers.

## Features

- JWT authentication and bcrypt password hashing
- NGO campaign and item requirement management
- Public campaign search and filtering
- Donor pledges and pledge history
- NGO pledge acceptance/rejection/receipt confirmation
- Atomic volunteer task claiming and task status updates
- AWS S3 campaign and profile image uploads
- Role-protected REST APIs

## Local setup

1. Install Node.js 20+ and MongoDB.
2. From `frontend`, run `npm install`.
3. From `backend`, run `npm install`.
4. Copy `backend/.env.example` to `backend/.env` and configure it.
5. Start MongoDB.
6. Run `npm run dev --prefix backend`.
7. Run `npm run dev --prefix frontend`.

The frontend is available at `http://localhost:5173` and the API at `http://localhost:5000/api`.

## Environment variables

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign JWT tokens |
| `PORT` | Backend port |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated |
| `AWS_REGION` | AWS region |
| `AWS_S3_BUCKET` | S3 bucket name |

For S3, use an EC2 IAM role or local AWS credentials/environment variables. Never commit AWS secret keys.

## AWS S3 setup

1. Create an S3 bucket in your AWS region.
2. Add an IAM policy allowing `s3:PutObject`, `s3:GetObject` and `s3:DeleteObject` on `bucket/*`.
3. Attach that role to EC2 or configure a local AWS credential chain.
4. Set `AWS_REGION` and `AWS_S3_BUCKET`.
5. Keep public access blocked if using private bucket URLs with CloudFront or presigned URLs.

## EC2 deployment

1. Launch Amazon Linux or Ubuntu EC2 and open ports 22 and 5000.
2. Install Node.js and MongoDB or use MongoDB Atlas.
3. Clone/upload the project and install backend dependencies.
4. Configure `/backend/.env`.
5. Attach an IAM role with the S3 permissions above.
6. Start with `cd backend && npm start`, or use PM2:
   `npm install -g pm2`
   `pm2 start src/server.js --name winteraid-api`
   `pm2 save`
7. Configure a reverse proxy/security rule so the frontend uses an HTTPS or HTTP public API URL.

## API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST/GET /api/campaigns`
- `GET/PUT/DELETE /api/campaigns/:id`
- `POST /api/donations`
- `GET /api/donations/my`
- `GET /api/donations/campaign/:campaignId`
- `PATCH /api/donations/:id/status`
- `POST/GET /api/tasks`
- `POST /api/tasks/:id/claim`
- `PATCH /api/tasks/:id/status`
- `GET /api/dashboard/ngo|donor|volunteer`

`POST /api/donations` requires an `Idempotency-Key` header containing a UUID. Repeating the same key and pledge returns the original pledge instead of creating a duplicate; reusing the key with a different pledge returns `409 Conflict`.
