import React from 'react';
import { useAuthStore } from '@/features/auth/authStore';
import { useUIStore } from '@/lib/uiStore';
import { Card, CardBody, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Input, Switch } from '@/components/ui/Inputs';
import { Button } from '@/components/ui/Button';
import { Settings, Save, Bell, Moon, User } from 'lucide-react';
import toast from 'react-hot-toast';

export const SettingsPage: React.FC = () => {
  const { user, updateProfile } = useAuthStore();
  const { theme, toggleTheme } = useUIStore();
  
  const [name, setName] = React.useState(user?.name || '');
  const [email, setEmail] = React.useState(user?.email || '');
  
  const [realtimeAlerts, setRealtimeAlerts] = React.useState(true);
  const [emailDigests, setEmailDigests] = React.useState(false);
  const [autoTakedown, setAutoTakedown] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 800));
    updateProfile({ name, email });
    setIsSaving(false);
    toast.success('Profile settings updated successfully!', {
      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
    });
  };

  return (
    <div className="flex flex-col gap-6 select-none max-w-4xl mx-auto w-full animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-black text-slate-100 tracking-tight flex items-center gap-2">
          <Settings className="h-6 w-6 text-primary" /> Application Configurations
        </h2>
        <p className="text-xs text-slate-400">Configure profile details, threat notifications, and dark-mode parameters.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Left Column: Profile Card */}
        <div className="md:col-span-7 flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xs flex items-center gap-1.5">
                <User className="h-4 w-4 text-slate-500" /> Analyst Profile
              </CardTitle>
              <CardDescription>Update your personal information and contact email</CardDescription>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleSaveProfile} className="flex flex-col gap-4">
                <Input
                  label="Display Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Mercer"
                  required
                />
                
                <Input
                  label="Contact Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex.mercer@phishguard.ai"
                  required
                />

                <Button
                  type="submit"
                  className="w-fit self-end mt-2"
                  isLoading={isSaving}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save Changes
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>

        {/* Right Column: Preferences Switch toggles */}
        <div className="md:col-span-5 flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-xs flex items-center gap-1.5">
                <Bell className="h-4 w-4 text-slate-500" /> System Preferences
              </CardTitle>
            </CardHeader>
            <CardBody className="flex flex-col gap-4">
              <Switch
                label="Real-time Threat Alerts"
                checked={realtimeAlerts}
                onChange={(e) => {
                  setRealtimeAlerts(e.target.checked);
                  toast.success(e.target.checked ? 'Push alerts enabled.' : 'Push alerts disabled.', {
                    style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
                  });
                }}
              />
              
              <Switch
                label="Weekly Email Digests"
                checked={emailDigests}
                onChange={(e) => {
                  setEmailDigests(e.target.checked);
                  toast.success(e.target.checked ? 'Email digests active.' : 'Email digests deactivated.', {
                    style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
                  });
                }}
              />

              <Switch
                label="Auto Registrar Takedowns"
                checked={autoTakedown}
                onChange={(e) => {
                  setAutoTakedown(e.target.checked);
                  toast.success(e.target.checked ? 'Auto-report active.' : 'Auto-report inactive.', {
                    style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
                  });
                }}
              />
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-xs flex items-center gap-1.5">
                <Moon className="h-4 w-4 text-slate-500" /> Interface Customizer
              </CardTitle>
            </CardHeader>
            <CardBody>
              <div className="flex justify-between items-center text-xs font-bold text-slate-300">
                <span>Theme: Dark Mode First</span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    toggleTheme();
                    toast.success('App layout mode changed!', {
                      style: { background: '#111827', color: '#f8fafc', border: '1px solid #1e293b' }
                    });
                  }}
                >
                  Toggle Layout ({theme.toUpperCase()})
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};
export default SettingsPage;
