# AgriTech

AgriTech lets farmers rent machinery and small tools, hire farm workers and track bookings. The React website and the Android-first React Native app share one Express API, one MongoDB database and the same user accounts. Providers manage listings and incoming requests. Labourers set their daily wage, type of work and availability.

| Directory | Responsibility |
| --- | --- |
| [Frontend](Frontend/) | React 19, Vite, React Router and Sass website |
| [App/agritech](App/agritech/) | React Native 0.89 client written in TypeScript |
| [Backend](Backend/) | Express 5 routes, Mongoose models, JWT authentication and Razorpay integration |
| [Dockerfile](Dockerfile) | Builds the website and serves it from Express |

## How the mobile app connects

The app calls Express directly. It does not connect to MongoDB or require a second API. Set the server origin in [src/config.ts](App/agritech/src/config.ts). The configured deployment is [http://13.201.19.147:8080/](http://13.201.19.147:8080). This endpoint uses unencrypted HTTP. Use HTTPS before sending real credentials or payment information.

| Feature | API |
| --- | --- |
| Sign up, sign in and edit a profile | `/api/auth/register`, `/api/auth/login`, `/api/auth/profile` |
| Browse, publish and manage machinery and tools | `/api/equipment`, `/api/equipment/my`, `/api/equipment/:id/status` |
| Find labourers and update work details | `/api/labor`, `/api/auth/profile` |
| Book a service and manage requests | `/api/bookings`, `/api/bookings/mybookings`, `/api/bookings/myrequests`, `/api/bookings/:id/status` |
| Create an order and verify a payment | `/api/payment/order`, `/api/payment/verify` |

The mobile client stores its JWT using the device keychain. A guest can browse services and choose a date, time and duration before signing in. The booking sheet retains those selections during sign-in. Farmers can pay after work or choose Razorpay. Booking updates come from the latest booking and request records.

The village belongs to the user profile. The current booking API has no separate work-site field. Equipment photos come from the image URLs saved with each listing.

## Run locally

Use Node.js 22.12 or newer and npm. Each project has its own package manifest and lockfile. Run the following commands from the repository root in separate terminals.

### 1. API

Create `Backend/.env` with values for your development database and Razorpay test account. Keep secrets out of both clients and version control.

```dotenv
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/agritech
JWT_SECRET=<random-secret>
RAZORPAY_KEY_ID=<test-key-id>
RAZORPAY_KEY_SECRET=<test-key-secret>
```

```sh
cd Backend
npm ci
npm run dev
```

Use a running local MongoDB instance or replace `MONGODB_URI` with your Atlas connection string. Check the catalogue at [localhost:5000/api/equipment](http://localhost:5000/api/equipment).

### 2. Website

```sh
cd Frontend
npm ci
npm run dev
```

Open the URL printed by Vite. The development proxy forwards `/api` and `/uploads` to the port in `Backend/.env`, defaulting to 5000.

### 3. Android app

Install JDK 17 and Android Studio with SDK Platform 37, Build Tools 37.0.0 and NDK 28.2.13676358. Set `ANDROID_HOME` and start an emulator or connect an Android device with USB debugging enabled.

To use the local API, change `serverOrigin` in [src/config.ts](App/agritech/src/config.ts) to `http://10.0.2.2:5000` on the Android emulator. On a phone, use your development machine’s LAN address or USB port forwarding. Leave the configured origin unchanged to connect to the deployed API.

```sh
cd App/agritech
npm ci
npm run android
```

See the [mobile development guide](App/agritech/README.md) for Metro ports, device networking, tests and APK builds.

## Checks

Run `npm run lint` and `npm run build` in `Frontend`. Run the following in `App/agritech` for the mobile client.

```sh
npm run typecheck
npm run lint
npm test -- --runInBand
```

## Docker

The container packages the website and Express server. Build the Android app separately. Run these commands from a clean checkout with no `Backend/.env` in the Docker build context. The Dockerfile copies the backend directory into the image. Keep deployment secrets in a separate file outside the repository, for example `../agritech.env`, with `PORT=5000`.

```sh
docker build -t agritech .
docker run --rm --env-file ../agritech.env -p 8080:5000 agritech
```

Use a MongoDB address reachable from the container. The container’s loopback address points to the container itself. Open [localhost:8080](http://localhost:8080) to check the deployment.
