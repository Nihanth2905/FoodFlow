import FoodItem from '../models/FoodItem.js';

function totals(consumed, wasted) {
  const completed = consumed + wasted;
  const wastePercentage = completed ? Number((100 * wasted / completed).toFixed(2)) : 0;
  return { consumed, wasted, completed, wastePercentage };
}

export async function analytics(_req, res) {
  const groups = await FoodItem.aggregate([
    { $match: { status: { $in: ['consumed', 'wasted'] } } },
    { $group: {
      _id: '$category',
      consumed: { $sum: { $cond: [{ $eq: ['$status', 'consumed'] }, 1, 0] } },
      wasted: { $sum: { $cond: [{ $eq: ['$status', 'wasted'] }, 1, 0] } },
    } },
    { $sort: { wasted: -1, _id: 1 } },
  ]);
  let consumed = 0;
  let wasted = 0;
  const categories = groups.map(group => {
    consumed += group.consumed;
    wasted += group.wasted;
    return { category: group._id, ...totals(group.consumed, group.wasted) };
  });
  res.json({ ...totals(consumed, wasted), categories });
}
