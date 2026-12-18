import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Product from './models/Product.js';

dotenv.config();
const products = [
  {name:'Wireless Headphones',description:'Comfortable over-ear headphones with clear sound for work and travel.',price:1999,category:'Electronics',stock:25,image:'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900'},
  {name:'Smart Watch',description:'A sleek everyday smartwatch for notifications and activity tracking.',price:2499,category:'Electronics',stock:18,image:'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900'},
  {name:'Laptop Backpack',description:'A practical padded backpack with room for your laptop and daily essentials.',price:999,category:'Accessories',stock:30,image:'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900'},
  {name:'Bluetooth Speaker',description:'Portable wireless speaker for music at home or on the go.',price:1499,category:'Electronics',stock:20,image:'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900'},
  {name:'Mechanical Keyboard',description:'A compact mechanical keyboard designed for comfortable typing.',price:2999,category:'Accessories',stock:12,image:'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=900'},
  {name:'Running Shoes',description:'Lightweight everyday running shoes with cushioned support.',price:2199,category:'Fashion',stock:16,image:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900'},
  {name:'Fresh Apples',description:'Crisp, naturally sweet apples, sold by the kilogram.',price:120,category:'Groceries',stock:40,image:'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=900'},
  {name:'Bananas',description:'Fresh ripe bananas, perfect for breakfast and snacks.',price:50,category:'Groceries',stock:60,image:'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=900'},
  {name:'Tomatoes',description:'Juicy everyday tomatoes, sold by the kilogram.',price:40,category:'Groceries',stock:45,image:'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=900'},
  {name:'Potatoes',description:'Versatile fresh potatoes for curries, snacks and sides.',price:35,category:'Groceries',stock:50,image:'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=900'},
  {name:'Basmati Rice',description:'Fragrant long-grain basmati rice, sold by the kilogram.',price:180,category:'Groceries',stock:35,image:'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=900'},
  {name:'Fresh Milk',description:'Creamy pasteurised milk in a convenient 500 ml pack.',price:32,category:'Groceries',stock:30,image:'https://images.unsplash.com/photo-1563636619-e9143da7973b?w=900'},
  {name:'Farm Fresh Eggs',description:'A pack of six farm-fresh eggs.',price:85,category:'Groceries',stock:25,image:'https://images.unsplash.com/photo-1518569656558-1f25e69d93d7?w=900'},
  {name:'Baby Spinach',description:'Tender fresh spinach leaves, sold by the bunch.',price:25,category:'Groceries',stock:30,image:'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=900'}
];
try {
  await mongoose.connect(process.env.MONGO_URI);
  for (const product of products) {
    await Product.updateOne({name: product.name}, {$set: product}, {upsert: true});
  }
  console.log(`Seeded ${products.length} products.`);
} catch (error) {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
