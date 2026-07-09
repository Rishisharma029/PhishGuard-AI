import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { getMockAnalyticsStats } from '@/services/mockApi';
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Feedback';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip as RechartsTooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell, Legend 
} from 'recharts';
import { BarChart3, AlertTriangle, Globe } from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const { data: analytics, isLoading, error } = useQuery({
    queryKey: ['analyticsStats'],
    queryFn: getMockAnalyticsStats,
  });

  if (isLoading) {
    return (
      <div className="flex grow items-center justify-center min-h-[400px]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-10 w-10 text-danger mx-auto mb-4" />
        <h3 className="text-base font-bold text-slate-200">Failed to load analytics metrics</h3>
      </div>
    );
  }

  const COLORS = ['#F87171', '#FBBF24', '#2563EB', '#4ADE80']; // Matched to design system palette

  return (
    <div className="flex flex-col gap-6 select-none max-w-6xl mx-auto w-full animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-primary" /> Threat Intelligence Analytics
        </h2>
        <p className="text-xs text-slate-400">Deep analysis of brand campaigns, registrar risk distribution, and SSL certificate trust factors.</p>
      </div>

      {/* Monthly Scans Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Historical Scan Verification Trends</CardTitle>
          <CardDescription>Comparison of clean (safe) hosts vs blocked phishing campaigns over the past 6 months</CardDescription>
        </CardHeader>
        <CardBody>
          <div className="h-[280px] w-full text-xs font-semibold">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={analytics.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#475569" tickLine={false} />
                <YAxis stroke="#475569" tickLine={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc' }}
                />
                <Legend />
                <Line type="monotone" dataKey="safe" stroke="#4ADE80" strokeWidth={2.5} name="Safe Domains" activeDot={{ r: 6 }} />
                <Line type="monotone" dataKey="phishing" stroke="#F87171" strokeWidth={2.5} name="Phishing Blocked" activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardBody>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Targeted Brands */}
        <Card>
          <CardHeader>
            <CardTitle>Impersonated Corporate Brands</CardTitle>
            <CardDescription>Global corporate names most frequently copied in phishing scripts</CardDescription>
          </CardHeader>
          <CardBody>
            <div className="h-[260px] w-full text-xs font-semibold">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.topTargetedBrands} layout="vertical">
                  <XAxis type="number" stroke="#475569" tickLine={false} />
                  <YAxis dataKey="name" type="category" stroke="#475569" width={75} tickLine={false} />
                  <RechartsTooltip 
                    contentStyle={{ backgroundColor: '#111827', borderColor: '#1e293b', borderRadius: '12px', color: '#f8fafc' }}
                  />
                  <Bar dataKey="count" fill="#2563EB" name="Phishing Detections" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>

        {/* SSL Status Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>SSL/TLS Encryption Distribution</CardTitle>
            <CardDescription>Encryption trust configurations used on malicious phishing landing pages</CardDescription>
          </CardHeader>
          <CardBody className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="h-[200px] w-[200px] text-xs font-semibold relative shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.sslStatusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {analytics.sslStatusDistribution.map((_, index) => (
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
            <div className="flex flex-col gap-2.5 w-full text-xs font-bold text-slate-300 select-none">
              {analytics.sslStatusDistribution.map((entry, index) => (
                <div key={entry.name} className="flex justify-between items-center py-1.5 border-b border-slate-800">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index] }} />
                    <span className="truncate max-w-[150px] sm:max-w-xs">{entry.name}</span>
                  </span>
                  <span className="text-slate-200">{entry.value}%</span>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Registrars for Phishing */}
        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>High-Risk Domain Registrars</CardTitle>
              <CardDescription>Domain registrars hosting the largest density of threat sites</CardDescription>
            </CardHeader>
            <CardBody className="p-4">
              <div className="overflow-x-auto no-scrollbar rounded-table border border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/60 select-none">
                      <th className="px-6 py-3.5">REGISTRAR NAME</th>
                      <th className="px-6 py-3.5">DOMAINS DETECTED</th>
                      <th className="px-6 py-3.5 text-right">RISK RATIO</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {analytics.topPhishingRegistrars.map((reg, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/30 transition-all font-semibold">
                        <td className="px-6 py-4 text-slate-200 font-bold">{reg.name}</td>
                        <td className="px-6 py-4">{reg.count}</td>
                        <td className="px-6 py-4 text-right">
                          <span className="inline-flex items-center text-xs font-bold text-danger-text bg-danger-bg px-2.5 py-0.5 rounded-badge border border-danger-border">
                            {reg.percentage}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </div>

        {/* Geographic origins table */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-4.5 w-4.5 text-slate-500" /> Server Hosting Origins
              </CardTitle>
              <CardDescription>Physical hosting locations for malicious servers</CardDescription>
            </CardHeader>
            <CardBody className="p-4">
              <div className="overflow-x-auto no-scrollbar rounded-table border border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/60 select-none">
                      <th className="px-6 py-3.5">COUNTRY</th>
                      <th className="px-6 py-3.5 text-right">IP DETECTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {analytics.geographicThreatDistribution.map((geo, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/30 transition-all font-semibold">
                        <td className="px-6 py-4 text-slate-200 font-bold flex items-center gap-2 select-all">
                          <span className="text-slate-500 font-black"># {idx+1}</span>
                          {geo.country}
                        </td>
                        <td className="px-6 py-4 text-right text-slate-400 font-bold">{geo.count.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};
export default AnalyticsPage;
