import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useScannerStore } from '@/features/scanner/scannerStore';
import type { ScanResult } from '@/features/scanner/scannerStore';
import { Card, CardBody } from '@/components/ui/Card';
import { Input, Select } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Pagination, EmptyState } from '@/components/ui/LayoutControls';
import { 
  Search, History, 
  Download, ArrowRight, Trash2, Calendar 
} from 'lucide-react';
import toast from 'react-hot-toast';

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const { history, clearHistory } = useScannerStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'phishing' | 'safe'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Filter history records
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      const matchesSearch = item.url.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            item.domain.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' 
        ? true 
        : item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [history, searchTerm, statusFilter]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredHistory.length / itemsPerPage);
  
  const paginatedItems = useMemo(() => {
    const startIdx = (currentPage - 1) * itemsPerPage;
    return filteredHistory.slice(startIdx, startIdx + itemsPerPage);
  }, [filteredHistory, currentPage]);

  const handleInspect = (result: ScanResult) => {
    // Set as the current result in the scanner store and navigate
    useScannerStore.setState({ result });
    navigate('/scanner');
  };

  const handleExportCSV = () => {
    if (filteredHistory.length === 0) {
      toast.error('No scan history records to export.');
      return;
    }

    const headers = ['URL', 'Domain', 'Threat Score', 'Verdict', 'IP Address', 'Location', 'Registrar', 'SSL Status', 'Scanned At'];
    const rows = filteredHistory.map(h => [
      `"${h.url}"`,
      `"${h.domain}"`,
      h.riskScore,
      h.status.toUpperCase(),
      h.ipAddress,
      `"${h.location}"`,
      `"${h.registrar}"`,
      h.sslStatus,
      h.scannedAt
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `phishguard_audit_log_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(`Exported ${filteredHistory.length} audit logs to CSV!`, {
      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
    });
  };

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to purge all local audit logs? This cannot be undone.')) {
      clearHistory();
      toast.success('Local audit history purged.');
    }
  };

  return (
    <div className="flex flex-col gap-6 select-none max-w-6xl mx-auto w-full animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h2 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2">
            <History className="h-6 w-6 text-primary" /> Incident Audit Logs
          </h2>
          <p className="text-xs text-slate-400">Search and filter historical domain evaluations performed across networks.</p>
        </div>
        
        {history.length > 0 && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleExportCSV} leftIcon={<Download className="h-4 w-4" />}>
              Export CSV
            </Button>
            <Button variant="danger" size="sm" onClick={handleClearHistory} leftIcon={<Trash2 className="h-4 w-4" />}>
              Purge Logs
            </Button>
          </div>
        )}
      </div>

      {/* Filters Card */}
      <Card>
        <CardBody className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            placeholder="Search URL or domain..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Select
            options={[
              { label: 'Show All Verdicts', value: 'all' },
              { label: 'Phishing Only', value: 'phishing' },
              { label: 'Safe Only', value: 'safe' },
            ]}
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value as any); setCurrentPage(1); }}
          />
        </CardBody>
      </Card>

      {/* Logs Table Grid */}
      {paginatedItems.length === 0 ? (
        <EmptyState
          title="No Logs Found"
          description={history.length === 0 ? "You haven't scanned any websites yet. Go to the Scanner tab to inspect one." : "No logs match the current search or filters. Try adjusting them."}
          actionButton={
            history.length === 0 ? (
              <Button size="sm" onClick={() => navigate('/scanner')}>
                Open Scanner
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          <Card>
            <CardBody className="p-4">
              <div className="overflow-x-auto no-scrollbar rounded-table border border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/60 select-none">
                      <th className="px-6 py-3.5">TARGET URL</th>
                      <th className="px-6 py-3.5">VERDICT</th>
                      <th className="px-6 py-3.5">REGISTRAR</th>
                      <th className="px-6 py-3.5">HOST LOCATION</th>
                      <th className="px-6 py-3.5">DATE SCANNED</th>
                      <th className="px-6 py-3.5 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850">
                    {paginatedItems.map((item, index) => (
                      <tr key={index} className="hover:bg-slate-900/30 transition-all font-semibold">
                        <td className="px-6 py-4 max-w-[200px] md:max-w-xs">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-slate-200 font-bold truncate select-all">{item.url}</span>
                            <span className="text-[10px] text-slate-500 font-semibold select-all">IP: {item.ipAddress}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <Badge variant={
                            item.severity === 'Safe' ? 'success' :
                            item.severity === 'Low' ? 'info' :
                            item.severity === 'Medium' ? 'warning' :
                            'danger'
                          }>
                            {item.severity.toUpperCase()} ({item.riskScore}%)
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-slate-300 font-medium max-w-[120px] truncate">{item.registrar}</td>
                        <td className="px-6 py-4 text-slate-400">{item.location}</td>
                        <td className="px-6 py-4 text-slate-500 flex items-center gap-1.5 mt-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-600 shrink-0" />
                          {new Date(item.scannedAt).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleInspect(item)}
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

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      )}
    </div>
  );
};
export default HistoryPage;
