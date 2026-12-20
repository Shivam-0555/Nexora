const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadImage, getImageUrl } = require('../config/s3');
const router = express.Router();

const signToken = id => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', upload.single('profileImage'), async (req, res, next) => {
  try {
    const { name, email, password, role, phone, location } = req.body;
    if (!name || !email || !password || !role || !location) return res.status(400).json({ message: 'Name, email, password, role and location are required' });
    if (!['ngo', 'donor', 'volunteer'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    if (await User.findOne({ email: email.toLowerCase() })) return res.status(409).json({ message: 'Email is already registered' });
    const imageKey = req.file ? await uploadImage(req.file, 'profiles') : '';
    const user = await User.create({ name, email, password: await bcrypt.hash(password, 12), role, phone, location, profileImage: imageKey });
    res.status(201).json({ token: signToken(user._id), user: { id: user._id, name: user.name, email: user.email, role: user.role, location: user.location, profileImage: getImageUrl(user.profileImage) } });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) return res.status(401).json({ message: 'Invalid email or password' });
    res.json({ token: signToken(user._id), user: { id: user._id, name: user.name, email: user.email, role: user.role, location: user.location, profileImage: getImageUrl(user.profileImage) } });
  } catch (error) { next(error); }
});

router.get('/me', protect, (req, res) => res.json({ id: req.user._id, name: req.user.name, email: req.user.email, role: req.user.role, phone: req.user.phone, location: req.user.location, profileImage: getImageUrl(req.user.profileImage) }));
module.exports = router;
