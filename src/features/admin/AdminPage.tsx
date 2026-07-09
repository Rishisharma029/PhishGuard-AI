import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { 
  getMockAdminUsers, getMockAuditLogs, getMockModelMetrics, 
  getMockBlacklist, getMockWhitelist
} from '@/services/mockApi';
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Tabs } from '@/components/ui/Tabs';
import { Input, Select } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Spinner, Alert } from '@/components/ui/Feedback';
import { 
  Users, Terminal, ShieldAlert, Cpu, Trash2, 
  Plus, ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';

export const AdminPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('users');
  
  // Whitelist/Blacklist custom additions states
  const [blacklistDomain, setBlacklistDomain] = useState('');
  const [whitelistDomain, setWhitelistDomain] = useState('');

  // Queries
  const { data: users, isLoading: usersLoading } = useQuery({ queryKey: ['adminUsers'], queryFn: getMockAdminUsers });
  const { data: auditLogs, isLoading: logsLoading } = useQuery({ queryKey: ['adminLogs'], queryFn: getMockAuditLogs });
  const { data: metrics, isLoading: metricsLoading } = useQuery({ queryKey: ['modelMetrics'], queryFn: getMockModelMetrics });
  const { data: blacklist, isLoading: blacklistLoading } = useQuery({ queryKey: ['blacklist'], queryFn: getMockBlacklist });
  const { data: whitelist, isLoading: whitelistLoading } = useQuery({ queryKey: ['whitelist'], queryFn: getMockWhitelist });

  const [localBlacklist, setLocalBlacklist] = useState<string[]>([]);
  const [localWhitelist, setLocalWhitelist] = useState<string[]>([]);

  // Sync state once queried
  React.useEffect(() => { if (blacklist) setLocalBlacklist(blacklist); }, [blacklist]);
  React.useEffect(() => { if (whitelist) setLocalWhitelist(whitelist); }, [whitelist]);

  const handleUpdateRole = (_userId: string, newRole: 'admin' | 'officer' | 'user') => {
    toast.success(`User role elevated to: ${newRole.toUpperCase()}`, {
      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
    });
  };

  const handleSuspendUser = (_userId: string, isSuspending: boolean) => {
    toast.success(isSuspending ? 'User credentials suspended.' : 'User credentials reactivated.', {
      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
    });
  };

  const handleAddBlacklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blacklistDomain) return;
    setLocalBlacklist([blacklistDomain, ...localBlacklist]);
    setBlacklistDomain('');
    toast.success(`Blocked: ${blacklistDomain}`);
  };

  const handleAddWhitelist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whitelistDomain) return;
    setLocalWhitelist([whitelistDomain, ...localWhitelist]);
    setWhitelistDomain('');
    toast.success(`Whitelisted: ${whitelistDomain}`);
  };

  const handleRemoveItem = (domain: string, isBlacklist: boolean) => {
    if (isBlacklist) {
      setLocalBlacklist(localBlacklist.filter(d => d !== domain));
      toast.success(`Removed from blacklist: ${domain}`);
    } else {
      setLocalWhitelist(localWhitelist.filter(d => d !== domain));
      toast.success(`Removed from whitelist: ${domain}`);
    }
  };

  const [isRetraining, setIsRetraining] = useState(false);
  const handleRetrainModel = async () => {
    setIsRetraining(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsRetraining(false);
    toast.success('AI heuristic model weight backpropagation retraining successfully completed!', {
      icon: '🧠',
      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
    });
  };

  return (
    <div className="flex flex-col gap-6 select-none max-w-6xl mx-auto w-full animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2">
          <Terminal className="h-6 w-6 text-amber-500" /> Admin Console & Security Governance
        </h2>
        <p className="text-xs text-slate-400">Manage user access control layers, Whitelist overrides, and classifier model status metrics.</p>
      </div>

      {/* Tabs Menu */}
      <Tabs
        options={[
          { id: 'users', label: 'User Governance', icon: <Users className="h-4 w-4" /> },
          { id: 'lists', label: 'Whitelist & Blacklist', icon: <ShieldAlert className="h-4 w-4" /> },
          { id: 'model', label: 'AI Model Controller', icon: <Cpu className="h-4 w-4" /> },
        ]}
        activeTab={activeTab}
        onChange={setActiveTab}
      />

      {/* ---------------- GOVERNANCE TABS CONTENT ---------------- */}
      
      {/* 1. USER MANAGEMENT TAB */}
      {activeTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* User List Table */}
          <div className="lg:col-span-8">
            <Card>
              <CardHeader>
                <CardTitle>Threat Analysts & Personnel</CardTitle>
                <CardDescription>Configure credential authorization and security clearances</CardDescription>
              </CardHeader>
              <CardBody className="p-0">
                {usersLoading ? (
                  <div className="py-8"><Spinner /></div>
                ) : (
                  <div className="overflow-x-auto no-scrollbar">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-bold bg-slate-900/20">
                          <th className="px-6 py-3.5">ANALYST</th>
                          <th className="px-6 py-3.5">ROLE STATUS</th>
                          <th className="px-6 py-3.5 text-right">SYSTEM ACTIONS</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80">
                        {users?.map((u) => (
                          <tr key={u.id} className="hover:bg-slate-900/30 transition-all font-semibold">
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-slate-200 font-bold">{u.name}</span>
                                <span className="text-[10px] text-slate-500 font-medium">{u.email}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-2">
                                <Badge variant={u.role === 'admin' ? 'danger' : u.role === 'officer' ? 'primary' : 'secondary'}>
                                  {u.role.toUpperCase()}
                                </Badge>
                                <Badge variant={u.status === 'active' ? 'success' : u.status === 'pending' ? 'warning' : 'ghost'}>
                                  {u.status.toUpperCase()}
                                </Badge>
                              </div>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {u.role !== 'admin' && (
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => handleUpdateRole(u.id, 'officer')}
                                    title="Promote to Security Officer"
                                  >
                                    Promote
                                  </Button>
                                )}
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  onClick={() => handleSuspendUser(u.id, u.status !== 'suspended')}
                                  className={u.status === 'suspended' ? 'text-success hover:bg-success/5' : 'text-danger hover:bg-danger/5'}
                                >
                                  {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          {/* System Audit Log */}
          <div className="lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle>System Audit Log</CardTitle>
                <CardDescription>Security events and action logs</CardDescription>
              </CardHeader>
              <CardBody className="p-0">
                {logsLoading ? (
                  <div className="py-8"><Spinner /></div>
                ) : (
                  <div className="flex flex-col max-h-[300px] overflow-y-auto no-scrollbar divide-y divide-slate-800/80">
                    {auditLogs?.map((log) => (
                      <div key={log.id} className="p-4 flex flex-col gap-1 text-[11px] font-semibold">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-300 font-bold">{log.userName}</span>
                          <span className="text-[9px] text-slate-500">{new Date(log.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </div>
                        <Badge variant="ghost" className="w-fit text-[9px] px-1 py-0">{log.action}</Badge>
                        <p className="text-slate-400 mt-1 leading-relaxed">{log.details}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {/* 2. WHITELIST / BLACKLIST TAB */}
      {activeTab === 'lists' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Blacklist Management */}
          <Card className="border-danger/20 bg-danger/5">
            <CardHeader>
              <CardTitle className="text-xs text-danger flex items-center gap-1.5">
                <ShieldAlert className="h-4.5 w-4.5" /> Blacklist Override Domains
              </CardTitle>
              <CardDescription>Domains that will automatically return 100% Threat Scores</CardDescription>
            </CardHeader>
            <CardBody className="flex flex-col gap-4">
              <form onSubmit={handleAddBlacklist} className="flex gap-2">
                <div className="grow">
                  <Input
                    placeholder="suspicious-domain-torestrict.com"
                    value={blacklistDomain}
                    onChange={(e) => setBlacklistDomain(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" variant="danger">
                  <Plus className="h-4.5 w-4.5" />
                </Button>
              </form>

              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto no-scrollbar">
                {blacklistLoading ? (
                  <Spinner />
                ) : (
                  localBlacklist.map((domain) => (
                    <div key={domain} className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl">
                      <span className="text-xs text-slate-200 font-bold select-all">{domain}</span>
                      <Button variant="ghost" size="sm" className="text-slate-500 hover:text-danger p-1" onClick={() => handleRemoveItem(domain, true)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardBody>
          </Card>

          {/* Whitelist Management */}
          <Card className="border-success/20 bg-success/5">
            <CardHeader>
              <CardTitle className="text-xs text-success flex items-center gap-1.5">
                <ShieldCheck className="h-4.5 w-4.5" /> Whitelist Trust Overrides
              </CardTitle>
              <CardDescription>Trusted domains excluded from heuristic scanning metrics</CardDescription>
            </CardHeader>
            <CardBody className="flex flex-col gap-4">
              <form onSubmit={handleAddWhitelist} className="flex gap-2">
                <div className="grow">
                  <Input
                    placeholder="official-trusted-subdomain.com"
                    value={whitelistDomain}
                    onChange={(e) => setWhitelistDomain(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" variant="accent" className="bg-success hover:bg-green-600 text-white shadow-success/15">
                  <Plus className="h-4.5 w-4.5" />
                </Button>
              </form>

              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto no-scrollbar">
                {whitelistLoading ? (
                  <Spinner />
                ) : (
                  localWhitelist.map((domain) => (
                    <div key={domain} className="flex items-center justify-between p-3 bg-slate-900 border border-slate-800 rounded-xl">
                      <span className="text-xs text-slate-200 font-bold select-all">{domain}</span>
                      <Button variant="ghost" size="sm" className="text-slate-500 hover:text-danger p-1" onClick={() => handleRemoveItem(domain, false)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </CardBody>
          </Card>
        </div>
      )}

      {/* 3. AI MODEL CONTROLLER TAB */}
      {activeTab === 'model' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Model Status Metrics Card */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle>AI Neural Architecture Metrics</CardTitle>
                <CardDescription>Classifier weights verification and hardware parameters</CardDescription>
              </CardHeader>
              <CardBody>
                {metricsLoading ? (
                  <Spinner />
                ) : (
                  metrics && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-center">
                      <div className="flex flex-col gap-1 p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
                        <span className="text-2xl font-black text-slate-100">{(metrics.accuracy * 100).toFixed(2)}%</span>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Detection Accuracy</span>
                      </div>
                      <div className="flex flex-col gap-1 p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
                        <span className="text-2xl font-black text-slate-100">{(metrics.f1Score * 100).toFixed(2)}%</span>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Classifier F1-Score</span>
                      </div>
                      <div className="flex flex-col gap-1 p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
                        <span className="text-2xl font-black text-slate-100">{metrics.latencyMs} ms</span>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Evaluation Latency</span>
                      </div>
                      <div className="flex flex-col gap-1 p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
                        <span className="text-2xl font-black text-slate-100">{metrics.gpuUsage}%</span>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">GPU Cluster Usage</span>
                      </div>
                      <div className="flex flex-col gap-1 p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
                        <span className="text-2xl font-black text-slate-100">{metrics.memoryUsage}%</span>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">VRAM Occupancy</span>
                      </div>
                      <div className="flex flex-col gap-1 p-4 bg-slate-900/60 border border-slate-800 rounded-2xl">
                        <Badge variant="success" className="mx-auto mt-2">OPTIMAL</Badge>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider mt-1">Operational State</span>
                      </div>
                    </div>
                  )
                )}
              </CardBody>
            </Card>

            {/* Model Retraining Action card */}
            <Card>
              <CardHeader>
                <CardTitle>AI Core Maintenance & Retraining</CardTitle>
                <CardDescription>Re-optimize classifier weights with whitelisted and flagged domains</CardDescription>
              </CardHeader>
              <CardBody className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div className="flex flex-col gap-1 text-xs">
                  <span className="text-slate-300 font-semibold">Active Model Version: <strong className="text-primary">{metrics?.version}</strong></span>
                  <span className="text-slate-500 mt-1">Last backpropagation cycle: {metrics?.lastRetrained ? new Date(metrics.lastRetrained).toLocaleString() : ''}</span>
                </div>
                <Button 
                  onClick={handleRetrainModel} 
                  isLoading={isRetraining}
                  leftIcon={<Cpu className="h-4 w-4" />}
                >
                  Retrain Model Core
                </Button>
              </CardBody>
            </Card>
          </div>

          {/* Model Status Logs */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Anomaly Alert Thresholds</CardTitle>
              </CardHeader>
              <CardBody className="flex flex-col gap-4 text-xs font-semibold">
                <Select
                  label="Classifier Sensitivity"
                  options={[
                    { label: 'High (Minimize False Negatives)', value: 'high' },
                    { label: 'Balanced (Standard)', value: 'medium' },
                    { label: 'Permissive (Fewer Alerts)', value: 'low' },
                  ]}
                  defaultValue="medium"
                  onChange={() => {
                    toast.success('Sensitivity thresholds re-calibrated.', {
                      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
                    });
                  }}
                />
                
                <Alert type="info">
                  Sensitivities are set globally across evaluation endpoints. Changing thresholds will update scan response algorithms.
                </Alert>
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
export default AdminPage;
