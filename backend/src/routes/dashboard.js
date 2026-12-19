const express = require('express');
const Campaign = require('../models/Campaign');
const Donation = require('../models/Donation');
const VolunteerTask = require('../models/VolunteerTask');
const { protect } = require('../middleware/auth');
const { getImageUrl } = require('../config/s3');
const router = express.Router();

router.get('/ngo', protect, async (req, res, next) => {
  try {
    if (req.user.role !== 'ngo') return res.status(403).json({ message: 'NGO access required' });
    const campaigns = await Campaign.find({ ngoId: req.user._id }).sort({ createdAt: -1 });
    const campaignIds = campaigns.map(c => c._id);
    const [donations, tasks] = await Promise.all([
      Donation.find({ campaignId: { $in: campaignIds } }).populate('donorId', 'name email'),
      VolunteerTask.find({ campaignId: { $in: campaignIds } })
    ]);
    const received = donations.filter(d => d.status === 'received');
    const serialized = campaigns.map(c => {
      const item = c.toObject(); item.image = getImageUrl(item.image); return item;
    });
    res.json({
      campaigns: serialized,
      donations,
      tasks,
      stats: {
        campaigns: campaigns.length,
        pendingDonations: donations.filter(d => d.status === 'pending').length,
        receivedItems: received.reduce((sum, d) => sum + d.quantity, 0),
        completedTasks: tasks.filter(t => t.status === 'completed').length
      }
    });
  } catch (error) { next(error); }
});

router.get('/donor', protect, async (req, res, next) => {
  try {
    if (req.user.role !== 'donor') return res.status(403).json({ message: 'Donor access required' });
    const [donations, campaigns] = await Promise.all([
      Donation.find({ donorId: req.user._id }).populate('campaignId', 'title location image'),
      Campaign.find({ status: 'active' }).populate('ngoId', 'name').sort({ createdAt: -1 }).limit(6)
    ]);
    res.json({ donations, campaigns: campaigns.map(c => { const x = c.toObject(); x.image = getImageUrl(x.image); return x; }),
      stats: { pledges: donations.length, received: donations.filter(d => d.status === 'received').length, pledgedItems: donations.reduce((s,d) => s+d.quantity, 0) } });
  } catch (error) { next(error); }
});

router.get('/volunteer', protect, async (req, res, next) => {
  try {
    if (req.user.role !== 'volunteer') return res.status(403).json({ message: 'Volunteer access required' });
    const [available, assigned] = await Promise.all([
      VolunteerTask.find({ status: 'available', volunteerId: null }).populate('campaignId', 'title location').sort({ createdAt: -1 }),
      VolunteerTask.find({ volunteerId: req.user._id }).populate('campaignId', 'title location').sort({ createdAt: -1 })
    ]);
    res.json({ available, assigned, stats: { available: available.length, claimed: assigned.filter(t => t.status === 'claimed').length, inProgress: assigned.filter(t => t.status === 'in_progress').length, completed: assigned.filter(t => t.status === 'completed').length } });
  } catch (error) { next(error); }
});

module.exports = router;
