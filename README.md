# Manufac Products API

A REST API to manage Products built with Node.js, Express, Prisma, PostgreSQL, Zod, and p-retry.

## Tech Stack
- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL (via Docker)
- **ORM**: Prisma
- **Validation**: Zod
- **Resilience**: p-retry (exponential backoff + jitter)
- **Containerization**: Docker Compose

## How to Run

### Prerequisites
- Docker Desktop installed and running

### Single command to start everything:
```bash
docker compose up --build
```

This will:
1. Pull and start PostgreSQL
2. Build the Express API
3. Run Prisma migrations automatically
4. Start the API on port 3000

## API Endpoints

### Create a Product
```bash
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{
    "sku": "PROD-001",
    "name": "Test Product",
    "baseCost": 100.00,
    "currency": "USD",
    "tags": ["electronics", "gadget"]
  }'
```

### Get One Product
```bash
curl http://localhost:3000/products/<id>
```

### List Products
```bash
curl "http://localhost:3000/products?limit=10&offset=0&q=test"
```

### Update a Product
```bash
curl -X PATCH http://localhost:3000/products/<id> \
  -H "Content-Type: application/json" \
  -d '{"name": "Updated Product"}'
```

### Delete a Product
```bash
curl -X DELETE http://localhost:3000/products/<id>
```

## HTTP Status Codes
| Code | Meaning |
|------|---------|
| 201 | Product created |
| 200 | Success |
| 204 | Deleted successfully |
| 400 | Validation error |
| 404 | Product not found |
| 409 | Duplicate SKU |
| 502 | Pricing service unavailable |

## Pricing Logic (Flaky Service)

### How random number maps to failure/success:
- A random number between 1-100 is fetched from `randomnumberapi.com`
- If number **< 40** → treated as failure (simulates 429 or 503 error) — ~40% failure rate
- If number **>= 40** → success
- A delay of `randomNumber * 10ms` is added to simulate latency

### Formula on success: final_price = baseCost × 1.1 (markup) × 1.2 (1 + taxRate)

### Retry Behaviour (p-retry):
- Maximum **5 attempts** (1 initial + 4 retries)
- Exponential backoff: `200ms → 400ms → 800ms → 1600ms` (capped at 2000ms)
- Random jitter added to each delay
- Only retries on 429 or 5xx errors
- Returns **502** with `pricing_unavailable` if all attempts fail

## Trade-offs & Notes
- `final_price` is computed on every single product request (not cached). 
  In production this could be cached with Redis to reduce latency.
- The flaky pricing service uses an external API (randomnumberapi.com). 
  If this API is down, pricing will always fail. In production a local 
  random number generator would be more reliable.
- No authentication/authorization implemented as it was not in scope.
- The GET /products list endpoint does not return final_price by design 
  to avoid N pricing calls for large lists.