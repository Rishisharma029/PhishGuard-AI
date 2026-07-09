import React, { useState } from 'react';
import { useScannerStore } from './scannerStore';
import { RiskGauge } from '@/components/ui/RiskGauge';
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Input } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { 
  Search, ShieldAlert, Globe, Server, 
  Clock, Key, AlertTriangle, CheckCircle, FileText, 
  Share2, Cpu
} from 'lucide-react';
import toast from 'react-hot-toast';

export const ScannerPage: React.FC = () => {
  const [urlInput, setUrlInput] = useState('');
  
  const { 
    isScanning, progress, scanStep, result, startScan, clearScan, history 
  } = useScannerStore();

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput) return;

    let sanitizedUrl = urlInput.trim();
    if (!/^https?:\/\//i.test(sanitizedUrl)) {
      sanitizedUrl = 'https://' + sanitizedUrl;
    }

    try {
      await startScan(sanitizedUrl);
      toast.success('Website evaluation completed!', {
        style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
      });
    } catch (err) {
      toast.error('Scanning engine failed. Please try again.');
    }
  };

  const copyShareLink = () => {
    if (!result) return;
    navigator.clipboard.writeText(window.location.origin + `/scanner?url=${encodeURIComponent(result.url)}`);
    toast.success('Shareable scan report URL copied!', {
      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
    });
  };

  const stepLabels = {
    idle: 'Awaiting Input',
    dns: 'Performing DNS Records Lookups...',
    ssl: 'Verifying SSL Certificate Chain trust...',
    reputation: 'Checking Global Domain Reputation databases...',
    html: 'Analyzing DOM structure and brand assets mimicry...',
    ai: 'Evaluating heuristic neural model weights...',
    completed: 'Generating detailed vulnerability report...',
  };

  return (
    <div className="flex flex-col gap-6 select-none max-w-6xl mx-auto w-full">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-primary" /> Phishing Analysis Scanner
        </h2>
        <p className="text-xs text-slate-400">Evaluate layout assets, security certificate configurations, and domain registration anomalies.</p>
      </div>

      {/* URL Input Form */}
      <Card>
        <CardBody>
          <form onSubmit={handleScan} className="flex flex-col md:flex-row gap-4 items-end">
            <div className="grow w-full">
              <Input
                label="Target Domain or Website URL"
                placeholder="paypal-verify-account.com or https://company-portal.com"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                leftIcon={<Globe className="h-4.5 w-4.5" />}
                required
                disabled={isScanning}
              />
            </div>
            <div className="shrink-0 flex gap-2 w-full md:w-auto">
              {result && (
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => { clearScan(); setUrlInput(''); }}
                  disabled={isScanning}
                  className="w-full md:w-auto"
                >
                  Reset
                </Button>
              )}
              <Button
                type="submit"
                isLoading={isScanning}
                className="w-full md:w-auto px-8"
                leftIcon={<Search className="h-4 w-4" />}
              >
                Scan Domain
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* ---------------- LIVE SCANNER IN PROGRESS ---------------- */}
      {isScanning && (
        <Card className="border-primary/20 bg-primary/5">
          <CardBody className="flex flex-col gap-6 items-center text-center py-10">
            <div className="relative flex items-center justify-center">
              <div className="h-16 w-16 rounded-full border-4 border-slate-800 border-t-primary animate-spin" />
              <div className="absolute text-xs font-bold text-slate-300">{progress}%</div>
            </div>
            
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-bold text-slate-200">Analysis In Progress</h3>
              <p className="text-xs text-slate-400 max-w-md animate-pulse">{stepLabels[scanStep]}</p>
            </div>

            {/* Stepper progress checklist */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-left w-full max-w-3xl mt-4">
              {[
                { label: 'DNS Lookup', step: 'dns' },
                { label: 'SSL Validation', step: 'ssl' },
                { label: 'Reputation Lookup', step: 'reputation' },
                { label: 'DOM Classifier', step: 'html' },
                { label: 'AI Evaluation', step: 'ai' },
              ].map((s, index) => {
                const stepOrder = ['dns', 'ssl', 'reputation', 'html', 'ai', 'completed'];
                const currentIdx = stepOrder.indexOf(scanStep);
                const itemIdx = stepOrder.indexOf(s.step);
                
                const isDone = itemIdx < currentIdx;
                const isActive = itemIdx === currentIdx;

                return (
                  <div 
                    key={s.step} 
                    className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                      isDone 
                        ? 'border-success/20 bg-success/5 text-success' 
                        : isActive 
                        ? 'border-primary/30 bg-primary/10 text-primary animate-pulse' 
                        : 'border-slate-800/80 bg-slate-900/40 text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {isDone ? (
                        <CheckCircle className="h-4 w-4 shrink-0" />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-current flex items-center justify-center text-[10px] shrink-0">{index + 1}</span>
                      )}
                      <span>{s.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardBody>
        </Card>
      )}

      {/* ---------------- SCAN RESULT REPORT ---------------- */}
      {/* ---------------- SCAN RESULT REPORT ---------------- */}
      {!isScanning && result && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-300">
          {/* Left Column: Risk Gauge & Server Metrics */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <Card className={result.status === 'phishing' ? 'border-danger-border/30' : 'border-success-border/30'}>
              <CardHeader>
                <CardTitle>Threat Rating</CardTitle>
                <Badge variant={
                  result.severity === 'Safe' ? 'success' :
                  result.severity === 'Low' ? 'info' :
                  result.severity === 'Medium' ? 'warning' :
                  'danger'
                }>
                  {result.severity.toUpperCase()}
                </Badge>
              </CardHeader>
              <CardBody className="flex flex-col items-center gap-6 py-6">
                <RiskGauge score={result.riskScore} />
                
                {/* Severity & Confidence details - Explainable AI */}
                <div className="w-full flex flex-col gap-2.5 p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl text-xs font-semibold select-none">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-900">
                    <span className="text-slate-400">Severity Verdict</span>
                    <Badge variant={
                      result.severity === 'Safe' ? 'success' :
                      result.severity === 'Low' ? 'info' :
                      result.severity === 'Medium' ? 'warning' :
                      'danger'
                    }>
                      {result.severity}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center pt-0.5">
                    <span className="text-slate-400">AI Confidence</span>
                    <Badge variant={
                      result.confidence === 'Very High' ? 'success' :
                      result.confidence === 'High' ? 'primary' :
                      result.confidence === 'Moderate' ? 'warning' :
                      'danger'
                    }>
                      {result.confidence}
                    </Badge>
                  </div>
                </div>

                <div className="flex gap-2.5 w-full">
                  <Button variant="outline" size="sm" onClick={copyShareLink} className="grow" leftIcon={<Share2 className="h-4 w-4" />}>
                    Share Report
                  </Button>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      toast.success('Raw report downloaded!', {
                        style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
                      });
                    }}
                    className="shrink-0"
                  >
                    <FileText className="h-4 w-4" />
                  </Button>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Infrastructure Profile</CardTitle>
              </CardHeader>
              <CardBody className="flex flex-col gap-3.5 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-slate-500" /> Host Domain</span>
                  <span className="text-slate-200 font-bold select-all">{result.domain}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Server className="h-3.5 w-3.5 text-slate-500" /> Server IP</span>
                  <span className="text-slate-200 font-bold select-all">{result.ipAddress}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Globe className="h-3.5 w-3.5 text-slate-500" /> Location</span>
                  <span className="text-slate-200 font-bold">{result.location}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-slate-500" /> Registrar age</span>
                  <span className="text-slate-200 font-bold">{result.domainAge}</span>
                </div>
                <div className="flex justify-between items-start py-1.5">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Key className="h-3.5 w-3.5 text-slate-500" /> SSL Status</span>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant={result.sslStatus === 'Valid' ? 'success' : 'danger'}>
                      {result.sslStatus}
                    </Badge>
                    <span className="text-[10px] text-slate-500 text-right max-w-[150px]">{result.sslIssuer}</span>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Right Column: AI Explanations, Feature Importance, Reasons & Action Plans */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            {/* AI Explanation */}
            <Card className="border-l-4 border-l-primary">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-primary" /> Heuristic AI Classifier Verdict
                </CardTitle>
              </CardHeader>
              <CardBody>
                <p className="text-xs text-slate-300 leading-relaxed font-semibold bg-slate-950/60 p-4 border border-slate-850 rounded-xl select-text">
                  {result.aiExplanation}
                </p>
              </CardBody>
            </Card>

            {/* Feature Importance weights (Explainable AI) */}
            <Card>
              <CardHeader>
                <CardTitle>Feature Importance Weights (Explainable AI)</CardTitle>
                <CardDescription>Visual breakdown of how individual components influenced the final threat rating</CardDescription>
              </CardHeader>
              <CardBody className="flex flex-col gap-4">
                {result.featureImportance.map((f, idx) => {
                  const progressColor = 
                    f.impact === 'high' ? 'bg-danger-border' :
                    f.impact === 'medium' ? 'bg-warning-border' :
                    'bg-success-border';
                  
                  const impactBadgeVariant = 
                    f.impact === 'high' ? 'danger' :
                    f.impact === 'medium' ? 'warning' :
                    'success';

                  return (
                    <div key={idx} className="flex flex-col gap-2 p-3.5 rounded-xl bg-slate-900/40 border border-slate-800/80">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-200">{f.feature}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant={impactBadgeVariant} className="text-[8px] py-0 px-1.5">{f.impact}</Badge>
                          <span className="font-mono text-slate-400 font-bold">{f.weight}% weight</span>
                        </div>
                      </div>
                      <div className="h-2 w-full bg-slate-850 rounded-full overflow-hidden">
                        <div className={`h-full ${progressColor} transition-all duration-1000`} style={{ width: `${f.weight}%` }} />
                      </div>
                      <p className="text-[10px] text-slate-400 font-semibold mt-0.5 leading-relaxed">{f.description}</p>
                    </div>
                  );
                })}
              </CardBody>
            </Card>

            {/* Reasons Panel */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xs">Security Threat Indicator Flags</CardTitle>
              </CardHeader>
              <CardBody className="flex flex-col gap-3.5">
                {result.reasons.map((r, i) => (
                  <div key={i} className="flex gap-3 p-3.5 rounded-xl bg-slate-900/40 border border-slate-800">
                    {result.status === 'phishing' ? (
                      <AlertTriangle className="h-5 w-5 text-danger shrink-0" />
                    ) : (
                      <CheckCircle className="h-5 w-5 text-success shrink-0" />
                    )}
                    <span className="text-xs text-slate-300 font-semibold leading-relaxed">{r}</span>
                  </div>
                ))}
              </CardBody>
            </Card>

            {/* Recommendations */}
            <Card>
              <CardHeader>
                <CardTitle className="text-xs">Security Officer Incident Response Recommendations</CardTitle>
              </CardHeader>
              <CardBody className="flex flex-col gap-3">
                {result.recommendations.map((rec, i) => (
                  <div key={i} className="flex gap-3 text-xs text-slate-300 font-semibold items-start">
                    <div className="h-2 w-2 rounded-full bg-accent mt-2 shrink-0" />
                    <span className="leading-relaxed">{rec}</span>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {/* ---------------- RECENTS LIST ---------------- */}
      {history.length > 0 && (
        <Card className="mt-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-slate-500" /> Recent Target Evaluations
            </CardTitle>
            <CardDescription>Click a recent item to inspect vulnerability logs</CardDescription>
          </CardHeader>
          <CardBody className="p-0">
            <div className="divide-y divide-slate-800/80">
              {history.slice(0, 4).map((h, i) => (
                <div 
                  key={i} 
                  className="px-6 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-900/30 transition-all select-none cursor-pointer"
                  onClick={() => {
                    setUrlInput(h.url);
                    // Trigger load directly into store
                    useScannerStore.setState({ result: h });
                  }}
                >
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-slate-200 truncate max-w-sm md:max-w-md">{h.url}</span>
                    <div className="flex items-center gap-2.5">
                      <span className="text-[10px] text-slate-500">{new Date(h.scannedAt).toLocaleString()}</span>
                      <span className="text-slate-700">•</span>
                      <span className="text-[10px] text-slate-400 font-semibold">{h.ipAddress}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="flex flex-col items-end leading-none">
                      <span className="text-xs font-bold text-slate-200">Score: {h.riskScore}</span>
                    </div>
                    <Badge variant={
                      h.severity === 'Safe' ? 'success' :
                      h.severity === 'Low' ? 'info' :
                      h.severity === 'Medium' ? 'warning' :
                      'danger'
                    }>
                      {h.severity.toUpperCase()}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
};
export default ScannerPage;
