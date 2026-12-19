const express = require('express');
const mongoose = require('mongoose');
const VolunteerTask = require('../models/VolunteerTask');
const Campaign = require('../models/Campaign');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

router.post('/', protect, authorize('ngo'), async (req, res, next) => {
  try {
    const { campaignId, description, location } = req.body;
    if (!mongoose.isValidObjectId(campaignId) || !description || !location) return res.status(400).json({ message: 'Campaign, description and location are required' });
    const campaign = await Campaign.findOne({ _id: campaignId, ngoId: req.user._id });
    if (!campaign) return res.status(404).json({ message: 'Campaign not found or unauthorized' });
    const task = await VolunteerTask.create({ campaignId, description, location });
    res.status(201).json(await task.populate('campaignId', 'title location'));
  } catch (error) { next(error); }
});

router.get('/', protect, async (req, res, next) => {
  try {
    let filter = {};
    if (req.user.role === 'volunteer') filter = req.query.mine === 'true' ? { volunteerId: req.user._id } : { $or: [{ status: 'available' }, { volunteerId: req.user._id }] };
    if (req.user.role === 'ngo') {
      const campaigns = await Campaign.find({ ngoId: req.user._id }).select('_id');
      filter.campaignId = { $in: campaigns.map(c => c._id) };
    }
    const tasks = await VolunteerTask.find(filter).populate('campaignId', 'title location').populate('volunteerId', 'name email').sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) { next(error); }
});

router.post('/:id/claim', protect, authorize('volunteer'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID' });
    const task = await VolunteerTask.findOneAndUpdate(
      { _id: req.params.id, status: 'available', volunteerId: null },
      { $set: { volunteerId: req.user._id, status: 'claimed' } },
      { new: true }
    ).populate('campaignId', 'title location');
    if (!task) return res.status(409).json({ message: 'This task is no longer available' });
    res.json(task);
  } catch (error) { next(error); }
});

router.patch('/:id/status', protect, authorize('volunteer'), async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['in_progress', 'completed'].includes(status)) return res.status(400).json({ message: 'Status must be in_progress or completed' });
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task ID' });
    const task = await VolunteerTask.findOne({ _id: req.params.id, volunteerId: req.user._id });
    if (!task) return res.status(404).json({ message: 'Task not found or not assigned to you' });
    if (task.status === 'completed') return res.status(409).json({ message: 'Task is already completed' });
    if (status === 'completed' && task.status !== 'in_progress') return res.status(409).json({ message: 'Move the task to in progress before completing it' });
    task.status = status;
    await task.save();
    res.json(await task.populate('campaignId', 'title location'));
  } catch (error) { next(error); }
});

module.exports = router;
