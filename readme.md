---
# rise-together-store

```
git clone https://github.com/RiseTogetherBD/rise-together-store/tree/marge
```

```
npm i
```

.env add

```
NODE_ENV=development
DATABASE_URL=""
PORT=5000
APP_URL=http://localhost:3000
JWT_SECRET=f2c7a4e6d8b1a3f5e0c9d7b6a4e8f2d1c0b9a8e7d6f5a4c3b2e1d0f9
JWT_REFRESH_SECRET=9b3f6d2c8a7e4b5c1d9f0a6e3c8b7d5f4a2e1c9d8b7f6e5a4d3c2b1a0f9e8

```

# {

# "title": "Yearly Plan",

# "duration": 12,

# "price": 4000,

# "originalPrice": 6000,

# "discountText": "SAVE 33%",

# "badge": "Maximum Savings",

# "currency": "BDT",

# "features": [

# "Unlimited product addition and orders",

# "Website link (<yourshop>.zatiqeasy.com)",

# "Add your custom domain",

# "Dashboard access",

# "Advanced reports export",

# "Customer loyalty tracking",

# "Priority support",

# "Dedicated account manager",

# "Email, SMS & WhatsApp notifications"

# ]

# }

=======

# After pulling

1.

```npx prisma db seed
npm i
```

2.

## prisma migrate and generate

3.  npx prisma db seed

```
npx prisma migrate dev --name init
```

```
npx prisma generate
```

for delete all migrations

```
rm -rf prisma/migrations
```

# API + JSON Data

## Sing up
ngrok http 3000

post `http://localhost:5000/api/v1/auth/signup`

Json

```
{
  "name": " Do",
  "email": "doV@est.com",
  "password": "123456",
  "roleName":"VENDOR"
}
```

## sing in

post `http://localhost:5000/api/v1/auth/signin`

json

```
{

  "email": "doV@est.com",
  "password": "123456"

}
```

## Log Out

post `http://localhost:5000/api/v1/auth/logout`

```
Bearer <access token>
```

## refresh token

post `http://localhost:5000/api/v1/auth/refresh-token`

## role get

get `http://localhost:5000/api/v1/roles`

//

> > > > > > > f813feeb60ed16a612166ebb3c0ce5ea67b2d6d0

## Tumpa

```
npm install -D ts-node
npx ts-node prisma/seedStoreAndCategory.ts
npx ts-node prisma/seedProducts.ts
npx ts-node prisma/analytics-seed.ts
npx tsx prisma/admin-seed.ts
npx tsx prisma/audit-seed.ts
npx tsx src/app/bootstrap/audit-seed.ts
npx tsx prisma/seeds/domains.seed.ts

x-forwarded-host
risetogetherbd.shop

Different data types need different cache durations:

30 seconds: Live prices, stock levels, trending items
5 minutes (300s): Product details, user profiles
1 hour: Categories, static content
1 day: Site settings, configurations


import { 
  rateLimiter, 
  authRateLimiter, 
  apiRateLimiter, 
  publicRateLimiter 
} from "../middleware/rateLimiter";

// ✅ Method 1: Use default with no options
router.get("/", rateLimiter(), homeController);

// ✅ Method 2: Use default with custom options
router.get("/products", rateLimiter({ maxRequests: 50 }), productController.getProducts);

// ✅ Method 3: Use pre-configured versions
router.post("/auth/login", authRateLimiter, authController.login);
router.get("/api/data", apiRateLimiter, dataController.getData);
router.get("/public/info", publicRateLimiter, infoController.getInfo);

// ✅ Method 4: Full custom configuration
router.put(
  "/products/:id",
  rateLimiter({
    maxRequests: 20,
    windowSeconds: 60,
    keyPrefix: "products:update",
    whitelist: ["192.168.1.100"],
  }),
  productController.updateProduct
);

```

```
# coupon
{
  "code": "WELCOME2026",
  "discountType": "PERCENTAGE",
  "discountValue": 10,
  "minOrderAmount": 500,
  "maxDiscount": 200,
  "startDate": "2026-02-10T00:00:00.000Z",
  "endDate": "2026-12-31T23:59:59.000Z",
  "usageLimit": 100,
  "isActive": true
}


{
  "code": "TECHDEAL",
  "discountType": "PERCENTAGE",
  "discountValue": 15,
  "categoryId": "your-category-uuid-here",
  "startDate": "2026-02-10T00:00:00.000Z",
  "endDate": "2026-02-28T23:59:59.000Z",
  "isActive": true
}

{
  "code": "VENDORSALE",
  "discountType": "FLAT",
  "discountValue": 50,
  "minOrderAmount": 200,
  "storeId": "your-store-uuid-here",
  "startDate": "2026-02-10T00:00:00.000Z",
  "endDate": "2026-03-10T23:59:59.000Z",
  "isActive": true
}

# update coupon json data
{
  "code": "WINTER2026",
  "discountType": "PERCENTAGE",
  "discountValue": 15,
  "minOrderAmount": 500,
  "startDate": "2026-02-10T00:00:00.000Z",
  "endDate": "2026-12-31T23:59:59.000Z",
  "usageLimit": 100,
  "isActive": true
}
```
end 
{
  "code": "WELCOME6",
  "discountType": "PERCENTAGE",
  "storeId": "f8d6505b-065a-49a9-b67e-0eab2138ca13",
  "discountValue": 20,
  "minOrderAmount": 200,
  "startDate": "2026-01-01T00:00:00.000Z",
  "endDate": "2026-02-15T23:59:59.999Z",
  "usageLimit": 100,
  "usedCount": 10,
  "maxDiscount": 700,
  "isActive": true
}


npx tsx src/app/bootstrap/audit-seed.ts

npx prisma db seed