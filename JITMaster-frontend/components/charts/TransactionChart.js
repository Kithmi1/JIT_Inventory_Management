import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function TransactionChart({ data = [] }) {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const chartData = data.reduce((acc, item) => {
    const key = `${months[item._id.month - 1]} ${item._id.year}`;
    const existing = acc.find((d) => d.name === key);
    if (existing) {
      existing[item._id.type === 'stock-in' ? 'stockIn' : 'stockOut'] = item.totalQty;
    } else {
      acc.push({
        name: key,
        stockIn: item._id.type === 'stock-in' ? item.totalQty : 0,
        stockOut: item._id.type === 'stock-out' ? item.totalQty : 0,
      });
    }
    return acc;
  }, []);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
        <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#94a3b8" />
        <YAxis tick={{ fontSize: 12 }} stroke="#94a3b8" />
        <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0' }} />
        <Legend />
        <Bar dataKey="stockIn" name="Stock In" fill="#22c55e" radius={[4, 4, 0, 0]} />
        <Bar dataKey="stockOut" name="Stock Out" fill="#ef4444" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
