import { create } from 'zustand';
import { axiosClient } from '@/lib/axios';

export interface FeatureImportance {
  feature: string;
  weight: number; // 0 to 100
  impact: 'high' | 'medium' | 'low';
  description: string;
  status?: string;
}

export interface ScanResult {
  url: string;
  domain: string;
  riskScore: number; // 0 to 100
  status: 'safe' | 'warning' | 'phishing';
  severity: 'Safe' | 'Low' | 'Medium' | 'High' | 'Critical';
  confidence: 'Very High' | 'High' | 'Moderate' | 'Low';
  ipAddress: string;
  location: string;
  registrar: string;
  domainAge: string;
  sslStatus: 'Valid' | 'None' | 'Expired' | 'Suspicious';
  sslIssuer: string;
  reasons: string[];
  recommendations: string[];
  featureImportance: FeatureImportance[];
  aiExplanation: string;
  scannedAt: string;
}

export type ScanStep = 
  | 'idle'
  | 'dns'
  | 'ssl'
  | 'reputation'
  | 'html'
  | 'ai'
  | 'completed';

interface ScannerState {
  currentUrl: string;
  scanStep: ScanStep;
  progress: number;
  isScanning: boolean;
  result: ScanResult | null;
  history: ScanResult[];
  setCurrentUrl: (url: string) => void;
  startScan: (url: string) => Promise<ScanResult>;
  clearScan: () => void;
  addHistory: (result: ScanResult) => void;
  clearHistory: () => void;
}

export const useScannerStore = create<ScannerState>((set) => ({
  currentUrl: '',
  scanStep: 'idle',
  progress: 0,
  isScanning: false,
  result: null,
  history: [],

  setCurrentUrl: (url) => set({ currentUrl: url }),

  startScan: async (url) => {
    set({ isScanning: true, scanStep: 'dns', progress: 10, result: null, currentUrl: url });

    try {
      // 1. Initiate live scan
      const response = await axiosClient.post('/scanner/scan', { url });
      const fastData = response.data;

      // Update scan step progress visually as we retrieve early results
      set({ scanStep: 'ssl', progress: 30 });
      await new Promise((resolve) => setTimeout(resolve, 300));
      
      set({ scanStep: 'reputation', progress: 50 });
      await new Promise((resolve) => setTimeout(resolve, 300));

      set({ scanStep: 'html', progress: 70 });
      await new Promise((resolve) => setTimeout(resolve, 300));

      set({ scanStep: 'ai', progress: 90 });
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Helper mapping backend responses to frontend state schema
      const mapResult = (data: any): ScanResult => {
        const severityMap: Record<string, 'Safe' | 'Low' | 'Medium' | 'High' | 'Critical'> = {
          'Safe': 'Safe', 'Low': 'Low', 'Medium': 'Medium', 'High': 'High', 'Critical': 'Critical'
        };
        const confidenceMap: Record<string, 'Very High' | 'High' | 'Moderate' | 'Low'> = {
          'Very High': 'Very High', 'High': 'High', 'Moderate': 'Moderate', 'Low': 'Low'
        };
        const statusMap: Record<string, 'safe' | 'warning' | 'phishing'> = {
          'safe': 'safe', 'warning': 'warning', 'phishing': 'phishing'
        };

        const score = data.risk_score || 0;
        const status = statusMap[data.status] || (score >= 60 ? 'phishing' : (score >= 20 ? 'warning' : 'safe'));

        return {
          url: data.url,
          domain: data.domain,
          riskScore: score,
          status: status,
          severity: severityMap[data.severity] || 'Safe',
          confidence: confidenceMap[data.confidence] || 'Moderate',
          ipAddress: data.ip_address || 'Unknown',
          location: data.location || 'Unknown Location',
          registrar: data.registrar || 'Unknown Registrar',
          domainAge: data.domain_age || 'Unknown',
          sslStatus: (data.ssl_status as any) || 'None',
          sslIssuer: data.ssl_issuer || 'None',
          reasons: data.flags || [],
          recommendations: data.recommendations || [],
          featureImportance: (data.feature_importance || []).map((fi: any) => {
            const impactVal = fi.impact || 0;
            return {
              feature: fi.name,
              weight: Math.round(fi.weight * 100),
              impact: impactVal > 0.4 ? 'high' : (impactVal > 0.15 ? 'medium' : 'low'),
              description: fi.flags && fi.flags.length > 0 ? fi.flags.join(', ') : `Calculated dynamic score of ${fi.score}`,
              status: fi.status
            };
          }),
          aiExplanation: data.ai_explanation || 'AI analysis completed.',
          scannedAt: data.scanned_at || new Date().toISOString(),
        };
      };

      let finalResult = mapResult(fastData);
      set({ result: finalResult, scanStep: 'completed', progress: 100 });

      // 2. If Deep Path is incomplete, poll until complete
      if (!fastData.is_deep_path_complete) {
        set({ scanStep: 'ai', progress: 95 });
        let attempts = 0;
        const maxAttempts = 15;

        while (attempts < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 1000));
          attempts++;

          try {
            const statusResponse = await axiosClient.get(`/scanner/scan/${fastData.scan_id}/status`);
            const statusData = statusResponse.data;

            if (statusData.is_deep_path_complete) {
              // Retrieve final consolidated report
              const reportResponse = await axiosClient.get(`/scanner/results/${fastData.scan_id}`);
              finalResult = mapResult(reportResponse.data);
              set({ result: finalResult, scanStep: 'completed', progress: 100 });
              break;
            }
          } catch (e) {
            console.error(`[ScannerStore] Status check failed: ${e}`);
          }
        }
      }

      set((state) => ({
        isScanning: false,
        history: [finalResult, ...state.history.filter((h) => h.url !== finalResult.url)].slice(0, 50),
      }));

      return finalResult;
    } catch (error) {
      set({ isScanning: false, scanStep: 'idle', progress: 0 });
      throw error;
    }
  },

  clearScan: () => set({ result: null, scanStep: 'idle', progress: 0, isScanning: false, currentUrl: '' }),

  addHistory: (result) => set((state) => ({ history: [result, ...state.history] })),
  
  clearHistory: () => set({ history: [] }),
}));
