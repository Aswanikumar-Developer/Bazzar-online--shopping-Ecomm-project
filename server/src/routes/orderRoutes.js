import { Router } from 'express';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = Router();
router.use(protect);

router.post('/', async (req, res, next) => {
  try {
    const { fullName, phone, address, city, postalCode, items: requestedItems } = req.body;
    if (![fullName, phone, address, city, postalCode].every(v => String(v || '').trim())) {
      return res.status(400).json({ message: 'Complete shipping details are required' });
    }
    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    let total = 0;
    const orderItems = [];
    for (const requested of requestedItems) {
      const product = await Product.findById(requested.productId || requested._id);
      const quantity = Number(requested.quantity);
      if (!product) return res.status(404).json({ message: 'A product in your cart no longer exists' });
      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ message: `Invalid quantity for ${product.name}` });
      }
      if (product.stock < quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }
      product.stock -= quantity;
      await product.save();
      total += product.price * quantity;
      orderItems.push({ product: product._id, name: product.name, price: product.price, quantity });
    }

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      total,
      shippingAddress: { fullName, phone, address, city, postalCode }
    });
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
});

router.get('/my', async (req, res, next) => {
  try {
    res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }));
  } catch (error) { next(error); }
});

router.get('/', adminOnly, async (_req, res, next) => {
  try {
    res.json(await Order.find().populate('user', 'name email').sort({ createdAt: -1 }));
  } catch (error) { next(error); }
});

router.patch('/:id/status', adminOnly, async (req, res, next) => {
  try {
    const allowed = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];
    if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid order status' });
    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (error) { next(error); }
});

export default router;
