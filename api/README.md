# Nimantran API

Takes orders, payments and wedding details, keeps them safe, and tells the team. Java 25, Spring Boot 4.2, PostgreSQL 18. Each folder under `src/main/java/in/nimantran` is one module; a test keeps their borders.

## Run it

You need Docker and a JDK (17 or later runs Gradle, which downloads Java 25 for the program).

```bash
docker compose up -d                                             # in the folder above: database and mailbox
cd api
./gradlew bootRun --args='--spring.profiles.active=dev'          # http://localhost:8080
```

Emails arrive at http://localhost:8025. Without Razorpay keys, payments are simulated: `POST /api/dev/payment` does what a customer does in Razorpay's window. To use Razorpay's test mode, set the three `RAZORPAY_` values from `.env.example`. Live keys are refused in the `dev` profile.

## Staff accounts

There is no default password. The command prints a password and an authenticator key once, then stops.

```bash
./gradlew bootRun --args='--spring.profiles.active=dev --create-owner=you@example.com'
```

`--create-designer=EMAIL` adds a designer. `--reset-staff=EMAIL` gives an account new secrets.

## Test it

```bash
./gradlew test                   # needs Docker, for a real PostgreSQL
./gradlew test -PwriteOpenApi    # also refreshes openapi.json after a change to the API
```

## Talking to it

- Call `GET /api/session` first. It brings the `__Host-csrf` cookie. Send its value back as `X-CSRF-Token` with every write.
- `POST /api/orders` and refunds need an `Idempotency-Key`: a new random UUID for each attempt a person makes, the same one when the request is repeated.
- Errors are Problem Details with a stable `code`. `INVALID_FIELDS` also has `fields`.
- The link in an email looks like `/order/open#TOKEN`. The page shows a button, and the button sends the token to `POST /api/access/sessions`.

## Razorpay

In the dashboard, add a webhook to `/api/payments/webhook` with its own secret, for `payment.captured`, `order.paid`, `refund.processed` and `refund.failed`.
