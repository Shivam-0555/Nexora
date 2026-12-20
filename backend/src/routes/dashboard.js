const express = require('express');
const Campaign = require('../models/Campaign');
const Donation = require('../models/Donation');
const VolunteerTask = require('../models/VolunteerTask');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { getImageUrl } = require('../config/s3');
const router = express.Router();

function normalizeLocation(value = '') {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function locationsMatch(left, right) {
  const a = normalizeLocation(left);
  const b = normalizeLocation(right);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) return true;
  const aParts = new Set(a.split(' ').filter(Boolean));
  return b.split(' ').some(part => part.length > 2 && aParts.has(part));
}

async function nearbyUsers(location, roles) {
  if (!location) return [];
  const users = await User.find({
    role: { $in: roles },
    location: { $nin: ['', null] }
  }).select('name role location profileImage').limit(100);
  return users
    .filter(user => locationsMatch(location, user.location))
    .slice(0, 8)
    .map(user => ({
      id: user._id,
      name: user.name,
      role: user.role,
      location: user.location
    }));
}

router.get('/ngo', protect, async (req, res, next) => {
  try {
    if (req.user.role !== 'ngo') return res.status(403).json({ message: 'NGO access required' });
    const campaigns = await Campaign.find({ ngoId: req.user._id }).sort({ createdAt: -1 });
    const campaignIds = campaigns.map(c => c._id);
    const [donations, tasks] = await Promise.all([
      Donation.find({ campaignId: { $in: campaignIds } }).populate('donorId', 'name email'),
      VolunteerTask.find({ campaignId: { $in: campaignIds } })
    ]);
    const [nearbyDonors, nearbyVolunteers] = await Promise.all([
      nearbyUsers(req.user.location, ['donor']),
      nearbyUsers(req.user.location, ['volunteer'])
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
      },
      nearbyDonors,
      nearbyVolunteers
    });
  } catch (error) { next(error); }
});

router.get('/donor', protect, async (req, res, next) => {
  try {
    if (req.user.role !== 'donor') return res.status(403).json({ message: 'Donor access required' });
    const [donations, campaigns, nearbyNGOs, nearbyVolunteers] = await Promise.all([
      Donation.find({ donorId: req.user._id }).populate('campaignId', 'title location image'),
      Campaign.find({ status: 'active' }).populate('ngoId', 'name location').sort({ createdAt: -1 }).limit(30),
      nearbyUsers(req.user.location, ['ngo']),
      nearbyUsers(req.user.location, ['volunteer'])
    ]);
    const serializedCampaigns = campaigns
      .map(c => { const x = c.toObject(); x.image = getImageUrl(x.image); return x; })
      .sort((a, b) => Number(locationsMatch(req.user.location, b.location)) - Number(locationsMatch(req.user.location, a.location)));
    res.json({ donations, campaigns: serializedCampaigns.slice(0, 6), nearbyNGOs, nearbyVolunteers,
      stats: { pledges: donations.length, received: donations.filter(d => d.status === 'received').length, pledgedItems: donations.reduce((s,d) => s+d.quantity, 0) } });
  } catch (error) { next(error); }
});

router.get('/volunteer', protect, async (req, res, next) => {
  try {
    if (req.user.role !== 'volunteer') return res.status(403).json({ message: 'Volunteer access required' });
    const [available, assigned, nearbyNGOs, nearbyDonors] = await Promise.all([
      VolunteerTask.find({ status: 'available', volunteerId: null }).populate('campaignId', 'title location').sort({ createdAt: -1 }),
      VolunteerTask.find({ volunteerId: req.user._id }).populate('campaignId', 'title location').sort({ createdAt: -1 }),
      nearbyUsers(req.user.location, ['ngo']),
      nearbyUsers(req.user.location, ['donor'])
    ]);
    const sortedAvailable = [...available].sort((a, b) =>
      Number(locationsMatch(req.user.location, b.location)) - Number(locationsMatch(req.user.location, a.location)));
    res.json({ available: sortedAvailable, assigned, nearbyNGOs, nearbyDonors, stats: { available: available.length, claimed: assigned.filter(t => t.status === 'claimed').length, inProgress: assigned.filter(t => t.status === 'in_progress').length, completed: assigned.filter(t => t.status === 'completed').length } });
  } catch (error) { next(error); }
});

module.exports = router;
