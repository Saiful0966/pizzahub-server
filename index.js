
// import express from 'express';
// import cors from 'cors';
// import 'dotenv/config';
// import { MongoClient, ObjectId } from 'mongodb';
// // import Stripe from 'stripe';

// const app = express();
// const port = process.env.PORT || 5000;
// const stripe = process.env.STRIPE_SECRET_KEY
//   ? new Stripe(process.env.STRIPE_SECRET_KEY)
//   : null;

// // Middleware
// app.use(express.json());
// app.use(cors());

// const client = new MongoClient(process.env.BETTER_AUTH_DB_URI);

// export async function connectToMongoDB() {
//   try {
//     await client.connect();
//     console.log('You successfully connected to MongoDB!');
//     return client;
//   } catch (err) {
//     console.dir(err);
//     throw err;
//   }
// }

// const connectedClient = await connectToMongoDB();
// const db = connectedClient.db('pizzahub');

// // Database collections
// const usersCollection = db.collection('user');
// const menuCollection = db.collection('menuitems');
// const ordersCollection = db.collection('orders');
// const favoritesCollection = db.collection('favorites');
// const transactionsCollection = db.collection('transactions');

// // Health check route
// app.get('/', (req, res) => {
//   res.send('PizzaHub Server is running!');
// });

// // ================= USERS API =================

// // GET all users
// app.get('/users', async (req, res) => {
//   try {
//     const cursor = usersCollection.find({});
//     const result = await cursor.toArray();
//     res.send(result);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({ message: 'Failed to fetch users' });
//   }
// });

// // PATCH user profile by email (upsert)
// app.patch('/users', async (req, res) => {
//   try {
//     const { email, name, phone, address, image } = req.body || {};
//     const normalizedEmail = email ? String(email).trim().toLowerCase() : '';

//     if (!normalizedEmail) {
//       return res.status(400).send({
//         success: false,
//         message: 'Email is required to update profile',
//       });
//     }

//     const updateFields = {
//       updatedAt: new Date(),
//     };

//     if (typeof name === 'string') updateFields.name = name.trim();
//     if (typeof phone === 'string') updateFields.phone = phone.trim();
//     if (typeof address === 'string') updateFields.address = address.trim();
//     if (typeof image === 'string') updateFields.image = image;

//     const result = await usersCollection.updateOne(
//       { email: normalizedEmail },
//       { $set: updateFields },
//       { upsert: true }
//     );

//     res.send({
//       success: true,
//       message: 'Profile updated in database',
//       matchedCount: result.matchedCount,
//       modifiedCount: result.modifiedCount,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       success: false,
//       message: 'Failed to update user profile',
//     });
//   }
// });

// // PATCH user role or profile fields by user ID
// app.patch('/users/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: 'Invalid user ID' });
//     }

//     const { role, name, phone, address, image } = req.body || {};
//     const updateFields = {
//       updatedAt: new Date(),
//     };

//     if (typeof role === 'string' && role.trim()) {
//       const normalizedRole = role.trim().toLowerCase();
//       if (!['customer', 'vendor', 'admin'].includes(normalizedRole)) {
//         return res.status(400).send({ message: 'Invalid role' });
//       }
//       updateFields.role = normalizedRole;
//     }

//     if (typeof name === 'string') updateFields.name = name.trim();
//     if (typeof phone === 'string') updateFields.phone = phone.trim();
//     if (typeof address === 'string') updateFields.address = address.trim();
//     if (typeof image === 'string') updateFields.image = image;

//     const result = await usersCollection.updateOne(
//       { _id: new ObjectId(id) },
//       { $set: updateFields }
//     );

//     if (result.matchedCount === 0) {
//       return res.status(404).send({ message: 'User not found' });
//     }

//     res.send({
//       success: true,
//       message: 'User updated successfully',
//       role: updateFields.role,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({ message: 'Failed to update user' });
//   }
// });

// // DELETE user by ID
// app.delete('/users/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: 'Invalid user ID' });
//     }

//     const result = await usersCollection.deleteOne({
//       _id: new ObjectId(id),
//     });

//     if (result.deletedCount === 0) {
//       return res.status(404).send({ message: 'User not found' });
//     }

//     res.send({
//       success: true,
//       message: 'User deleted successfully',
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({ message: 'Failed to delete user' });
//   }
// });

// // ================= MENU ITEMS API =================

// // GET all menu items
// app.get('/menuitems', async (req, res) => {
//   try {
//     const cursor = menuCollection.find({});
//     const result = await cursor.toArray();
//     res.send(result);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to fetch menu items',
//     });
//   }
// });

// // POST a new menu item (max 5 free items unless subscription is active/approved)
// app.post('/menuitems', async (req, res) => {
//   try {
//     const menuItem = req.body || {};
//     const vendorEmail = String(menuItem.vendorEmail || '')
//       .trim()
//       .toLowerCase();

//     const vendorUser = vendorEmail
//       ? await usersCollection.findOne({ email: vendorEmail })
//       : await usersCollection.findOne({
//           $or: [
//             { isPremiumVendor: true },
//             { subscriptionStatus: { $regex: /^active$/i } },
//           ],
//         });

//     const approvedTx = vendorEmail
//       ? await transactionsCollection.findOne({
//           vendorEmail,
//           status: { $regex: /^approved$/i },
//         })
//       : await transactionsCollection.findOne({
//           status: { $regex: /^approved$/i },
//         });

//     const hasPaidPlan =
//       Boolean(vendorUser?.isPremiumVendor) ||
//       String(vendorUser?.subscriptionStatus || '').toLowerCase() === 'active' ||
//       Boolean(approvedTx);

//     const plan = String(
//       vendorUser?.subscriptionPlan || approvedTx?.planId || ''
//     )
//       .trim()
//       .toLowerCase();

//     const maxAllowed = !hasPaidPlan
//       ? 5
//       : plan === 'business'
//       ? Infinity
//       : 15;

//     const menuQuery = vendorEmail ? { vendorEmail } : {};
//     const existingMenuCount = await menuCollection.countDocuments(menuQuery);

//     if (existingMenuCount >= maxAllowed) {
//       return res.status(403).send({
//         success: false,
//         code: 'MENU_LIMIT_REACHED',
//         message: !hasPaidPlan
//           ? 'Free limit of 5 menu items reached. Please upgrade your subscription to add more.'
//           : `Your ${plan || 'current'} plan limit (${maxAllowed} items) has been reached. Please upgrade to add more.`,
//       });
//     }

//     const result = await menuCollection.insertOne({
//       ...menuItem,
//       ...(vendorEmail ? { vendorEmail } : {}),
//       price: Number(menuItem.price),
//       createdAt: new Date(),
//     });

//     res.status(201).send({
//       success: true,
//       message: 'Menu item added successfully',
//       insertedId: result.insertedId,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to add menu item',
//     });
//   }
// });

// // GET a single menu item by ID
// app.get('/menuitems/:id', async (req, res) => {
//   try {
//     if (!ObjectId.isValid(req.params.id)) {
//       return res.status(400).send({ message: 'Invalid menu item ID' });
//     }

//     const query = { _id: new ObjectId(req.params.id) };
//     const result = await menuCollection.findOne(query);
//     res.send(result);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to fetch menu item',
//     });
//   }
// });

// // PATCH menu item (edit fields or update approval status) by ID
// app.patch('/menuitems/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: 'Invalid menu item ID' });
//     }

//     const body = req.body || {};
//     const updateFields = {
//       updatedAt: new Date(),
//     };

//     if (body.status !== undefined) {
//       const allowedStatuses = ['Pending', 'Approved', 'Rejected'];
//       const matchedStatus = allowedStatuses.find(
//         (s) => s.toLowerCase() === String(body.status || '').trim().toLowerCase()
//       );

//       if (!matchedStatus) {
//         return res.status(400).send({
//           message: 'Status must be Pending, Approved, or Rejected',
//         });
//       }
//       updateFields.status = matchedStatus;
//     }

//     if (typeof body.name === 'string') {
//       const cleanName = body.name.trim();
//       updateFields.name = cleanName;
//       updateFields.title = cleanName;
//     } else if (typeof body.title === 'string') {
//       const cleanTitle = body.title.trim();
//       updateFields.title = cleanTitle;
//       updateFields.name = cleanTitle;
//     }

//     if (body.price !== undefined) {
//       const numericPrice = Number(body.price);
//       if (Number.isNaN(numericPrice)) {
//         return res.status(400).send({ message: 'Invalid price' });
//       }
//       updateFields.price = numericPrice;
//     }

//     if (typeof body.category === 'string') {
//       updateFields.category = body.category.trim();
//     }

//     if (typeof body.description === 'string') {
//       updateFields.description = body.description.trim();
//     }

//     if (typeof body.image === 'string') {
//       updateFields.image = body.image.trim();
//     }

//     const result = await menuCollection.updateOne(
//       { _id: new ObjectId(id) },
//       { $set: updateFields }
//     );

//     if (result.matchedCount === 0) {
//       return res.status(404).send({ message: 'Menu item not found' });
//     }

//     res.send({
//       success: true,
//       message: 'Menu item updated successfully',
//       status: updateFields.status,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({ message: 'Failed to update menu item' });
//   }
// });

// // DELETE menu item by ID
// app.delete('/menuitems/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: 'Invalid menu item ID' });
//     }

//     const result = await menuCollection.deleteOne({
//       _id: new ObjectId(id),
//     });

//     if (result.deletedCount === 0) {
//       return res.status(404).send({ message: 'Menu item not found' });
//     }

//     res.send({
//       success: true,
//       message: 'Menu item deleted successfully',
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({ message: 'Failed to delete menu item' });
//   }
// });

// // GET upcoming/latest approved menu items top 6 items
// app.get('/upcoming-menuitems', async (req, res) => {
//   try {
//     const limitParam = Number(req.query.limit);
//     const limit =
//       Number.isFinite(limitParam) && limitParam > 0
//         ? Math.min(limitParam, 20)
//         : 6;

//     const cursor = menuCollection
//       .find({ status: { $regex: /^approved$/i } })
//       .sort({ createdAt: -1, _id: -1 })
//       .limit(limit);

//     const result = await cursor.toArray();
//     res.send(result);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to fetch upcoming menu items',
//     });
//   }
// });

// // ================= ORDERS API =================

// // GET orders (filtered by customer email if role is customer)
// app.get('/orders', async (req, res) => {
//   try {
//     const { role, email } = req.query;
//     const query = {};

//     const normalizedRole = role ? String(role).trim().toLowerCase() : '';
//     const normalizedEmail = email ? String(email).trim().toLowerCase() : '';

//     if (normalizedRole === 'customer' && normalizedEmail) {
//       query.customerEmail = normalizedEmail;
//     }

//     const cursor = ordersCollection.find(query).sort({ createdAt: -1 });
//     const result = await cursor.toArray();
//     res.send(result);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to fetch orders',
//     });
//   }
// });

// // POST a new customer order
// app.post('/orders', async (req, res) => {
//   try {
//     const order = req.body;
//     const role = String(order.customerRole || order.role || 'customer')
//       .trim()
//       .toLowerCase();

//     if (role === 'admin' || role === 'vendor') {
//       return res.status(403).send({
//         success: false,
//         message: 'Admins and vendors are not allowed to place orders',
//       });
//     }

//     const result = await ordersCollection.insertOne({
//       ...order,
//       customerRole: role,
//       customerEmail: order.customerEmail
//         ? String(order.customerEmail).trim().toLowerCase()
//         : null,
//       totalAmount: Number(order.totalAmount || 0),
//       status: order.status || 'pending',
//       createdAt: new Date(),
//     });

//     res.status(201).send({
//       success: true,
//       message: 'Order placed successfully',
//       insertedId: result.insertedId,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to place order',
//     });
//   }
// });

// // PATCH order status by ID
// app.patch('/orders/:id/status', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { status } = req.body;

//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: 'Invalid order ID' });
//     }

//     const allowedStatuses = ['Pending', 'Accepted', 'Delivered'];
//     const matchedStatus = allowedStatuses.find(
//       (s) => s.toLowerCase() === String(status || '').trim().toLowerCase()
//     );

//     if (!matchedStatus) {
//       return res.status(400).send({
//         message: 'Status must be Pending, Accepted, or Delivered',
//       });
//     }

//     const result = await ordersCollection.updateOne(
//       { _id: new ObjectId(id) },
//       { $set: { status: matchedStatus, updatedAt: new Date() } }
//     );

//     if (result.matchedCount === 0) {
//       return res.status(404).send({ message: 'Order not found' });
//     }

//     res.send({
//       success: true,
//       message: 'Order status updated',
//       status: matchedStatus,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({ message: 'Failed to update order status' });
//   }
// });

// // ================= FAVORITES API =================

// // GET favorites by user email (or all if no email provided)
// app.get('/favorites', async (req, res) => {
//   try {
//     const email = req.query.email
//       ? String(req.query.email).trim().toLowerCase()
//       : '';

//     const query = email ? { userEmail: email } : {};
//     const result = await favoritesCollection
//       .find(query)
//       .sort({ createdAt: -1 })
//       .toArray();

//     res.send(result);
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to fetch favorites',
//     });
//   }
// });

// // POST item to favorites
// app.post('/favorites', async (req, res) => {
//   try {
//     const body = req.body || {};
//     const userEmail =
//       body.userEmail || body.email
//         ? String(body.userEmail || body.email).trim().toLowerCase()
//         : '';

//     const itemId = String(
//       body.itemId || body.menuItemId || body._id || body.id || ''
//     ).trim();

//     if (!itemId) {
//       return res.status(400).send({
//         success: false,
//         message: 'itemId is required',
//       });
//     }

//     const duplicateQuery = userEmail ? { userEmail, itemId } : { itemId };
//     const existing = await favoritesCollection.findOne(duplicateQuery);

//     if (existing) {
//       return res.status(200).send({
//         success: true,
//         alreadyExists: true,
//         message: 'Already in favorites',
//         favorite: existing,
//       });
//     }

//     const newFavorite = {
//       userEmail: userEmail || null,
//       itemId,
//       name: body.name || body.title || 'Pizza',
//       title: body.title || body.name || 'Pizza',
//       category: body.category || 'Pizza',
//       price: Number(body.price || 0),
//       oldPrice:
//         typeof body.oldPrice === 'number' ? Number(body.oldPrice) : undefined,
//       rating: typeof body.rating === 'number' ? Number(body.rating) : 4.6,
//       reviewsCount:
//         typeof body.reviewsCount === 'number' ? Number(body.reviewsCount) : 95,
//       deliveryTime: body.deliveryTime || '30-40 min',
//       deliveryText: body.deliveryText || 'Free Delivery',
//       image: body.image || '',
//       createdAt: new Date(),
//     };

//     const result = await favoritesCollection.insertOne(newFavorite);

//     res.status(201).send({
//       success: true,
//       message: 'Added to favorites',
//       insertedId: result.insertedId,
//       favorite: { ...newFavorite, _id: result.insertedId },
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to add favorite',
//     });
//   }
// });

// // DELETE a single favorite item
// app.delete('/favorites/:id', async (req, res) => {
//   try {
//     const { id } = req.params;
//     const email = req.query.email
//       ? String(req.query.email).trim().toLowerCase()
//       : '';

//     const idConditions = [{ itemId: id }, { id }];
//     if (ObjectId.isValid(id)) {
//       idConditions.unshift({ _id: new ObjectId(id) });
//     }

//     const query = email
//       ? { $and: [{ userEmail: email }, { $or: idConditions }] }
//       : { $or: idConditions };

//     const result = await favoritesCollection.deleteOne(query);

//     if (result.deletedCount === 0) {
//       return res.status(404).send({
//         success: false,
//         message: 'Favorite item not found',
//       });
//     }

//     res.send({
//       success: true,
//       message: 'Removed from favorites',
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to remove favorite',
//     });
//   }
// });

// // DELETE all favorites (for a user or all)
// app.delete('/favorites', async (req, res) => {
//   try {
//     const email = req.query.email
//       ? String(req.query.email).trim().toLowerCase()
//       : '';

//     const query = email ? { userEmail: email } : {};
//     const result = await favoritesCollection.deleteMany(query);

//     res.send({
//       success: true,
//       message: 'Cleared all favorites',
//       deletedCount: result.deletedCount,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).send({
//       message: 'Failed to clear favorites',
//     });
//   }
// });

// // --------------- STRIPE SUBSCRIPTION & TRANSACTIONS ----------

// // POST create Stripe checkout session for vendor subscription
// app.post('/create-subscription-checkout', async (req, res) => {
//   try {
//     if (!stripe) {
//       return res.status(500).send({
//         message: 'STRIPE_SECRET_KEY is missing in backend .env',
//       });
//     }

//     const { email, name, plan, amountCents } = req.body || {};
//     const cleanEmail = String(email || '').trim().toLowerCase();

//     if (!cleanEmail) {
//       return res.status(400).send({ message: 'Vendor email is required' });
//     }

//     const normalizedPlan = plan === 'business' ? 'business' : 'premium';
//     const planTitle =
//       normalizedPlan === 'business'
//         ? 'PizzaHub Business Plan'
//         : 'PizzaHub Premium Plan';
//     const unitAmount =
//       Number.isFinite(Number(amountCents)) && Number(amountCents) > 0
//         ? Number(amountCents)
//         : normalizedPlan === 'business'
//         ? 2700
//         : 1900;

//     const clientUrl = (process.env.CLIENT_URL || 'http://localhost:3000').replace(
//       /\/+$/,
//       ''
//     );

//     const checkoutSession = await stripe.checkout.sessions.create({
//       mode: 'payment',
//       payment_method_types: ['card'],
//       customer_email: cleanEmail,
//       line_items: [
//         {
//           price_data: {
//             currency: 'usd',
//             product_data: {
//               name: planTitle,
//               description: `${planTitle} monthly subscription for PizzaHub vendors`,
//             },
//             unit_amount: unitAmount,
//           },
//           quantity: 1,
//         },
//       ],
//       metadata: {
//         vendorEmail: cleanEmail,
//         vendorName: name || 'PizzaHub Vendor',
//         plan: normalizedPlan,
//         planTitle,
//       },
//       success_url: `${clientUrl}/dashboard/subscription?success=true&plan=${normalizedPlan}&session_id={CHECKOUT_SESSION_ID}`,
//       cancel_url: `${clientUrl}/dashboard/subscription?canceled=true`,
//     });

//     res.send({ url: checkoutSession.url, id: checkoutSession.id });
//   } catch (err) {
//     console.error('Create subscription checkout error:', err);
//     res.status(500).send({
//       message: err?.message || 'Failed to initialize Stripe checkout',
//     });
//   }
// });

// // POST verify Stripe session & save transaction record
// app.post('/verify-subscription-session', async (req, res) => {
//   try {
//     if (!stripe) {
//       return res.status(500).send({
//         message: 'STRIPE_SECRET_KEY is missing in backend .env',
//       });
//     }

//     const { sessionId } = req.body || {};
//     if (!sessionId) {
//       return res.status(400).send({ message: 'sessionId is required' });
//     }

//     const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);

//     if (checkoutSession.payment_status === 'paid') {
//       const vendorEmail = String(
//         checkoutSession.metadata?.vendorEmail ||
//           checkoutSession.customer_email ||
//           ''
//       )
//         .trim()
//         .toLowerCase();

//       const plan =
//         checkoutSession.metadata?.plan === 'business' ? 'business' : 'premium';
//       const planName =
//         checkoutSession.metadata?.planTitle ||
//         (plan === 'business' ? 'Business Plan' : 'Premium Plan');
//       const amount = Number((checkoutSession.amount_total || 1900) / 100);

//       if (vendorEmail) {
//         await usersCollection.updateOne(
//           { email: vendorEmail },
//           {
//             $set: {
//               isPremiumVendor: true,
//               subscriptionStatus: 'active',
//               subscriptionPlan: plan,
//               updatedAt: new Date(),
//             },
//           }
//         );

//         const existingTx = await transactionsCollection.findOne({
//           stripeSessionId: sessionId,
//         });

//         if (!existingTx) {
//           await transactionsCollection.insertOne({
//             vendorName: checkoutSession.metadata?.vendorName || 'PizzaHub Vendor',
//             vendorEmail,
//             planId: plan,
//             planName,
//             amount,
//             paymentMethod: 'stripe',
//             transactionId: checkoutSession.payment_intent || sessionId,
//             stripeSessionId: sessionId,
//             status: 'Pending',
//             requestedAt: new Date(),
//             createdAt: new Date(),
//           });
//         }
//       }

//       return res.send({ success: true, plan });
//     }

//     res.status(400).send({ success: false, message: 'Payment not completed' });
//   } catch (err) {
//     console.error('Verify subscription session error:', err);
//     res.status(500).send({ message: 'Failed to verify payment session' });
//   }
// });

// // GET all vendor subscription transactions
// app.get('/transactions', async (req, res) => {
//   try {
//     const cursor = transactionsCollection.find({}).sort({ createdAt: -1, _id: -1 });
//     const result = await cursor.toArray();
//     res.send(result);
//   } catch (err) {
//     console.error('Fetch transactions error:', err);
//     res.status(500).send({ message: 'Failed to fetch transactions' });
//   }
// });

// // PATCH transaction status (Approve / Reject) and activate vendor plan if approved
// app.patch('/transactions/:id/status', async (req, res) => {
//   try {
//     const { id } = req.params;
//     if (!ObjectId.isValid(id)) {
//       return res.status(400).send({ message: 'Invalid transaction ID' });
//     }

//     const { status } = req.body || {};
//     const allowedStatuses = ['Pending', 'Approved', 'Rejected'];
//     const matchedStatus = allowedStatuses.find(
//       (s) => s.toLowerCase() === String(status || '').trim().toLowerCase()
//     );

//     if (!matchedStatus) {
//       return res.status(400).send({
//         message: 'Status must be Pending, Approved, or Rejected',
//       });
//     }

//     const txDoc = await transactionsCollection.findOne({ _id: new ObjectId(id) });
//     if (!txDoc) {
//       return res.status(404).send({ message: 'Transaction not found' });
//     }

//     await transactionsCollection.updateOne(
//       { _id: new ObjectId(id) },
//       { $set: { status: matchedStatus, updatedAt: new Date() } }
//     );

//     if (matchedStatus === 'Approved' && txDoc.vendorEmail) {
//       const cleanEmail = String(txDoc.vendorEmail).trim().toLowerCase();
//       await usersCollection.updateOne(
//         { email: cleanEmail },
//         {
//           $set: {
//             isPremiumVendor: true,
//             subscriptionStatus: 'active',
//             subscriptionPlan: txDoc.planId || txDoc.planName || 'premium',
//             updatedAt: new Date(),
//           },
//         }
//       );
//     }

//     res.send({
//       success: true,
//       message: `Transaction ${matchedStatus.toLowerCase()}`,
//       status: matchedStatus,
//     });
//   } catch (err) {
//     console.error('Update transaction status error:', err);
//     res.status(500).send({ message: 'Failed to update transaction status' });
//   }
// });

// // Start Express server
// app.listen(port, () => {
//   console.log(`PizzaHub server running on port ${port}`);
// });




















import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { MongoClient, ObjectId } from 'mongodb';
import Stripe from 'stripe';

const app = express();
const port = process.env.PORT || 5000;
const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

// Middleware
app.use(express.json());
app.use(cors());

const client = new MongoClient(process.env.BETTER_AUTH_DB_URI);

export async function connectToMongoDB() {
  try {
    await client.connect();
    console.log('You successfully connected to MongoDB!');
    return client;
  } catch (err) {
    console.dir(err);
    throw err;
  }
}

const connectedClient = await connectToMongoDB();
const db = connectedClient.db('pizzahub');

// Database collections
const usersCollection = db.collection('user');
const menuCollection = db.collection('menuitems');
const ordersCollection = db.collection('orders');
const favoritesCollection = db.collection('favorites');
const transactionsCollection = db.collection('transactions');

// Health check route
app.get('/', (req, res) => {
  res.send('PizzaHub Server is running!');
});

// ================= USERS API =================

// GET all users
app.get('/users', async (req, res) => {
  try {
    const cursor = usersCollection.find({});
    const result = await cursor.toArray();
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to fetch users' });
  }
});

// PATCH user profile by email (upsert)
app.patch('/users', async (req, res) => {
  try {
    const { email, name, phone, address, image } = req.body || {};
    const normalizedEmail = email ? String(email).trim().toLowerCase() : '';

    if (!normalizedEmail) {
      return res.status(400).send({
        success: false,
        message: 'Email is required to update profile',
      });
    }

    const updateFields = {
      updatedAt: new Date(),
    };

    if (typeof name === 'string') updateFields.name = name.trim();
    if (typeof phone === 'string') updateFields.phone = phone.trim();
    if (typeof address === 'string') updateFields.address = address.trim();
    if (typeof image === 'string') updateFields.image = image;

    const result = await usersCollection.updateOne(
      { email: normalizedEmail },
      { $set: updateFields },
      { upsert: true }
    );

    res.send({
      success: true,
      message: 'Profile updated in database',
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      success: false,
      message: 'Failed to update user profile',
    });
  }
});

// PATCH user role or profile fields by user ID
app.patch('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid user ID' });
    }

    const { role, name, phone, address, image } = req.body || {};
    const updateFields = {
      updatedAt: new Date(),
    };

    if (typeof role === 'string' && role.trim()) {
      const normalizedRole = role.trim().toLowerCase();
      if (!['customer', 'vendor', 'admin'].includes(normalizedRole)) {
        return res.status(400).send({ message: 'Invalid role' });
      }
      updateFields.role = normalizedRole;
    }

    if (typeof name === 'string') updateFields.name = name.trim();
    if (typeof phone === 'string') updateFields.phone = phone.trim();
    if (typeof address === 'string') updateFields.address = address.trim();
    if (typeof image === 'string') updateFields.image = image;

    const result = await usersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ message: 'User not found' });
    }

    res.send({
      success: true,
      message: 'User updated successfully',
      role: updateFields.role,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update user' });
  }
});

// DELETE user by ID
app.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid user ID' });
    }

    const result = await usersCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).send({ message: 'User not found' });
    }

    res.send({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete user' });
  }
});

// ================= MENU ITEMS API =================

// GET all menu items
app.get('/menuitems', async (req, res) => {
  try {
    const cursor = menuCollection.find({});
    const result = await cursor.toArray();
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to fetch menu items',
    });
  }
});

// POST a new menu item (max 5 free items unless subscription is active/approved)
app.post('/menuitems', async (req, res) => {
  try {
    const menuItem = req.body || {};
    const vendorEmail = String(menuItem.vendorEmail || '')
      .trim()
      .toLowerCase();

    // Check if vendor has an active or approved paid subscription
    const vendorUser = vendorEmail
      ? await usersCollection.findOne({ email: vendorEmail })
      : await usersCollection.findOne({
          $or: [
            { isPremiumVendor: true },
            { subscriptionStatus: { $regex: /^active$/i } },
          ],
        });

    const approvedTx = vendorEmail
      ? await transactionsCollection.findOne({
          vendorEmail,
          status: { $regex: /^approved$/i },
        })
      : await transactionsCollection.findOne({
          status: { $regex: /^approved$/i },
        });

    const hasPaidPlan =
      Boolean(vendorUser?.isPremiumVendor) ||
      String(vendorUser?.subscriptionStatus || '').toLowerCase() === 'active' ||
      Boolean(approvedTx);

    const plan = String(
      vendorUser?.subscriptionPlan || approvedTx?.planId || ''
    )
      .trim()
      .toLowerCase();

    // Free plan allows up to 5 items; premium allows 15; business allows unlimited
    const maxAllowed = !hasPaidPlan
      ? 5
      : plan === 'business'
      ? Infinity
      : 15;

    const menuQuery = vendorEmail ? { vendorEmail } : {};
    const existingMenuCount = await menuCollection.countDocuments(menuQuery);

    if (existingMenuCount >= maxAllowed) {
      return res.status(403).send({
        success: false,
        code: 'MENU_LIMIT_REACHED',
        message: !hasPaidPlan
          ? 'Free limit of 5 menu items reached. Please upgrade your subscription to add more.'
          : `Your ${plan || 'current'} plan limit (${maxAllowed} items) has been reached. Please upgrade to add more.`,
      });
    }

    const result = await menuCollection.insertOne({
      ...menuItem,
      ...(vendorEmail ? { vendorEmail } : {}),
      price: Number(menuItem.price),
      createdAt: new Date(),
    });

    res.status(201).send({
      success: true,
      message: 'Menu item added successfully',
      insertedId: result.insertedId,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to add menu item',
    });
  }
});

// GET a single menu item by ID
app.get('/menuitems/:id', async (req, res) => {
  try {
    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).send({ message: 'Invalid menu item ID' });
    }

    const query = { _id: new ObjectId(req.params.id) };
    const result = await menuCollection.findOne(query);
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to fetch menu item',
    });
  }
});

// PATCH menu item (edit fields or update approval status) by ID
app.patch('/menuitems/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid menu item ID' });
    }

    const body = req.body || {};
    const updateFields = {
      updatedAt: new Date(),
    };

    if (body.status !== undefined) {
      const allowedStatuses = ['Pending', 'Approved', 'Rejected'];
      const matchedStatus = allowedStatuses.find(
        (s) => s.toLowerCase() === String(body.status || '').trim().toLowerCase()
      );

      if (!matchedStatus) {
        return res.status(400).send({
          message: 'Status must be Pending, Approved, or Rejected',
        });
      }
      updateFields.status = matchedStatus;
    }

    if (typeof body.name === 'string') {
      const cleanName = body.name.trim();
      updateFields.name = cleanName;
      updateFields.title = cleanName;
    } else if (typeof body.title === 'string') {
      const cleanTitle = body.title.trim();
      updateFields.title = cleanTitle;
      updateFields.name = cleanTitle;
    }

    if (body.price !== undefined) {
      const numericPrice = Number(body.price);
      if (Number.isNaN(numericPrice)) {
        return res.status(400).send({ message: 'Invalid price' });
      }
      updateFields.price = numericPrice;
    }

    if (typeof body.category === 'string') {
      updateFields.category = body.category.trim();
    }

    if (typeof body.description === 'string') {
      updateFields.description = body.description.trim();
    }

    if (typeof body.image === 'string') {
      updateFields.image = body.image.trim();
    }

    const result = await menuCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ message: 'Menu item not found' });
    }

    res.send({
      success: true,
      message: 'Menu item updated successfully',
      status: updateFields.status,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update menu item' });
  }
});

// DELETE menu item by ID
app.delete('/menuitems/:id', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid menu item ID' });
    }

    const result = await menuCollection.deleteOne({
      _id: new ObjectId(id),
    });

    if (result.deletedCount === 0) {
      return res.status(404).send({ message: 'Menu item not found' });
    }

    res.send({
      success: true,
      message: 'Menu item deleted successfully',
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete menu item' });
  }
});

// GET upcoming/latest approved menu items top 6 items
app.get('/upcoming-menuitems', async (req, res) => {
  try {
    const limitParam = Number(req.query.limit);
    const limit =
      Number.isFinite(limitParam) && limitParam > 0
        ? Math.min(limitParam, 20)
        : 6;

    const cursor = menuCollection
      .find({ status: { $regex: /^approved$/i } })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit);

    const result = await cursor.toArray();
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to fetch upcoming menu items',
    });
  }
});

// ================= ORDERS API =================

// GET orders (filtered by customer email if role is customer)
app.get('/orders', async (req, res) => {
  try {
    const { role, email } = req.query;
    const query = {};

    const normalizedRole = role ? String(role).trim().toLowerCase() : '';
    const normalizedEmail = email ? String(email).trim().toLowerCase() : '';

    if (normalizedRole === 'customer' && normalizedEmail) {
      query.customerEmail = normalizedEmail;
    }

    const cursor = ordersCollection.find(query).sort({ createdAt: -1 });
    const result = await cursor.toArray();
    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to fetch orders',
    });
  }
});

// POST a new customer order
app.post('/orders', async (req, res) => {
  try {
    const order = req.body;
    const role = String(order.customerRole || order.role || 'customer')
      .trim()
      .toLowerCase();

    if (role === 'admin' || role === 'vendor') {
      return res.status(403).send({
        success: false,
        message: 'Admins and vendors are not allowed to place orders',
      });
    }

    const result = await ordersCollection.insertOne({
      ...order,
      customerRole: role,
      customerEmail: order.customerEmail
        ? String(order.customerEmail).trim().toLowerCase()
        : null,
      totalAmount: Number(order.totalAmount || 0),
      status: order.status || 'pending',
      createdAt: new Date(),
    });

    res.status(201).send({
      success: true,
      message: 'Order placed successfully',
      insertedId: result.insertedId,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to place order',
    });
  }
});

// PATCH order status by ID
app.patch('/orders/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid order ID' });
    }

    const allowedStatuses = ['Pending', 'Accepted', 'Delivered'];
    const matchedStatus = allowedStatuses.find(
      (s) => s.toLowerCase() === String(status || '').trim().toLowerCase()
    );

    if (!matchedStatus) {
      return res.status(400).send({
        message: 'Status must be Pending, Accepted, or Delivered',
      });
    }

    const result = await ordersCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: matchedStatus, updatedAt: new Date() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).send({ message: 'Order not found' });
    }

    res.send({
      success: true,
      message: 'Order status updated',
      status: matchedStatus,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update order status' });
  }
});

// ================= FAVORITES API =================

// GET favorites by user email (or all if no email provided)
app.get('/favorites', async (req, res) => {
  try {
    const email = req.query.email
      ? String(req.query.email).trim().toLowerCase()
      : '';

    const query = email ? { userEmail: email } : {};
    const result = await favoritesCollection
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

    res.send(result);
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to fetch favorites',
    });
  }
});

// POST item to favorites
app.post('/favorites', async (req, res) => {
  try {
    const body = req.body || {};
    const userEmail =
      body.userEmail || body.email
        ? String(body.userEmail || body.email).trim().toLowerCase()
        : '';

    const itemId = String(
      body.itemId || body.menuItemId || body._id || body.id || ''
    ).trim();

    if (!itemId) {
      return res.status(400).send({
        success: false,
        message: 'itemId is required',
      });
    }

    const duplicateQuery = userEmail ? { userEmail, itemId } : { itemId };
    const existing = await favoritesCollection.findOne(duplicateQuery);

    if (existing) {
      return res.status(200).send({
        success: true,
        alreadyExists: true,
        message: 'Already in favorites',
        favorite: existing,
      });
    }

    const newFavorite = {
      userEmail: userEmail || null,
      itemId,
      name: body.name || body.title || 'Pizza',
      title: body.title || body.name || 'Pizza',
      category: body.category || 'Pizza',
      price: Number(body.price || 0),
      oldPrice:
        typeof body.oldPrice === 'number' ? Number(body.oldPrice) : undefined,
      rating: typeof body.rating === 'number' ? Number(body.rating) : 4.6,
      reviewsCount:
        typeof body.reviewsCount === 'number' ? Number(body.reviewsCount) : 95,
      deliveryTime: body.deliveryTime || '30-40 min',
      deliveryText: body.deliveryText || 'Free Delivery',
      image: body.image || '',
      createdAt: new Date(),
    };

    const result = await favoritesCollection.insertOne(newFavorite);

    res.status(201).send({
      success: true,
      message: 'Added to favorites',
      insertedId: result.insertedId,
      favorite: { ...newFavorite, _id: result.insertedId },
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to add favorite',
    });
  }
});

// DELETE a single favorite item
app.delete('/favorites/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const email = req.query.email
      ? String(req.query.email).trim().toLowerCase()
      : '';

    const idConditions = [{ itemId: id }, { id }];
    if (ObjectId.isValid(id)) {
      idConditions.unshift({ _id: new ObjectId(id) });
    }

    const query = email
      ? { $and: [{ userEmail: email }, { $or: idConditions }] }
      : { $or: idConditions };

    const result = await favoritesCollection.deleteOne(query);

    if (result.deletedCount === 0) {
      return res.status(404).send({
        success: false,
        message: 'Favorite item not found',
      });
    }

    res.send({
      success: true,
      message: 'Removed from favorites',
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to remove favorite',
    });
  }
});

// DELETE all favorites (for a user or all)
app.delete('/favorites', async (req, res) => {
  try {
    const email = req.query.email
      ? String(req.query.email).trim().toLowerCase()
      : '';

    const query = email ? { userEmail: email } : {};
    const result = await favoritesCollection.deleteMany(query);

    res.send({
      success: true,
      message: 'Cleared all favorites',
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({
      message: 'Failed to clear favorites',
    });
  }
});

// --------------- STRIPE ORDER CHECKOUT & VERIFY ----------

// POST create Stripe checkout session for customer order
app.post('/create-order-checkout', async (req, res) => {
  try {
    // Ensure Stripe secret key is configured
    if (!stripe) {
      return res.status(500).send({
        message: 'STRIPE_SECRET_KEY is missing in backend .env',
      });
    }

    const { customerEmail, customerName, items, totalAmount } = req.body || {};
    const cleanEmail = String(customerEmail || '').trim().toLowerCase();

    if (!cleanEmail) {
      return res.status(400).send({ message: 'Customer email is required' });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).send({ message: 'Cart items are required' });
    }

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:3000').replace(
      /\/+$/,
      ''
    );

    // Convert cart items into Stripe line items (minimum 50 cents per item)
    const lineItems = items.map((item) => ({
      price_data: {
        currency: 'usd',
        product_data: {
          name: item.name || 'PizzaHub Order Item',
        },
        unit_amount: Math.max(50, Math.round(Number(item.price || 0) * 100)),
      },
      quantity: Math.max(1, Number(item.quantity || 1)),
    }));

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: cleanEmail,
      line_items: lineItems,
      metadata: {
        customerEmail: cleanEmail,
        customerName: customerName || 'Customer',
        totalAmount: String(totalAmount || 0),
      },
      success_url: `${clientUrl}/checkout?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/checkout?canceled=true`,
    });

    res.send({ url: checkoutSession.url, id: checkoutSession.id });
  } catch (err) {
    console.error('Create order checkout error:', err);
    res.status(500).send({
      message: err?.message || 'Failed to initialize Stripe checkout',
    });
  }
});

// POST verify customer order Stripe payment & save order in MongoDB
app.post('/verify-order-payment', async (req, res) => {
  try {
    // Ensure Stripe secret key is configured
    if (!stripe) {
      return res.status(500).send({
        message: 'STRIPE_SECRET_KEY is missing in backend .env',
      });
    }

    const { sessionId, orderData } = req.body || {};
    if (!sessionId || !orderData) {
      return res
        .status(400)
        .send({ message: 'sessionId and orderData are required' });
    }

    // Retrieve checkout session from Stripe and verify payment status
    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);

    if (checkoutSession.payment_status !== 'paid') {
      return res
        .status(400)
        .send({ success: false, message: 'Payment not completed' });
    }

    // Prevent duplicate order insertion on page reload
    const existingOrder = await ordersCollection.findOne({
      stripeSessionId: sessionId,
    });

    if (existingOrder) {
      return res.send({
        success: true,
        message: 'Order already recorded',
        insertedId: existingOrder._id,
      });
    }

    const cleanEmail = orderData.customerEmail
      ? String(orderData.customerEmail).trim().toLowerCase()
      : null;

    // Save paid order into orders collection
    const result = await ordersCollection.insertOne({
      ...orderData,
      customerRole: 'customer',
      customerEmail: cleanEmail,
      paymentMethod: 'Stripe',
      paymentStatus: 'paid',
      stripeSessionId: sessionId,
      transactionId: checkoutSession.payment_intent || sessionId,
      totalAmount: Number(orderData.totalAmount || 0),
      status: 'pending',
      createdAt: new Date(),
    });

    // Mark customer as premium customer after successful Stripe payment
    if (cleanEmail) {
      await usersCollection.updateOne(
        { email: cleanEmail },
        {
          $set: {
            isPremiumCustomer: true,
            updatedAt: new Date(),
          },
        }
      );
    }

    res.status(201).send({
      success: true,
      message: 'Stripe payment verified & order placed successfully',
      insertedId: result.insertedId,
    });
  } catch (err) {
    console.error('Verify order payment error:', err);
    res.status(500).send({ message: 'Failed to verify order payment' });
  }
});

// --------------- STRIPE SUBSCRIPTION & TRANSACTIONS ----------

// POST create Stripe checkout session for vendor subscription
app.post('/create-subscription-checkout', async (req, res) => {
  try {
    // Ensure Stripe secret key is configured
    if (!stripe) {
      return res.status(500).send({
        message: 'STRIPE_SECRET_KEY is missing in backend .env',
      });
    }

    const { email, name, plan, amountCents } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail) {
      return res.status(400).send({ message: 'Vendor email is required' });
    }

    const normalizedPlan = plan === 'business' ? 'business' : 'premium';
    const planTitle =
      normalizedPlan === 'business'
        ? 'PizzaHub Business Plan'
        : 'PizzaHub Premium Plan';
    const unitAmount =
      Number.isFinite(Number(amountCents)) && Number(amountCents) > 0
        ? Number(amountCents)
        : normalizedPlan === 'business'
        ? 2700
        : 1900;

    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:3000').replace(
      /\/+$/,
      ''
    );

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: cleanEmail,
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: planTitle,
              description: `${planTitle} monthly subscription for PizzaHub vendors`,
            },
            unit_amount: unitAmount,
          },
          quantity: 1,
        },
      ],
      metadata: {
        vendorEmail: cleanEmail,
        vendorName: name || 'PizzaHub Vendor',
        plan: normalizedPlan,
        planTitle,
      },
      success_url: `${clientUrl}/dashboard/subscription?success=true&plan=${normalizedPlan}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/dashboard/subscription?canceled=true`,
    });

    res.send({ url: checkoutSession.url, id: checkoutSession.id });
  } catch (err) {
    console.error('Create subscription checkout error:', err);
    res.status(500).send({
      message: err?.message || 'Failed to initialize Stripe checkout',
    });
  }
});

// POST verify Stripe session & save transaction record
app.post('/verify-subscription-session', async (req, res) => {
  try {
    // Ensure Stripe secret key is configured
    if (!stripe) {
      return res.status(500).send({
        message: 'STRIPE_SECRET_KEY is missing in backend .env',
      });
    }

    const { sessionId } = req.body || {};
    if (!sessionId) {
      return res.status(400).send({ message: 'sessionId is required' });
    }

    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);

    if (checkoutSession.payment_status === 'paid') {
      const vendorEmail = String(
        checkoutSession.metadata?.vendorEmail ||
          checkoutSession.customer_email ||
          ''
      )
        .trim()
        .toLowerCase();

      const plan =
        checkoutSession.metadata?.plan === 'business' ? 'business' : 'premium';
      const planName =
        checkoutSession.metadata?.planTitle ||
        (plan === 'business' ? 'Business Plan' : 'Premium Plan');
      const amount = Number((checkoutSession.amount_total || 1900) / 100);

      if (vendorEmail) {
        await usersCollection.updateOne(
          { email: vendorEmail },
          {
            $set: {
              isPremiumVendor: true,
              subscriptionStatus: 'active',
              subscriptionPlan: plan,
              updatedAt: new Date(),
            },
          }
        );

        const existingTx = await transactionsCollection.findOne({
          stripeSessionId: sessionId,
        });

        if (!existingTx) {
          await transactionsCollection.insertOne({
            vendorName: checkoutSession.metadata?.vendorName || 'PizzaHub Vendor',
            vendorEmail,
            planId: plan,
            planName,
            amount,
            paymentMethod: 'stripe',
            transactionId: checkoutSession.payment_intent || sessionId,
            stripeSessionId: sessionId,
            status: 'Pending',
            requestedAt: new Date(),
            createdAt: new Date(),
          });
        }
      }

      return res.send({ success: true, plan });
    }

    res.status(400).send({ success: false, message: 'Payment not completed' });
  } catch (err) {
    console.error('Verify subscription session error:', err);
    res.status(500).send({ message: 'Failed to verify payment session' });
  }
});

// GET all vendor subscription transactions
app.get('/transactions', async (req, res) => {
  try {
    const cursor = transactionsCollection.find({}).sort({ createdAt: -1, _id: -1 });
    const result = await cursor.toArray();
    res.send(result);
  } catch (err) {
    console.error('Fetch transactions error:', err);
    res.status(500).send({ message: 'Failed to fetch transactions' });
  }
});

// PATCH transaction status (Approve / Reject) and activate vendor plan if approved
app.patch('/transactions/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    if (!ObjectId.isValid(id)) {
      return res.status(400).send({ message: 'Invalid transaction ID' });
    }

    const { status } = req.body || {};
    const allowedStatuses = ['Pending', 'Approved', 'Rejected'];
    const matchedStatus = allowedStatuses.find(
      (s) => s.toLowerCase() === String(status || '').trim().toLowerCase()
    );

    if (!matchedStatus) {
      return res.status(400).send({
        message: 'Status must be Pending, Approved, or Rejected',
      });
    }

    const txDoc = await transactionsCollection.findOne({ _id: new ObjectId(id) });
    if (!txDoc) {
      return res.status(404).send({ message: 'Transaction not found' });
    }

    await transactionsCollection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: matchedStatus, updatedAt: new Date() } }
    );

    if (matchedStatus === 'Approved' && txDoc.vendorEmail) {
      const cleanEmail = String(txDoc.vendorEmail).trim().toLowerCase();
      await usersCollection.updateOne(
        { email: cleanEmail },
        {
          $set: {
            isPremiumVendor: true,
            subscriptionStatus: 'active',
            subscriptionPlan: txDoc.planId || txDoc.planName || 'premium',
            updatedAt: new Date(),
          },
        }
      );
    }

    res.send({
      success: true,
      message: `Transaction ${matchedStatus.toLowerCase()}`,
      status: matchedStatus,
    });
  } catch (err) {
    console.error('Update transaction status error:', err);
    res.status(500).send({ message: 'Failed to update transaction status' });
  }
});

// Start Express server
app.listen(port, () => {
  console.log(`PizzaHub server running on port ${port}`);
});