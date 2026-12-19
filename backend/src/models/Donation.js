const mongoose = require('mongoose');
const donationSchema = new mongoose.Schema({
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  donorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  itemName: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ['pending', 'accepted', 'rejected', 'received'], default: 'pending', index: true },
  ngoNote: { type: String, trim: true, maxlength: 500, default: '' }
}, { timestamps: true });
module.exports = mongoose.model('Donation', donationSchema);
