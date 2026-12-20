const express = require('express');
const mongoose = require('mongoose');
const Campaign = require('../models/Campaign');
const Donation = require('../models/Donation');
const VolunteerTask = require('../models/VolunteerTask');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { uploadImage, deleteImage, getImageUrl } = require('../config/s3');
const router = express.Router();

async function serializeCampaign(campaign) {
  const donations = await Donation.find({ campaignId: campaign._id, status: 'received' });
  const received = donations.reduce((map, d) => { map[d.itemName] = (map[d.itemName] || 0) + d.quantity; return map; }, {});
  const plain = campaign.toObject();
  plain.image = getImageUrl(plain.image);
  plain.ngo = plain.ngoId ? { id: plain.ngoId._id, name: plain.ngoId.name, location: plain.ngoId.location } : null;
  plain.received = received;
  return plain;
}

router.get('/', async (req, res, next) => {
  try {
    const { search, location, item, status = 'active' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (location) filter.location = new RegExp(location, 'i');
    if (search) filter.title = new RegExp(search, 'i');
    if (item) filter['requirements.itemName'] = new RegExp(`^${item}$`, 'i');
    const campaigns = await Campaign.find(filter).populate('ngoId', 'name location').sort({ createdAt: -1 });
    res.json(await Promise.all(campaigns.map(serializeCampaign)));
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid campaign ID' });
    const campaign = await Campaign.findById(req.params.id).populate('ngoId', 'name location');
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });
    res.json(await serializeCampaign(campaign));
  } catch (error) { next(error); }
});

router.post('/', protect, authorize('ngo'), upload.single('image'), async (req, res, next) => {
  try {
    let requirements = req.body.requirements;
    if (typeof requirements === 'string') requirements = JSON.parse(requirements);
    if (!req.body.title || !req.body.description || !req.body.location || !req.body.startDate || !req.body.endDate || !Array.isArray(requirements) || !requirements.length) {
      return res.status(400).json({ message: 'Campaign fields and at least one item requirement are required' });
    }
    if (new Date(req.body.endDate) < new Date(req.body.startDate)) return res.status(400).json({ message: 'End date cannot be before start date' });
    const image = req.file ? await uploadImage(req.file, 'campaigns') : '';
    const campaign = await Campaign.create({ ...req.body, isDemo: false, ngoId: req.user._id, requirements, image });
    res.status(201).json(await serializeCampaign(await campaign.populate('ngoId', 'name location')));
  } catch (error) { next(error); }
});

router.put('/:id', protect, authorize('ngo'), upload.single('image'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid campaign ID' });
    const campaign = await Campaign.findOne({ _id: req.params.id, ngoId: req.user._id });
    if (!campaign) return res.status(404).json({ message: 'Campaign not found or unauthorized' });
    if (req.file) { await deleteImage(campaign.image); campaign.image = await uploadImage(req.file, 'campaigns') || ''; }
    for (const key of ['title', 'description', 'location', 'startDate', 'endDate', 'status']) if (req.body[key] !== undefined) campaign[key] = req.body[key];
    if (req.body.requirements) campaign.requirements = typeof req.body.requirements === 'string' ? JSON.parse(req.body.requirements) : req.body.requirements;
    await campaign.save();
    res.json(await serializeCampaign(await campaign.populate('ngoId', 'name location')));
  } catch (error) { next(error); }
});

router.delete('/:id', protect, authorize('ngo'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid campaign ID' });
    const campaign = await Campaign.findOneAndDelete({ _id: req.params.id, ngoId: req.user._id });
    if (!campaign) return res.status(404).json({ message: 'Campaign not found or unauthorized' });
    await Donation.deleteMany({ campaignId: campaign._id });
    await VolunteerTask.deleteMany({ campaignId: campaign._id });
    await deleteImage(campaign.image);
    res.json({ message: 'Campaign deleted' });
  } catch (error) { next(error); }
});

module.exports = router;
