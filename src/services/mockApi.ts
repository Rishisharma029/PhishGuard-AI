
export interface DashboardStats {
  totalScans: number;
  phishingDetected: number;
  safeDomains: number;
  averageRiskScore: number;
  recentAlerts: {
    id: string;
    domain: string;
    riskScore: number;
    scannedAt: string;
  }[];
  threatSourceDistribution: { name: string; value: number }[];
  hourlyScanVolume: { time: string; scans: number; phishing: number }[];
}

export interface AnalyticsStats {
  monthlyTrends: { month: string; safe: number; phishing: number }[];
  topTargetedBrands: { name: string; count: number; risk: number }[];
  topPhishingRegistrars: { name: string; count: number; percentage: number }[];
  sslStatusDistribution: { name: string; value: number; color: string }[];
  geographicThreatDistribution: { country: string; count: number; coordinate: [number, number] }[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'officer' | 'user';
  status: 'active' | 'suspended' | 'pending';
  lastActive: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

export interface ModelMetrics {
  accuracy: number;
  f1Score: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
  latencyMs: number;
  gpuUsage: number;
  memoryUsage: number;
  version: string;
  lastRetrained: string;
  status: 'optimal' | 'training' | 'degraded';
}

export const getMockDashboardStats = async (): Promise<DashboardStats> => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return {
    totalScans: 12492,
    phishingDetected: 4182,
    safeDomains: 8310,
    averageRiskScore: 34.5,
    recentAlerts: [
      { id: '1', domain: 'paypal-login-verify-update.com', riskScore: 96, scannedAt: new Date(Date.now() - 1000 * 60 * 3).toISOString() },
      { id: '2', domain: 'chase-security-check.net', riskScore: 92, scannedAt: new Date(Date.now() - 1000 * 60 * 15).toISOString() },
      { id: '3', domain: 'netflix-activation-portal.org', riskScore: 84, scannedAt: new Date(Date.now() - 1000 * 60 * 32).toISOString() },
      { id: '4', domain: 'metamask-restore-key-vault.io', riskScore: 99, scannedAt: new Date(Date.now() - 1000 * 60 * 54).toISOString() },
    ],
    threatSourceDistribution: [
      { name: 'Email Links', value: 45 },
      { name: 'Social Media Ads', value: 25 },
      { name: 'SMS Phishing (Smishing)', value: 18 },
      { name: 'Malvertising Redirects', value: 12 },
    ],
    hourlyScanVolume: [
      { time: '00:00', scans: 120, phishing: 30 },
      { time: '04:00', scans: 95, phishing: 25 },
      { time: '08:00', scans: 240, phishing: 65 },
      { time: '12:00', scans: 390, phishing: 110 },
      { time: '16:00', scans: 310, phishing: 95 },
      { time: '20:00', scans: 180, phishing: 45 },
    ],
  };
};

export const getMockAnalyticsStats = async (): Promise<AnalyticsStats> => {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return {
    monthlyTrends: [
      { month: 'Jan', safe: 1200, phishing: 320 },
      { month: 'Feb', safe: 1400, phishing: 410 },
      { month: 'Mar', safe: 1850, phishing: 590 },
      { month: 'Apr', safe: 2100, phishing: 640 },
      { month: 'May', safe: 2600, phishing: 790 },
      { month: 'Jun', safe: 3100, phishing: 980 },
    ],
    topTargetedBrands: [
      { name: 'PayPal', count: 1245, risk: 94 },
      { name: 'Microsoft', count: 982, risk: 88 },
      { name: 'Netflix', count: 852, risk: 82 },
      { name: 'MetaMask', count: 642, risk: 98 },
      { name: 'Chase Bank', count: 531, risk: 95 },
    ],
    topPhishingRegistrars: [
      { name: 'NameSilo, LLC', count: 942, percentage: 38.4 },
      { name: 'Pananames', count: 541, percentage: 22.1 },
      { name: 'Regtime', count: 489, percentage: 20.0 },
      { name: 'Porkbun LLC', count: 284, percentage: 11.6 },
      { name: 'Others', count: 194, percentage: 7.9 },
    ],
    sslStatusDistribution: [
      { name: 'No SSL / HTTP', value: 42, color: '#DC2626' }, // red
      { name: 'Suspicious / Self-Signed', value: 33, color: '#F59E0B' }, // amber
      { name: 'Valid Free SSL (Cloudflare/Let\'s Encrypt)', value: 20, color: '#3B82F6' }, // blue
      { name: 'Valid Paid EV SSL', value: 5, color: '#22C55E' }, // green
    ],
    geographicThreatDistribution: [
      { country: 'Russia', count: 1845, coordinate: [55.75, 37.61] },
      { country: 'Panama', count: 982, coordinate: [8.98, -79.51] },
      { country: 'Netherlands', count: 742, coordinate: [52.36, 4.90] },
      { country: 'Ukraine', count: 412, coordinate: [50.45, 30.52] },
      { country: 'United States', count: 198, coordinate: [37.09, -95.71] },
    ],
  };
};

export const getMockAdminUsers = async (): Promise<AdminUser[]> => {
  await new Promise((resolve) => setTimeout(resolve, 400));
  return [
    { id: 'u1', name: 'Alex Mercer', email: 'alex.mercer@phishguard.ai', role: 'admin', status: 'active', lastActive: new Date().toISOString() },
    { id: 'u2', name: 'Elena Rostova', email: 'elena.rostova@phishguard.ai', role: 'officer', status: 'active', lastActive: new Date(Date.now() - 1000 * 60 * 12).toISOString() },
    { id: 'u3', name: 'Marcus Vance', email: 'marcus.vance@phishguard.ai', role: 'officer', status: 'active', lastActive: new Date(Date.now() - 3600000 * 2).toISOString() },
    { id: 'u4', name: 'Dave Miller', email: 'dave.miller@external.com', role: 'user', status: 'pending', lastActive: new Date(Date.now() - 3600000 * 48).toISOString() },
    { id: 'u5', name: 'Clara Oswald', email: 'clara.o@company.com', role: 'user', status: 'suspended', lastActive: new Date(Date.now() - 3600000 * 240).toISOString() },
  ];
};

export const getMockAuditLogs = async (): Promise<AuditLog[]> => {
  await new Promise((resolve) => setTimeout(resolve, 400));
  return [
    { id: 'l1', userId: '1', userName: 'Alex Mercer', action: 'BLACKLIST_ADD', details: 'Added paypal-login-verify-update.com to system blacklist', ipAddress: '192.168.1.104', timestamp: new Date(Date.now() - 1000 * 60 * 10).toISOString() },
    { id: 'l2', userId: '2', userName: 'Elena Rostova', action: 'USER_ROLE_CHANGE', details: 'Promoted Marcus Vance from user to security officer', ipAddress: '192.168.1.118', timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id: 'l3', userId: '1', userName: 'Alex Mercer', action: 'WHITELIST_ADD', details: 'Whitelisted sub-portal feedback.paypal.com', ipAddress: '192.168.1.104', timestamp: new Date(Date.now() - 3600000 * 4).toISOString() },
    { id: 'l4', userId: '3', userName: 'Marcus Vance', action: 'SYSTEM_SETTINGS_UPDATE', details: 'Toggled threshold level of AI classifier to 0.75', ipAddress: '192.168.1.121', timestamp: new Date(Date.now() - 3600000 * 24).toISOString() },
  ];
};

export const getMockModelMetrics = async (): Promise<ModelMetrics> => {
  await new Promise((resolve) => setTimeout(resolve, 500));
  return {
    accuracy: 0.9962,
    f1Score: 0.9941,
    falsePositiveRate: 0.0018,
    falseNegativeRate: 0.0035,
    latencyMs: 142.8,
    gpuUsage: 64.2,
    memoryUsage: 78.4,
    version: '2.4.1-neural-dense',
    lastRetrained: new Date(Date.now() - 3600000 * 18).toISOString(),
    status: 'optimal',
  };
};

export const getMockBlacklist = async (): Promise<string[]> => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return [
    'paypal-security-login-verify.com',
    'metamask-restore-key-vault.io',
    'chase-security-check.net',
    'netflix-activation-portal.org',
    'bankofamerica-login-alert.cf',
  ];
};

export const getMockWhitelist = async (): Promise<string[]> => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return [
    'paypal.com',
    'github.com',
    'chase.com',
    'netflix.com',
    'bankofamerica.com',
    'google.com',
  ];
};
