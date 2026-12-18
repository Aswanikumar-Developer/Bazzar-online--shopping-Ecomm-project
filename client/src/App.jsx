import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { ShoppingBag, Search, Trash2, LogOut, Package, UserRound } from 'lucide-react';
import api from './api';

const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`;
const getSaved = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
};

export default function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(() => getSaved('cart', []));
  const [user, setUser] = useState(() => getSaved('user', null));
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    api.get('/products')
      .then(({ data }) => { if (active) setProducts(data); })
      .catch(error => { if (active) setLoadError(error.response?.data?.message || 'Cannot reach the API. Check that the backend is running on port 5000.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => { localStorage.setItem('cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { if (notice) { const t = setTimeout(() => setNotice(''), 3500); return () => clearTimeout(t); } }, [notice]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const filteredProducts = useMemo(
    () => products.filter(p => `${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase())),
    [products, query]
  );

  function addToCart(product) {
    setCart(current => {
      const found = current.find(item => item._id === product._id);
      if (found) return current.map(item => item._id === product._id
        ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item);
      return [...current, { ...product, quantity: 1 }];
    });
    setNotice(`${product.name} added to your cart`);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setNotice('You have been logged out');
    navigate('/');
  }

  async function submitAuth(event, isRegister) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const { data } = await api.post(`/auth/${isRegister ? 'register' : 'login'}`, form);
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      setNotice(`Welcome${data.user.name ? `, ${data.user.name}` : ''}!`);
      navigate('/');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Could not sign in. Please try again.');
    }
  }

  async function placeOrder(event) {
    event.preventDefault();
    if (!user) return navigate('/login');
    if (!cart.length) return navigate('/cart');
    const shippingAddress = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const { data } = await api.post('/orders', { ...shippingAddress, items: cart });
      setCart([]);
      setNotice(`Order placed: ${data._id}`);
      navigate('/orders');
    } catch (error) {
      setNotice(error.response?.data?.message || 'Order could not be placed.');
    }
  }

  return (
    <div className="app-shell">
      <header className="header">
        <Link className="brand" to="/"><span className="brand-mark"><ShoppingBag size={19} /></span>Bazzar</Link>
        <label className="search-box"><Search size={17} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products..." /></label>
        <nav className="nav">
          <Link to="/">Shop</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/cart" className="cart-nav">Cart <span>{cartCount}</span></Link>
          {user ? <button className="nav-button" onClick={logout}><LogOut size={15} /> Logout</button> : <Link to="/login"><UserRound size={15} /> Login</Link>}
        </nav>
      </header>

      {notice && <button className="toast" onClick={() => setNotice('')}>{notice} <b>×</b></button>}

      <Routes>
        <Route path="/" element={
          <main className="container">
            <section className="hero">
              <div><p className="eyebrow">THE EVERYDAY STORE</p><h1>Good finds.<br />Better living.</h1>
                <p>Discover useful products picked for your everyday life.</p>
                <a className="button button-dark" href="#products">Explore collection</a>
              </div>
              <div className="hero-graphic"><ShoppingBag size={88} /><span>SHOP<br />SMART</span></div>
            </section>
            <section id="products" className="catalog-heading">
              <div><p className="eyebrow">OUR COLLECTION</p><h2>Popular products</h2></div>
              <span>{filteredProducts.length} products</span>
            </section>
            {loading ? <div className="state-box">Loading products...</div> :
              loadError ? <div className="state-box error"><b>Could not load products</b><p>{loadError}</p><p>Once the API is running, refresh this page.</p></div> :
                filteredProducts.length ? <div className="product-grid">{filteredProducts.map(product =>
                  <article className="product-card" key={product._id}>
                    <img src={product.image} alt={product.name} onError={e => { e.currentTarget.src = 'https://placehold.co/600x400?text=Bazzar'; }} />
                    <div className="product-content"><span className="category">{product.category}</span><h3>{product.name}</h3>
                      <p>{product.description}</p><div className="product-footer"><strong>{money(product.price)}</strong>
                        <button className="button button-light" disabled={!product.stock} onClick={() => addToCart(product)}>{product.stock ? 'Add to cart' : 'Out of stock'}</button>
                      </div>
                    </div>
                  </article>)}</div> :
                  <div className="state-box">No products found. Run the backend seed command described in README.md.</div>}
          </main>
        } />
        <Route path="/cart" element={<CartPage cart={cart} setCart={setCart} />} />
        <Route path="/checkout" element={<CheckoutPage cart={cart} onSubmit={placeOrder} />} />
        <Route path="/login" element={<AuthPage onSubmit={submitAuth} />} />
        <Route path="/register" element={<AuthPage register onSubmit={submitAuth} />} />
        <Route path="/orders" element={<OrdersPage user={user} />} />
        <Route path="*" element={<main className="container"><div className="state-box">Page not found. <Link to="/">Return to shop</Link></div></main>} />
      </Routes>

      <footer className="footer">© 2026 Bazzar · Full-stack MERN portfolio project</footer>
    </div>
  );
}

function CartPage({ cart, setCart }) {
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return <main className="container narrow"><p className="eyebrow">YOUR BAG</p><h1>Shopping cart</h1>
    {cart.length ? <>
      <div className="cart-list">{cart.map(item => <div className="cart-row" key={item._id}>
        <img src={item.image} alt={item.name} /><div className="cart-details"><b>{item.name}</b><small>{money(item.price)} each</small>
          <input aria-label={`Quantity for ${item.name}`} type="number" min="1" max={Math.max(1, item.stock)} value={item.quantity}
            onChange={e => setCart(old => old.map(x => x._id === item._id ? { ...x, quantity: Math.max(1, Math.min(item.stock || 1, Number(e.target.value) || 1)) } : x))} />
        </div><strong>{money(item.price * item.quantity)}</strong>
        <button className="icon-button" aria-label="Remove item" onClick={() => setCart(old => old.filter(x => x._id !== item._id))}><Trash2 size={18} /></button>
      </div>)}</div>
      <div className="total-row"><span>Subtotal</span><b>{money(subtotal)}</b></div>
      <Link className="button button-dark button-wide" to="/checkout">Proceed to checkout</Link>
    </> : <div className="state-box">Your cart is empty. <Link to="/">Start shopping</Link></div>}
  </main>;
}

function CheckoutPage({ cart, onSubmit }) {
  if (!cart.length) return <main className="container narrow"><h1>Checkout</h1><div className="state-box">Your cart is empty. <Link to="/">Shop now</Link></div></main>;
  return <main className="container narrow"><p className="eyebrow">ALMOST THERE</p><h1>Delivery details</h1>
    <form className="form-card" onSubmit={onSubmit}>
      {[
        ['fullName', 'Full name', 'text'], ['phone', 'Phone number', 'tel'], ['address', 'Address', 'text'], ['city', 'City', 'text'], ['postalCode', 'Postal code', 'text']
      ].map(([name, label, type]) => <label key={name}>{label}<input name={name} type={type} required minLength={name === 'phone' ? 10 : 2} /></label>)}
      <p className="payment-note">Payment method: Cash on Delivery</p>
      <button className="button button-dark button-wide">Place order · {money(cart.reduce((s, i) => s + i.price * i.quantity, 0))}</button>
    </form>
  </main>;
}

function AuthPage({ onSubmit, register = false }) {
  return <main className="container narrow"><p className="eyebrow">WELCOME TO BAZZAR</p><h1>{register ? 'Create account' : 'Sign in'}</h1>
    <form className="form-card" onSubmit={e => onSubmit(e, register)}>
      {register && <label>Full name<input name="name" required minLength="2" /></label>}
      <label>Email address<input name="email" type="email" required /></label>
      <label>Password<input name="password" type="password" minLength="8" required /></label>
      <button className="button button-dark button-wide">{register ? 'Create account' : 'Login'}</button>
    </form>
    <p className="form-switch">{register ? 'Already have an account?' : 'New to Bazzar?'} <Link to={register ? '/login' : '/register'}>{register ? 'Login' : 'Create an account'}</Link></p>
  </main>;
}

function OrdersPage({ user }) {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  useEffect(() => {
    if (user) api.get('/orders/my').then(({ data }) => setOrders(data))
      .catch(e => setError(e.response?.data?.message || 'Unable to load orders.'));
  }, [user]);
  return <main className="container narrow"><p className="eyebrow">PURCHASE HISTORY</p><h1>Your orders</h1>
    {!user ? <div className="state-box">Please <Link to="/login">log in</Link> to view your orders.</div> :
      error ? <div className="state-box error">{error}</div> :
        orders.length ? orders.map(order => <article className="order-card" key={order._id}>
          <div className="order-top"><b>Order #{order._id.slice(-8)}</b><span className="status">{order.status}</span></div>
          <p>{order.items.map(item => `${item.name} × ${item.quantity}`).join(', ')}</p>
          <strong>{money(order.total)}</strong><small>{new Date(order.createdAt).toLocaleDateString()}</small>
        </article>) : <div className="state-box">No orders yet. <Link to="/">Start shopping</Link></div>}
  </main>;
}
