import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Card } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/ui/states";
import { predictiveEngine, type ComputedAnomaly, type ComputedTrendWarning, type ComputedRiskAssessment } from "../engine/predictive-engine";
import { AnomalyChart } from "../components/engine/AnomalyChart";
import { cn, timeAgo } from "../lib/utils";
import { TrendingUp, AlertTriangle, Gauge, Eye, Download, Activity } from "lucide-react";
import { useToast } from "../components/ui/toast";
import { useVehicle } from "../engine/vehicle-context";

function RiskGauge({ score }: { score: number }) {
  const color = score >= 70 ? "#EF4444" : score >= 40 ? "#F59E0B" : "#22C55E";
  const circumference = 2 * Math.PI * 36;
  const offset = circumference * (1 - score / 100);
  return (
    <motion.svg
      width="48" height="48" viewBox="0 0 96 96"
      className="shrink-0"
      initial={{ rotate: -90 }}
      animate={{ rotate: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" as const }}
    >
      <circle cx="48" cy="48" r="36" fill="none" stroke="#1E2432" strokeWidth="6" />
      <motion.circle
        cx="48" cy="48" r="36" fill="none" stroke={color} strokeWidth="6"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: offset }}
        transition={{ duration: 1, ease: "easeOut" as const, delay: 0.2 }}
        strokeLinecap="round"
        transform="rotate(-90 48 48)"
      />
      <motion.text
        x="48" y="48" textAnchor="middle" dominantBaseline="central"
        fill="#F1F5F9" fontSize="14" fontWeight="bold" fontFamily="JetBrains Mono"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
      >
        {score}
      </motion.text>
    </motion.svg>
  );
}

export default function PredictivePage() {
  const { addToast } = useToast();
  const [anomalies, setAnomalies] = useState<ComputedAnomaly[]>([]);
  const [trends, setTrends] = useState<ComputedTrendWarning[]>([]);
  const [risks, setRisks] = useState<ComputedRiskAssessment[]>([]);
  const [forecastSignal, setForecastSignal] = useState("");
  const [forecastData, setForecastData] = useState<any[]>([]);

  const { currentVehicle } = useVehicle();

  useEffect(() => {
    predictiveEngine.setVehicleId(currentVehicle.id);
    const cleanupPredictive = predictiveEngine.init();
    const interval = setInterval(() => {
      setAnomalies(predictiveEngine.getAnomalies());
      setTrends(predictiveEngine.getTrendWarnings());
      setRisks(predictiveEngine.getRiskAssessments());
      if (forecastSignal) {
        setForecastData(predictiveEngine.getForecastData(forecastSignal));
      }
    }, 1000);
    return () => { clearInterval(interval); cleanupPredictive(); };
  }, [forecastSignal, currentVehicle.id]);

  const openTrend = useCallback((name: string) => {
    setForecastSignal(name);
    setForecastData(predictiveEngine.getForecastData(name));
    addToast(`Opening trend analysis for ${name}`, "info");
  }, [addToast]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-text-primary">Predictive Maintenance</h1>
          <p className="text-sm text-text-muted mt-0.5">
            {anomalies.length} anomalies · {trends.length} trend changes · {risks.length} components at risk
          </p>
        </div>
        <Button variant="ghost" size="sm"><Download size={14} /> Export Report</Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <AlertTriangle size={14} className="text-warning" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Anomalies</h2>
            </div>
            {anomalies.length === 0 ? (
              <EmptyState icon={<Activity size={16} />} title="No anomalies" description="All signals operating within expected ranges." />
            ) : (
              <div className="space-y-3">
                {anomalies.map((a, i) => (
                  <motion.div key={a.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06 }} className="bg-surface rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-text-primary">{a.signalName}</span>
                      <Badge severity={a.severity}>{a.severity}</Badge>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-mono text-text-secondary">
                      <span className="text-text-primary font-bold">{a.currentValue}</span>
                      <span className="text-text-muted">vs baseline</span>
                      <span>{a.baselineValue}</span>
                      <span className={cn("font-bold", a.deviation > 0 ? "text-error" : "text-success")}>
                        {a.deviation > 0 ? "+" : ""}{a.deviation.toFixed(1)}%
                      </span>
                    </div>
                    <p className="text-[10px] text-text-muted mt-1">Detected {timeAgo(a.firstDetected)}</p>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp size={14} className="text-accent" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Trend Warnings</h2>
            </div>
            {trends.length === 0 ? (
              <EmptyState icon={<TrendingUp size={16} />} title="No trends" description="All signal trends within normal parameters." />
            ) : (
              <div className="space-y-3">
                {trends.map((tw, i) => (
                  <motion.div key={tw.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.06 }} className="bg-surface rounded-lg p-3">
                    <div className="flex items-center justify-between mb-1">
                      <Badge severity={tw.severity}>{tw.severity}</Badge>
                      <span className={cn("text-[10px] font-mono font-bold", tw.changePercent > 0 ? "text-error" : "text-success")}>
                        {tw.changePercent > 0 ? "+" : ""}{tw.changePercent}%
                      </span>
                    </div>
                    <p className="text-xs text-text-secondary mt-1">{tw.message}</p>
                    <div className="flex gap-1.5 mt-2">
                      <Button size="sm" variant="ghost" onClick={() => openTrend(tw.signalName)}>
                        <Eye size={10} /> View Trend
                      </Button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card>
            <div className="flex items-center gap-2 mb-3">
              <Gauge size={14} className="text-error" />
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted">Risk Assessment</h2>
            </div>
            {risks.length === 0 ? (
              <EmptyState icon={<Gauge size={16} />} title="All components nominal" description="No components currently at elevated risk." />
            ) : (
              <div className="space-y-3">
                {risks.map((r, i) => (
                  <motion.div key={r.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.06 }} className="bg-surface rounded-lg p-3 flex items-center gap-3">
                    <RiskGauge score={r.riskScore} />
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-text-primary">{r.component}</p>
                      <p className="text-[10px] text-text-muted">{r.estimatedRemaining} remaining</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </Card>
        </motion.div>
      </div>

      {forecastSignal && forecastData.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <AnomalyChart data={forecastData} />
        </motion.div>
      )}
    </motion.div>
  );
}
