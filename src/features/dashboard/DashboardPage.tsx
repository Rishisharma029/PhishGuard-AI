import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { getMockDashboardStats } from '@/services/mockApi';
import { useScannerStore } from '@/features/scanner/scannerStore';
import { StatCard } from '@/components/ui/StatCard';
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Input } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner } from '@/components/ui/Feedback';
import { 
  ShieldCheck, ShieldAlert, Activity, 
  Search, ArrowRight, TrendingUp, AlertTriangle
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, 
  Tooltip as RechartsTooltip, PieChart, Pie, Cell
} from 'recharts';
import toast from 'react-hot-toast';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [fastUrl, setFastUrl] = useState('');
  const startScan = useScannerStore((state) => state.startScan);

  // TanStack Query for metrics data caching
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: getMockDashboardStats,
  });

  const handleFastScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fastUrl) return;

    let sanitizedUrl = fastUrl.trim();
    if (!/^https?:\/\//i.test(sanitizedUrl)) {
      sanitizedUrl = 'https://' + sanitizedUrl;
    }

    toast.loading('Redirecting to analysis core...', { id: 'fast-scan' });
    navigate('/scanner');
    setTimeout(() => {
      startScan(sanitizedUrl);
      toast.dismiss('fast-scan');
    }, 300);
  };

  if (isLoading) {
    return (
      <div className="flex grow items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-10 w-10 text-danger mx-auto mb-4" />
        <h3 className="text-base font-bold text-slate-200">Failed to load dashboard metrics</h3>
      </div>
    );
  }

  // Chart styling colors
  const COLORS = ['#2563EB', '#06B6D4', '#FBBF24', '#F87171'];

  return (
    <div className="flex flex-col gap-6 select-none max-w-6xl mx-auto w-full animate-in fade-in duration-300">
      {/* ---------------- STAT CARDS ---------------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Audited Domains"
          value={stats.totalScans.toLocaleString()}
          icon={<Activity className="h-5 w-5" />}
          trend={{ value: 12.4, isPositive: true }}
          color="primary"
        />
        <StatCard
          title="Phishing Sites Blocked"
          value={stats.phishingDetected.toLocaleString()}
          icon={<ShieldAlert className="h-5 w-5" />}
          trend={{ value: 8.2, isPositive: true }}
          color="danger"
        />
        <StatCard
          title="Safe Domains Cleared"
          value={stats.safeDomains.toLocaleString()}
          icon={<ShieldCheck className="h-5 w-5" />}
          trend={{ value: 4.1, isPositive: false }}
          color="success"
        />
        <StatCard
          title="Average System Risk"
          value={`${stats.averageRiskScore.toFixed(1)}%`}
          icon={<TrendingUp className="h-5 w-5" />}
          trend={{ value: 1.2, isPositive: false, label: 'decrease' }}
          color="warning"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Line Chart & Real-Time Alerts */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Scan Volume Area Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Scan Frequency Volume</CardTitle>
              <CardDescription>Hour-by-hour scan completions vs detected phishing hosts</CardDescription>
            </CardHeader>
            <CardBody>
              <div className="h-[280px] w-full text-xs font-semibold">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={stats.hourlyScanVolume}>
                    <defs>
                      <linearGradient id="scansColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="phishColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F87171" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#F87171" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="time" stroke="#475569" tickLine={false} />
                    <YAxis stroke="#475569" tickLine={false} />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: '#111827', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc' }}
                    />
                    <Area type="monotone" dataKey="scans" stroke="#2563EB" strokeWidth={2.5} fillOpacity={1} fill="url(#scansColor)" name="Total Scans" />
                    <Area type="monotone" dataKey="phishing" stroke="#F87171" strokeWidth={2.5} fillOpacity={1} fill="url(#phishColor)" name="Phishing Sites" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardBody>
          </Card>

          {/* Recent Outbreak Alerts */}
          <Card>
            <CardHeader>
              <CardTitle>Live Outbreak Alert Feed</CardTitle>
              <CardDescription>Top security threat alerts flagged by neural scanners</CardDescription>
            </CardHeader>
            <CardBody className="p-4">
              <div className="overflow-x-auto no-scrollbar rounded-table border border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/60 select-none">
                      <th className="px-6 py-3.5">TARGET URL</th>
                      <th className="px-6 py-3.5">RISK SCORE</th>
                      <th className="px-6 py-3.5">SCANNED AT</th>
                      <th className="px-6 py-3.5 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {stats.recentAlerts.map((alert) => (
                      <tr key={alert.id} className="hover:bg-slate-900/40 transition-all font-semibold">
                        <td className="px-6 py-4 text-slate-200 font-bold truncate max-w-[200px] md:max-w-xs select-all">{alert.domain}</td>
                        <td className="px-6 py-4">
                          <Badge variant="danger" showDot>
                            Score: {alert.riskScore}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-slate-500">{new Date(alert.scannedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              navigate('/scanner');
                              // prefill the scanner
                              setTimeout(() => startScan(`https://${alert.domain}`), 200);
                            }}
                            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                          >
                            Inspect
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Right Column: Fast Scanner Input & Vector Distribution Pie Chart */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Quick Scanner Action Card */}
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="text-xs">Quick Inspection</CardTitle>
              <CardDescription>Scan suspicious domains directly from dashboard</CardDescription>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleFastScan} className="flex flex-col gap-4">
                <Input
                  placeholder="domain-to-evaluate.net"
                  value={fastUrl}
                  onChange={(e) => setFastUrl(e.target.value)}
                  leftIcon={<Search className="h-4.5 w-4.5" />}
                  required
                />
                <Button type="submit" className="w-full">
                  Run Diagnostic scan
                </Button>
              </form>
            </CardBody>
          </Card>

          {/* Threat Vector Distribution Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Threat Vectors</CardTitle>
              <CardDescription>Primary distribution channel for phishing URLs</CardDescription>
            </CardHeader>
            <CardBody className="flex flex-col items-center">
              <div className="h-[200px] w-full text-xs font-semibold relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.threatSourceDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {stats.threatSourceDistribution.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: '#111827', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Custom Legend */}
              <div className="flex flex-col gap-2.5 w-full mt-4 text-xs font-bold text-slate-300 select-none">
                {stats.threatSourceDistribution.map((entry, index) => (
                  <div key={entry.name} className="flex justify-between items-center py-1 border-b border-slate-800">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[index] }} />
                      {entry.name}
                    </span>
                    <span className="text-slate-200">{entry.value}%</span>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};
export default DashboardPage;
