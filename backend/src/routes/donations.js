const express = require('express');
const mongoose = require('mongoose');
const Donation = require('../models/Donation');
const Campaign = require('../models/Campaign');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

router.post('/', protect, authorize('donor'), async (req, res, next) => {
  try {
    const { campaignId, itemName, quantity } = req.body;
    if (!mongoose.isValidObjectId(campaignId) || !itemName || !Number.isInteger(Number(quantity)) || Number(quantity) < 1) {
      return res.status(400).json({ message: 'Valid campaign, item and quantity are required' });
    }
    const campaign = await Campaign.findById(campaignId);
    if (!campaign || campaign.status !== 'active') return res.status(404).json({ message: 'Active campaign not found' });
    if (!campaign.requirements.some(r => r.itemName.toLowerCase() === itemName.toLowerCase())) return res.status(400).json({ message: 'This item is not required by the campaign' });
    const donation = await Donation.create({ campaignId, donorId: req.user._id, itemName, quantity: Number(quantity) });
    res.status(201).json(await donation.populate([{ path: 'campaignId', select: 'title location' }, { path: 'donorId', select: 'name email location' }]));
  } catch (error) { next(error); }
});

router.get('/my', protect, authorize('donor'), async (req, res, next) => {
  try {
    const donations = await Donation.find({ donorId: req.user._id }).populate('campaignId', 'title location image').sort({ createdAt: -1 });
    res.json(donations);
  } catch (error) { next(error); }
});

router.get('/campaign/:campaignId', protect, authorize('ngo'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.campaignId)) return res.status(400).json({ message: 'Invalid campaign ID' });
    const campaign = await Campaign.findOne({ _id: req.params.campaignId, ngoId: req.user._id });
    if (!campaign) return res.status(404).json({ message: 'Campaign not found or unauthorized' });
    const donations = await Donation.find({ campaignId: campaign._id }).populate('donorId', 'name email phone location').sort({ createdAt: -1 });
    res.json(donations);
  } catch (error) { next(error); }
});

router.patch('/:id/status', protect, authorize('ngo'), async (req, res, next) => {
  try {
    const { status, ngoNote } = req.body;
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid donation ID' });
    if (!['accepted', 'rejected', 'received'].includes(status)) return res.status(400).json({ message: 'Invalid status' });
    const donation = await Donation.findById(req.params.id).populate('campaignId');
    if (!donation) return res.status(404).json({ message: 'Donation not found' });
    if (String(donation.campaignId.ngoId) !== String(req.user._id)) return res.status(403).json({ message: 'Only the owning NGO can update this donation' });
    if (donation.status === 'received') return res.status(409).json({ message: 'Donation is already confirmed received' });
    if (donation.status === 'rejected' && status !== 'rejected') return res.status(409).json({ message: 'Rejected donations cannot be changed' });
    donation.status = status;
    if (ngoNote !== undefined) donation.ngoNote = ngoNote;
    await donation.save();
    res.json(await donation.populate('donorId', 'name email phone location'));
  } catch (error) { next(error); }
});

module.exports = router;
