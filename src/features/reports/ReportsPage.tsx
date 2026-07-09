import React, { useState } from 'react';
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Select } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { FileText, Download, Calendar, Settings } from 'lucide-react';
import toast from 'react-hot-toast';

interface GeneratedReport {
  id: string;
  name: string;
  scope: string;
  format: 'PDF' | 'CSV';
  generatedAt: string;
  size: string;
}

export const ReportsPage: React.FC = () => {
  const [scope, setScope] = useState('all');
  const [dateRange, setDateRange] = useState('7d');
  const [format, setFormat] = useState('PDF');
  const [isExporting, setIsExporting] = useState(false);

  const [reportsList, setReportsList] = useState<GeneratedReport[]>([
    { id: 'rep-1', name: 'Q2_Threat_Summary_Report', scope: 'High Risk (Danger)', format: 'PDF', generatedAt: new Date(Date.now() - 3600000 * 4).toISOString(), size: '2.4 MB' },
    { id: 'rep-2', name: 'Global_Whitelisted_Domains', scope: 'Safe Only', format: 'CSV', generatedAt: new Date(Date.now() - 3600000 * 26).toISOString(), size: '342 KB' },
    { id: 'rep-3', name: 'Incident_Audit_Log_Full', scope: 'All Scans', format: 'PDF', generatedAt: new Date(Date.now() - 3600000 * 96).toISOString(), size: '4.8 MB' },
  ]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsExporting(true);

    // Simulate PDF compile latency
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const scopeLabels: Record<string, string> = {
      all: 'All Scans',
      high: 'High Risk Only',
      safe: 'Safe Only',
    };

    const newReport: GeneratedReport = {
      id: 'rep-' + Math.random().toString(36).substring(7),
      name: `PhishGuard_${scopeLabels[scope].replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}`,
      scope: scopeLabels[scope],
      format: format as 'PDF' | 'CSV',
      generatedAt: new Date().toISOString(),
      size: format === 'PDF' ? `${(Math.random() * 3 + 1).toFixed(1)} MB` : `${Math.floor(Math.random() * 200 + 50)} KB`,
    };

    setReportsList([newReport, ...reportsList]);
    setIsExporting(false);
    toast.success(`${format} Report compiled successfully!`, {
      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
    });
  };

  const handleDownload = (name: string, formatStr: string) => {
    toast.success(`Downloading ${name}.${formatStr.toLowerCase()}`, {
      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
    });
  };

  return (
    <div className="flex flex-col gap-6 select-none max-w-6xl mx-auto w-full animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2">
          <FileText className="h-6 w-6 text-primary" /> Incident Compliance Reports
        </h2>
        <p className="text-xs text-slate-400">Compile and export structured threat vectors for compliance auditing and corporate reviews.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Report configuration */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Compile Incident Report</CardTitle>
              <CardDescription>Select filters and target export format</CardDescription>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleGenerate} className="flex flex-col gap-4">
                <Select
                  label="Scan Data Scope"
                  options={[
                    { label: 'All Scans (Safe + Impersonations)', value: 'all' },
                    { label: 'High Risk / Phishing Targets Only', value: 'high' },
                    { label: 'Clean / Safe Whitelisted Domains Only', value: 'safe' },
                  ]}
                  value={scope}
                  onChange={(e) => setScope(e.target.value)}
                />

                <Select
                  label="Evaluation Period"
                  options={[
                    { label: 'Last 24 Hours', value: '24h' },
                    { label: 'Last 7 Days', value: '7d' },
                    { label: 'Last 30 Days', value: '30d' },
                    { label: 'All Time Logs', value: 'all' },
                  ]}
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                />

                <Select
                  label="Export Format"
                  options={[
                    { label: 'Adobe PDF Document (.pdf)', value: 'PDF' },
                    { label: 'Raw Tabular CSV Data (.csv)', value: 'CSV' },
                  ]}
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                />

                <Button
                  type="submit"
                  className="w-full mt-2"
                  isLoading={isExporting}
                  leftIcon={<Settings className="h-4 w-4" />}
                >
                  Compile Compliance Document
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        {/* Right Column: List of generated reports */}
        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <CardTitle>Available Compliance Downloads</CardTitle>
              <CardDescription>Click download icon to save compiled reports</CardDescription>
            </CardHeader>
            <CardBody className="p-4">
              <div className="overflow-x-auto no-scrollbar rounded-table border border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/60 select-none">
                      <th className="px-6 py-3.5">REPORT NAME</th>
                      <th className="px-6 py-3.5">FORMAT</th>
                      <th className="px-6 py-3.5">SCOPE</th>
                      <th className="px-6 py-3.5 text-right font-bold">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {reportsList.map((rep) => (
                      <tr key={rep.id} className="hover:bg-slate-900/30 transition-all font-semibold">
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-slate-200 font-bold truncate max-w-[150px] md:max-w-xs">{rep.name}</span>
                            <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5 select-none">
                              <Calendar className="h-3 w-3 shrink-0" />
                              {new Date(rep.generatedAt).toLocaleString()}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={rep.format === 'PDF' ? 'primary' : 'success'}>
                            {rep.format}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-slate-400">{rep.scope}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2 text-slate-400 select-none">
                            <span className="text-[10px] text-slate-500 font-semibold">{rep.size}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="p-1.5"
                              onClick={() => handleDownload(rep.name, rep.format)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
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
export default ReportsPage;
