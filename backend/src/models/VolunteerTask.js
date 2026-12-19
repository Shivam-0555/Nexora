const mongoose = require('mongoose');
const taskSchema = new mongoose.Schema({
  campaignId: { type: mongoose.Schema.Types.ObjectId, ref: 'Campaign', required: true, index: true },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  location: { type: String, required: true, trim: true },
  volunteerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  status: { type: String, enum: ['available', 'claimed', 'in_progress', 'completed'], default: 'available', index: true }
}, { timestamps: true });
module.exports = mongoose.model('VolunteerTask', taskSchema);
