export const VOLUNTEER_BADGES = [
  {
    id: 'rising-helper',
    label: 'Rising Helper',
    threshold: 1,
    shape: 'hexagon',
    palette: 'emerald',
    icon: 'leaf',
    description: 'Completed 1+ food rescue delivery',
  },
  {
    id: 'verified-rescuer',
    label: 'Verified Food Rescuer',
    threshold: 3,
    shape: 'shield',
    palette: 'royal',
    icon: 'shield',
    description: 'Completed 3+ food rescue deliveries',
  },
  {
    id: 'community-champion',
    label: 'Community Champion',
    threshold: 10,
    shape: 'shield',
    palette: 'purple',
    icon: 'crown',
    description: 'Completed 10+ food rescue deliveries',
  },
];

export const DONOR_BADGES = [
  {
    id: 'first-step-donor',
    label: 'First Step Donor',
    threshold: 1,
    shape: 'hexagon',
    palette: 'emerald',
    icon: 'leaf',
    description: 'Completed 1+ surplus food donation',
  },
  {
    id: 'zero-waste-partner',
    label: 'Zero Waste Partner',
    threshold: 3,
    shape: 'shield',
    palette: 'teal',
    icon: 'heart',
    description: 'Completed 3+ surplus food donations',
  },
  {
    id: 'community-hero',
    label: 'Community Hero',
    threshold: 10,
    shape: 'shield',
    palette: 'orange',
    icon: 'trophy',
    description: 'Completed 10+ surplus food donations',
  },
];

export const getRoleBadges = (role) => (role === 'donor' ? DONOR_BADGES : VOLUNTEER_BADGES);

export const getHighestBadge = (role, completedCount) => {
  const list = getRoleBadges(role);
  const unlocked = list.filter((b) => completedCount >= b.threshold);
  return unlocked.length > 0 ? unlocked[unlocked.length - 1] : null;
};
