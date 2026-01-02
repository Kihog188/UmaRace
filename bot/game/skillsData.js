// Available skills that Uma can learn
const SKILLS = {
  'Winter Girl': {
    name: 'Winter Girl',
    description: 'Tăng 10% Speed khi đua',
    cost: 500,
    bonus: { speed: 0.1 }
  },
  'Ace Tactician': {
    name: 'Ace Tactician',
    description: 'Tăng 15% Wisdom',
    cost: 600,
    bonus: { wisdom: 0.15 }
  },
  'Steel Heart': {
    name: 'Steel Heart',
    description: 'Tăng 12% Guts và Stamina',
    cost: 700,
    bonus: { guts: 0.12, stamina: 0.12 }
  },
  'Sprint Master': {
    name: 'Sprint Master',
    description: 'Tăng 20% Power trong race ngắn',
    cost: 800,
    bonus: { power: 0.2 }
  },
  'Endurance Pro': {
    name: 'Endurance Pro',
    description: 'Tăng 18% Stamina',
    cost: 750,
    bonus: { stamina: 0.18 }
  }
};

const ITEMS = {
  'energy_drink': {
    name: '⚡ Energy Drink',
    description: 'Bỏ qua cooldown training 1 lần',
    cost: 100,
    type: 'consumable'
  },
  'training_weights': {
    name: '🏋️ Training Weights',
    description: 'Training tiếp theo +50% bonus',
    cost: 200,
    type: 'consumable'
  },
  'lucky_charm': {
    name: '🍀 Lucky Charm',
    description: 'Giảm 50% tỉ lệ bị thương',
    cost: 300,
    type: 'permanent'
  },
  'golden_horseshoe': {
    name: '🔱 Golden Horseshoe',
    description: 'Tăng 5% tất cả stats',
    cost: 1000,
    type: 'permanent'
  }
};

module.exports = { SKILLS, ITEMS };
