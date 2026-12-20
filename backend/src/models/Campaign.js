const mongoose = require('mongoose');
const requirementSchema = new mongoose.Schema({
  itemName: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1 }
}, { _id: false });
const campaignSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, required: true, maxlength: 3000 },
  ngoId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: function () { return !this.isDemo; }, index: true },
  location: { type: String, required: true, trim: true, index: true },
  image: { type: String, default: '' },
  requirements: { type: [requirementSchema], validate: v => v.length > 0 },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isDemo: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'completed', 'cancelled'], default: 'active', index: true }
}, { timestamps: true });
campaignSchema.index({ title: 'text', location: 'text' });
campaignSchema.index({ title: 1, location: 1 }, { unique: true, partialFilterExpression: { isDemo: true } });
module.exports = mongoose.model('Campaign', campaignSchema);
