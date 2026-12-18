import { Router } from 'express';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { protect } from '../middleware/auth.js';
const router = Router();
router.use(protect);
router.get('/', async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    res.json(cart || { items: [] });
  } catch (e) { next(e); }
});
router.post('/items', async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: 'Invalid quantity' });
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (quantity > product.stock) return res.status(400).json({ message: 'Insufficient stock' });
    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = new Cart({ user: req.user._id, items: [] });
    const item = cart.items.find(i => i.product.toString() === productId);
    if (item) item.quantity = Math.min(item.quantity + quantity, product.stock);
    else cart.items.push({ product: productId, quantity });
    await cart.save();
    res.json(await cart.populate('items.product'));
  } catch (e) { next(e); }
});
router.patch('/items/:productId', async (req, res, next) => {
  try {
    const qty = Number(req.body.quantity);
    if (!Number.isInteger(qty) || qty < 1) return res.status(400).json({ message: 'Quantity must be at least 1' });
    const product = await Product.findById(req.params.productId);
    if (!product || qty > product.stock) return res.status(400).json({ message: 'Invalid product or insufficient stock' });
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });
    const item = cart.items.find(i => i.product.toString() === req.params.productId);
    if (!item) return res.status(404).json({ message: 'Item not found' });
    item.quantity = qty; await cart.save();
    res.json(await cart.populate('items.product'));
  } catch (e) { next(e); }
});
router.delete('/items/:productId', async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });
    cart.items = cart.items.filter(i => i.product.toString() !== req.params.productId);
    await cart.save(); res.json(await cart.populate('items.product'));
  } catch (e) { next(e); }
});
export default router;
