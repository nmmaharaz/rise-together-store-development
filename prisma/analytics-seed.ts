import { PrismaClient, RolePermissionType, OrderStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const status = OrderStatus.PLACED;


// Utility function to generate random date within range
function randomDate(start: Date, end: Date): Date {
  return new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
}

// Utility function to get random item from array
function randomItem<T>(array: T[]): T {
  return array[Math.floor(Math.random() * array.length)];
}

// Utility function to get random number in range
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function main() {
  console.log('🌱 Starting seed...');

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log('🗑️  Clearing existing data...');
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.variantAttribute.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.attributeValue.deleteMany();
  await prisma.attribute.deleteMany();
  await prisma.productMedia.deleteMany();
  await prisma.product.deleteMany();
  await prisma.storeDomain.deleteMany();
  await prisma.store.deleteMany();
  await prisma.subscriptionFeature.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.rolePermission.deleteMany();
  await prisma.userPermission.deleteMany();
  await prisma.user.deleteMany();

  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.category.deleteMany();
  await prisma.webCategory.deleteMany();

  console.log('✅ Cleared existing data');

  // ===== ROLES =====
  // ===== ROLES =====
  const adminRole = await prisma.role.create({
    data: { name: 'ADMIN', type: RolePermissionType.ADMIN },
  });

  const ownerRole = await prisma.role.create({
    data: { name: 'FREE-VENDOR', type: RolePermissionType.VENDOR },
  });

  const customerRole = await prisma.role.create({
    data: { name: 'CUSTOMER', type: RolePermissionType.CUSTOMER },
  });

  console.log('✅ Created roles');

  // ===== PERMISSIONS =====
  const permissions = await Promise.all([
    prisma.permission.create({ data: { name: 'VIEW_ANALYTICS', type: RolePermissionType.VENDOR } }),
    prisma.permission.create({ data: { name: 'MANAGE_STORE', type: RolePermissionType.ADMIN } }),
    prisma.permission.create({ data: { name: 'MANAGE_PRODUCTS', type: RolePermissionType.VENDOR } }),
    prisma.permission.create({ data: { name: 'VIEW_ORDERS', type: RolePermissionType.VENDOR } }),
  ]);

  console.log('✅ Created permissions');

  // ===== USERS =====
  const hashedPassword = await bcrypt.hash('ChangeMe12345!', 10);

  // Admin User
  const adminUser = await prisma.user.create({
    data: {
      email: 'adminseed@example.com',
      name: 'Admin User',
      password: hashedPassword,
      roleId: adminRole.id,
      emailVerified: true,
      userPermissions: {
        create: permissions.map(p => ({
          permissionId: p.id,
          allowed: true,
        })),
      },
    },
  });

  // Store Owners
  const storeOwner1 = await prisma.user.create({
    data: {
      email: 'owner1@store.com',
      name: 'Fashion Store Owner',
      password: hashedPassword,
      roleId: ownerRole.id,
      emailVerified: true,
      userPermissions: {
        create: [
          { permissionId: permissions[0].id, allowed: true }, // VIEW_ANALYTICS
          { permissionId: permissions[1].id, allowed: true }, // MANAGE_STORE
          { permissionId: permissions[2].id, allowed: true }, // MANAGE_PRODUCTS
          { permissionId: permissions[3].id, allowed: true }, // VIEW_ORDERS
        ],
      },
    },
  });

  const storeOwner2 = await prisma.user.create({
    data: {
      email: 'owner2@store.com',
      name: 'Electronics Store Owner',
      password: hashedPassword,
      roleId: ownerRole.id,
      emailVerified: true,
    },
  });

  // Customer Users (20 customers for realistic order distribution)
  const customers = await Promise.all(
    Array.from({ length: 20 }, (_, i) => 
      prisma.user.create({
        data: {
          email: `customer${i + 1}@example.com`,
          name: `Customer ${i + 1}`,
          password: hashedPassword,
          roleId: customerRole.id,
          emailVerified: i % 3 === 0, // Some verified, some not
        },
      })
    )
  );

  console.log('✅ Created users (Admin, Owners, 20 Customers)');

  // ===== WEB CATEGORIES =====
  const webCategories = await Promise.all([
    prisma.webCategory.create({ data: { name: 'Fashion & Apparel', slug: 'web-fashion-apparel' } }),
    prisma.webCategory.create({ data: { name: 'Electronics', slug: 'web-electronics' } }),
  ]);

  console.log('✅ Created web categories');

  // ===== STORES =====
  const fashionStore = await prisma.store.create({
    data: {
      userId: storeOwner1.id,
      slug: 'trendy-fashion-hub',
      categoryId: webCategories[0].id,
      name: 'Trendy Fashion Hub',
      description: 'Your one-stop shop for the latest fashion trends',
      email: 'contact@trendyfashion.com',
      phone: '+8801712345678',
      address: 'Shop 12, Jamuna Future Park, Dhaka',
      acceptedPaymentMethods: ['BKASH', 'SSLCOMMERZ'],
      status: 'APPROVED',
      isActive: true,
      domains: {
        create: {
          type: 'SUBDOMAIN',
          subdomain: 'trendyfashion',
          isVerified: true,
          status: 'ACTIVE',
          verifiedAt: new Date(),
        },
      },
    },
  });

  const electronicsStore = await prisma.store.create({
    data: {
      userId: storeOwner2.id,
      slug: 'tech-galaxy',
      categoryId: webCategories[1].id,
      name: 'Tech Galaxy',
      description: 'Premium electronics and gadgets',
      email: 'support@techgalaxy.com',
      phone: '+8801887654321',
      address: 'Level 4, Bashundhara City, Dhaka',
      acceptedPaymentMethods: ['SSLCOMMERZ', 'BKASH'],
      status: 'APPROVED',
      isActive: true,
      domains: {
        create: {
          type: 'SUBDOMAIN',
          subdomain: 'techgalaxy',
          isVerified: true,
          status: 'ACTIVE',
          verifiedAt: new Date(),
        },
      },
    },
  });

  console.log('✅ Created stores');


  // ===== CATEGORIES =====
  const categories = await Promise.all([
    prisma.category.create({
      data: {
        name: 'Fashion & Apparel',
        slug: 'fashion-apparel',
        description: 'Clothing, shoes, and accessories',
        // storeType: 'FASHION',
        isActive: true,
      },
    }),
    prisma.category.create({
      data: {
        name: 'Electronics', slug: 'electronics',description: 'Gadgets, computers, and electronic devices',isActive: true,
      },
    }),
    prisma.category.create({
      data: {
        name: 'Home & Kitchen',slug: 'home-kitchen', description: 'Home decor and kitchen essentials',isActive: true,
      },
    }),
    prisma.category.create({
      data: {
        name: 'Sports & Outdoors', slug: 'sports-outdoors', description: 'Sports equipment and outdoor gear', isActive: true,
      },
    }),
  ]);

  console.log('✅ Created categories');

  // ===== ATTRIBUTES =====
  const sizeAttribute = await prisma.attribute.create({
    data: {
      name: 'Size',
      values: {
        create: [
          { value: 'S' },
          { value: 'M' },
          { value: 'L' },
          { value: 'XL' },
          { value: 'XXL' },
        ],
      },
    },
  });

  const colorAttribute = await prisma.attribute.create({
    data: {
      name: 'Color',
      values: {
        create: [
          { value: 'Black' },
          { value: 'White' },
          { value: 'Red' },
          { value: 'Blue' },
          { value: 'Green' },
        ],
      },
    },
  });

  const storageAttribute = await prisma.attribute.create({
    data: {
      name: 'Storage',
      values: {
        create: [
          { value: '64GB' },
          { value: '128GB' },
          { value: '256GB' },
          { value: '512GB' },
        ],
      },
    },
  });

  console.log('✅ Created attributes');

  // ===== PRODUCTS FOR FASHION STORE =====
  const fashionProducts = [
    {
      name: 'Classic Cotton T-Shirt',
      slug: 'classic-cotton-tshirt',
      description: 'Comfortable cotton t-shirt for everyday wear',
      brand: 'StyleCo',
      basePrice: 450,
      price: 399,
      stock: 150,
    },
    {
      name: 'Denim Jeans',
      slug: 'denim-jeans',
      description: 'Premium quality denim jeans',
      brand: 'DenimPro',
      basePrice: 1500,
      price: 1299,
      stock: 80,
    },
    {
      name: 'Formal Shirt',
      slug: 'formal-shirt',
      description: 'Elegant formal shirt for office wear',
      brand: 'FormalWear',
      basePrice: 1200,
      price: 999,
      stock: 60,
    },
    {
      name: 'Summer Dress',
      slug: 'summer-dress',
      description: 'Light and breezy summer dress',
      brand: 'SummerStyle',
      basePrice: 1800,
      price: 1599,
      stock: 45,
    },
    {
      name: 'Leather Jacket',
      slug: 'leather-jacket',
      description: 'Premium leather jacket',
      brand: 'LeatherLux',
      basePrice: 5500,
      price: 4999,
      stock: 25,
    },
    {
      name: 'Running Shoes',
      slug: 'running-shoes',
      description: 'Comfortable running shoes',
      brand: 'SportFit',
      basePrice: 2500,
      price: 2199,
      stock: 100,
    },
  ];

  const createdFashionProducts = [];
  for (const productData of fashionProducts) {
    const product = await prisma.product.create({
      data: {
        name: productData.name,
        slug: productData.slug,
        description: productData.description,
        brand: productData.brand,
        storeId: fashionStore.id,
        categoryId: categories[0].id,
        tags: ['new', 'trending', 'popular'],
        productMedia: {
          create: [
            {
              url: `https://picsum.photos/seed/${productData.slug}-1/800/800`,
              isMain: true,
              type: 'image',
            },
            {
              url: `https://picsum.photos/seed/${productData.slug}-2/800/800`,
              isMain: false,
              type: 'image',
            },
          ],
        },
        variants: {
          create: {
            sku: `${productData.slug.toUpperCase()}-DEFAULT`,
            price: productData.price,
            basePrice: productData.basePrice,
            stock: productData.stock,
            isDefault: true,
          },
        },
      },
    });
    createdFashionProducts.push(product);
  }

  // ===== PRODUCTS FOR ELECTRONICS STORE =====
  const electronicsProducts = [
    {
      name: 'Smartphone Pro Max',
      slug: 'smartphone-pro-max',
      description: 'Latest flagship smartphone with advanced features',
      brand: 'TechBrand',
      basePrice: 55000,
      price: 49999,
      stock: 50,
    },
    {
      name: 'Wireless Earbuds',
      slug: 'wireless-earbuds',
      description: 'Premium wireless earbuds with noise cancellation',
      brand: 'AudioTech',
      basePrice: 3500,
      price: 2999,
      stock: 120,
    },
    {
      name: 'Laptop Pro 15',
      slug: 'laptop-pro-15',
      description: 'High-performance laptop for professionals',
      brand: 'CompuPro',
      basePrice: 85000,
      price: 79999,
      stock: 30,
    },
    {
      name: 'Smart Watch',
      slug: 'smart-watch',
      description: 'Feature-rich smartwatch with fitness tracking',
      brand: 'WearTech',
      basePrice: 12000,
      price: 9999,
      stock: 70,
    },
    {
      name: 'Tablet 10 inch',
      slug: 'tablet-10-inch',
      description: 'Versatile tablet for work and entertainment',
      brand: 'TabCo',
      basePrice: 25000,
      price: 22999,
      stock: 40,
    },
    {
      name: 'Bluetooth Speaker',
      slug: 'bluetooth-speaker',
      description: 'Portable Bluetooth speaker with excellent sound',
      brand: 'SoundWave',
      basePrice: 4500,
      price: 3999,
      stock: 90,
    },
  ];

  const createdElectronicsProducts = [];
  for (const productData of electronicsProducts) {
    const product = await prisma.product.create({
      data: {
        name: productData.name,
        slug: productData.slug,
        description: productData.description,
        brand: productData.brand,
        storeId: electronicsStore.id,
        categoryId: categories[1].id,
        tags: ['electronics', 'gadgets', 'tech'],
        productMedia: {
          create: [
            {
              url: `https://picsum.photos/seed/${productData.slug}-1/800/800`,
              isMain: true,
              type: 'image',
            },
          ],
        },
        variants: {
          create: {
            sku: `${productData.slug.toUpperCase()}-DEFAULT`,
            price: productData.price,
            basePrice: productData.basePrice,
            stock: productData.stock,
            isDefault: true,
          },
        },
      },
    });
    createdElectronicsProducts.push(product);
  }

  console.log('✅ Created products');

  // ===== GENERATE ORDERS (Last 6 months) =====
  const today = new Date();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(today.getMonth() - 6);

  const orderStatuses: Array<'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'> = [
    'DELIVERED', 'DELIVERED', 'DELIVERED', 'DELIVERED', 'DELIVERED', 'DELIVERED', 'DELIVERED', 'DELIVERED', // 80%
    'SHIPPED', 'CONFIRMED', // 10%
    'PENDING', 'CANCELLED', // 10%
  ];

  const paymentMethods: Array<'COD' | 'SSLCOMMERZ' | 'BKASH'> = ['BKASH', 'BKASH', 'SSLCOMMERZ', 'SSLCOMMERZ', 'COD'];
  const paymentStatuses: Array<'PAID' | 'UNPAID' | 'FAILED'> = ['PAID', 'PAID', 'PAID', 'PAID', 'UNPAID', 'FAILED'];

  
  
  console.log('👤 Creating extra customers...');

const extraCustomers = [];

for (let i = 0; i < 10; i++) {
  const user = await prisma.user.create({
    data: {
      name: `Test Customer ${i + 1}`,
      email: `customer${i + 1}@test.com`,
      password: await bcrypt.hash('Password@123', 10),
      roleId: customerRole.id,
      createdAt: new Date(),
      // updatedAt: new Date(),
    },
  });

  extraCustomers.push(user);
}
  
console.log('🧪 Creating controlled test orders...');

for (let i = 0; i < 5; i++) {
  const customer = extraCustomers[i]; // now valid
  const product = randomItem(createdFashionProducts);

  const variant = await prisma.productVariant.findFirst({
    where: { productId: product.id, isDefault: true },
  });

  if (!variant) throw new Error(`Variant not found`);

  await prisma.order.create({
    data: {
      userId: customer.id,
      storeId: fashionStore.id,
      totalAmount: variant.price * 2,
      status: OrderStatus.PLACED,
      paymentMethod: 'BKASH',
      paymentStatus: 'PAID',
      createdAt: randomDate(new Date(2025, 0, 1), new Date()),
      updatedAt: new Date(),
      items: {
        create: {
          productId: product.id,
          productVariantId: variant.id,
          quantity: 2,
          price: variant.price,
        },
      },
    },
  });
}

  console.log('📦 Creating random orders for Fashion Store...');

for (let i = 0; i < 150; i++) {
  const customer = randomItem(customers);
  const orderDate = randomDate(sixMonthsAgo, today);
  const status = randomItem(orderStatuses);
  const paymentMethod = randomItem(paymentMethods);
  const paymentStatus =
    status === 'DELIVERED' || status === 'SHIPPED'
      ? 'PAID'
      : randomItem(paymentStatuses);

  const numItems = randomInt(1, 3);

  const orderProducts = [];
  const uniqueProducts = new Set<string>();

  while (orderProducts.length < numItems) {
    const product = randomItem(createdFashionProducts);
    if (!uniqueProducts.has(product.id)) {
      uniqueProducts.add(product.id);
      orderProducts.push(product);
    }
  }

  const orderItems = await Promise.all(
    orderProducts.map(async (product) => {
      const variant = await prisma.productVariant.findFirst({
        where: { productId: product.id, isDefault: true },
      });

      if (!variant) throw new Error(`Variant not found`);

      const quantity = randomInt(1, 3);

      return {
        productId: product.id,
        productVariantId: variant.id,
        quantity,
        price: variant.price,
      };
    })
  );

  const totalAmount = orderItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );


  const order = await prisma.order.create({
    data: {
      userId: customer.id,
      storeId: fashionStore.id,
      totalAmount,
      status: OrderStatus.PLACED,
      paymentMethod,
      paymentStatus,
      createdAt: orderDate,
      updatedAt: orderDate,
      items: {
        create: orderItems,
      },
    },
  });

  if (paymentStatus === 'PAID') {
    await prisma.payment.create({
      data: {
        userId: customer.id,
        orderId: order.id,
        amount: totalAmount,
        paymentMethod: paymentMethod === 'COD' ? 'CASH' : paymentMethod,
        paymentStatus: 'PAID',
        transactionId: `TXN-${Date.now()}-${i}`,
        paidAt: orderDate,
        createdAt: orderDate,
      },
    });
  }

  if ((i + 1) % 30 === 0) {
    console.log(`  Created ${i + 1}/150 orders`);
  }
}

  console.log('📦 Creating orders for Electronics Store...');

  // Electronics Store Orders (100 orders over 6 months)
  for (let i = 0; i < 100; i++) {
    const customer = randomItem(customers);
    const orderDate = randomDate(sixMonthsAgo, today);
    const status = randomItem(orderStatuses);
    const paymentMethod = randomItem(paymentMethods);
    const paymentStatus = status === 'DELIVERED' || status === 'SHIPPED' ? 'PAID' : randomItem(paymentStatuses);

    // Random 1-2 products per order (electronics usually fewer items)
    const numItems = randomInt(1, 2);
    const orderProducts = [];
    const uniqueProducts = new Set<string>();

    while (orderProducts.length < numItems) {
      const product = randomItem(createdElectronicsProducts);
      if (!uniqueProducts.has(product.id)) {
        uniqueProducts.add(product.id);
        orderProducts.push(product);
      }
    }

    const orderItems = await Promise.all(
      orderProducts.map(async (product) => {
        const variant = await prisma.productVariant.findFirst({
          where: { productId: product.id, isDefault: true },
        });
        const quantity = randomInt(1, 2); // Usually 1 electronics item
        return {
          productId: product.id,
          productVariantId: variant?.id,
          quantity,
          price: variant?.price || 0,
        };
      })
    );

    const totalAmount = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const order = await prisma.order.create({
      data: {
        userId: customer.id,
        storeId: electronicsStore.id,
        totalAmount,
        status: OrderStatus.PLACED,
        paymentMethod,
        paymentStatus,
        createdAt: orderDate,
        updatedAt: orderDate,
        items: {
          create: orderItems,
        },
      },
    });

    // Create payment record if paid
    if (paymentStatus === 'PAID') {
      await prisma.payment.create({
        data: {
          userId: customer.id,
          orderId: order.id,
          amount: totalAmount,
          paymentMethod: paymentMethod === 'COD' ? 'CASH' : paymentMethod,
          paymentStatus: 'PAID',
          transactionId: `TXN-ELEC-${Date.now()}-${i}`,
          paidAt: orderDate,
          createdAt: orderDate,
        },
      });
    }

    if ((i + 1) % 25 === 0) {
      console.log(`  Created ${i + 1}/100 orders for Electronics Store`);
    }
  }

  console.log('✅ Created 250 orders across both stores');



  // ===== SUMMARY =====
  const totalOrders = await prisma.order.count();
  const totalProducts = await prisma.product.count();
  const totalUsers = await prisma.user.count();
  const totalRevenue = await prisma.order.aggregate({
    where: { paymentStatus: 'PAID' },
    _sum: { totalAmount: true },
  });

  console.log('\n🎉 Seed completed successfully!\n');
  console.log('📊 Summary:');
  console.log(`   - Users: ${totalUsers} (1 Admin, 2 Owners, ${customers.length} Customers)`);
  console.log(`   - Stores: 2`);
  console.log(`   - Categories: ${categories.length}`);
  console.log(`   - Products: ${totalProducts}`);
  console.log(`   - Orders: ${totalOrders}`);
  console.log(`   - Total Revenue (Paid): ৳${totalRevenue._sum.totalAmount?.toLocaleString() || 0}`);
  console.log('\n🔐 Login Credentials:');
  console.log('   Admin: admin@example.com / ChangeMe12345!');
  console.log('   Owner 1: owner1@store.com / ChangeMe12345!');
  console.log('   Owner 2: owner2@store.com / ChangeMe12345!');
  console.log('   Customers: customer1@example.com to customer20@example.com / password123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });