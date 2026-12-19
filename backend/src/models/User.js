const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['ngo', 'donor', 'volunteer'], required: true },
  phone: { type: String, trim: true, maxlength: 30 },
  location: { type: String, trim: true, maxlength: 120 },
  profileImage: { type: String, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('User', userSchema);
