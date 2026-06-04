import Razorpay from "razorpay";

const PLAN_PRICES = {
  exam_pass:    6900,
  smart:        9900,
  rank_booster: 14900,
  dominator:    19900
};

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  try {
    const plan = req.body?.plan || req.query?.plan;
    const amount = PLAN_PRICES[plan];

    if (!amount) {
      return res.status(400).json({ error: 'Invalid plan. Use: exam_pass, smart, rank_booster, dominator' });
    }

    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: "ln_" + plan + "_" + Date.now(),
      notes: { plan }
    });

    res.status(200).json(order);
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: err.message });
  }
}
