require('dotenv').config();
require('node:dns').setServers(['8.8.8.8', '8.8.4.4']);

const mongoose = require('mongoose');
const Campaign = require('../src/models/Campaign');

const demoCampaigns = [
  {
    title: 'Ahmedabad Winter Blanket Relief',
    location: 'Ahmedabad, Gujarat',
    description: 'Help provide warm blankets to families facing harsh winter conditions.',
    image: 'https://images.unsplash.com/photo-1434389677669-e08b4cac3105?auto=format&fit=crop&w=1200&q=85',
    requirements: [{ itemName: 'Blankets', quantity: 100 }]
  },
  {
    title: 'Surat Warm Jacket Drive',
    location: 'Surat, Gujarat',
    description: 'Collect warm jackets for children and families who need winter protection.',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=85',
    requirements: [{ itemName: 'Jackets', quantity: 80 }]
  },
  {
    title: 'Vadodara Sweater Support Campaign',
    location: 'Vadodara, Gujarat',
    description: 'Help children and vulnerable families stay warm with essential winter sweaters.',
    image: 'https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=1200&q=85',
    requirements: [{ itemName: 'Sweaters', quantity: 120 }]
  },
  {
    title: 'Junagadh Winter Essentials Drive',
    location: 'Junagadh, Gujarat',
    description: 'Provide warm socks to people in need during the winter season.',
    image: 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?auto=format&fit=crop&w=1200&q=85',
    requirements: [{ itemName: 'Socks', quantity: 150 }]
  }
];

async function seedDemoCampaigns() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required to seed demo campaigns');
  await mongoose.connect(process.env.MONGODB_URI);
  await Campaign.init();

  const startDate = new Date();
  startDate.setUTCHours(0, 0, 0, 0);
  const endDate = new Date(startDate);
  endDate.setUTCDate(endDate.getUTCDate() + 90);

  for (const campaign of demoCampaigns) {
    const match = { title: campaign.title, location: campaign.location, isDemo: true };
    if (await Campaign.exists(match)) {
      console.log(`Already seeded: ${campaign.title}`);
      continue;
    }

    try {
      await Campaign.create({
        ...campaign,
        isDemo: true,
        startDate,
        endDate,
        status: 'active'
      });
      console.log(`Created: ${campaign.title}`);
    } catch (error) {
      if (error.code === 11000 && await Campaign.exists(match)) {
        console.log(`Already seeded: ${campaign.title}`);
        continue;
      }
      throw error;
    }
  }
}

seedDemoCampaigns()
  .catch(error => {
    const safeMessage = String(error.message || error).replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '<redacted MongoDB URI>');
    console.error('Demo campaign seed failed:', safeMessage);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
