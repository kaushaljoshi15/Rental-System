# RentKart review

The application uses Next.js App Router and React with Auth.js sessions, Prisma and PostgreSQL. Customer tabs share the home route. Admin, seller and driver portals rely on server actions. Razorpay, Redis, email, and tracking are optional external dependencies.

The initial review found incomplete action authorization, excess user fields crossing client boundaries, inconsistent pricing, simulated payments and reviews, missing migrations and weak mobile layouts. Initial no-emit typecheck passed. ESLint reported 134 errors and 278 warnings across source, tests, scripts, Prisma and scratch. Live services were excluded.
