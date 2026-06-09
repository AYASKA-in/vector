import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { Card } from "../ui/card";

export function AnomalyChart({ data }: { data: { time: number; actual: number; movingAvg: number; forecast: number }[] }) {
  if (data.length === 0) return null;
  return (
    <Card>
      <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">Signal Trend · Actual vs Predicted</h2>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <XAxis dataKey="time" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} width={40} />
            <Tooltip contentStyle={{ background: "#1A1F2B", border: "1px solid #2A3040", borderRadius: 8, fontSize: 12, color: "#F1F5F9" }} />
            <Line type="monotone" dataKey="actual" stroke="#3B82F6" strokeWidth={2} dot={false} name="Actual" />
            <Line type="monotone" dataKey="movingAvg" stroke="#22C55E" strokeWidth={1.5} strokeDasharray="4 2" dot={false} name="Moving Avg" />
            <Line type="monotone" dataKey="forecast" stroke="#F59E0B" strokeWidth={1.5} strokeDasharray="2 2" dot={false} name="Forecast" />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-4 mt-2 text-[10px] text-text-muted">
        <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-blue-500 rounded" /> Actual</span>
        <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-green-500 rounded" /> Moving Avg</span>
        <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-yellow-500 rounded" /> Forecast</span>
      </div>
    </Card>
  );
}
