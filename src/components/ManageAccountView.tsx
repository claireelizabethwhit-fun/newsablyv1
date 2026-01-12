import { useState } from 'react';
import { ArrowLeft, Mail, Lock, Bell } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';

export interface ManageAccountViewProps {
  onBack: () => void;
}

export function ManageAccountView({ onBack }: ManageAccountViewProps) {
  const [email, setEmail] = useState('user@example.com');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Email notification preferences
  const [dailyReports, setDailyReports] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(true);
  const [breakingNews, setBreakingNews] = useState(false);
  const [productUpdates, setProductUpdates] = useState(true);

  const handleUpdateEmail = () => {
    console.log('Update email to:', email);
    // Handle email update logic
  };

  const handleUpdatePassword = () => {
    if (newPassword !== confirmPassword) {
      console.error('Passwords do not match');
      return;
    }
    console.log('Update password');
    // Handle password update logic
  };

  return (
    <div className="px-5 lg:px-6 pt-8 pb-6">
      {/* Header with Back Button */}
      <div className="mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="text-[#1F6FEB] hover:bg-[#1F6FEB]/5 -ml-2 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Report
        </Button>
        
        <h2 className="text-[#0F172A] mb-2">Manage Account</h2>
        <p className="text-[#64748B]">Update your account settings and preferences</p>
      </div>

      <div className="space-y-5">
        {/* Email Section */}
        <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0]">
          <div className="mb-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#1F6FEB]/10 rounded-[12px] flex items-center justify-center flex-shrink-0">
                <Mail className="w-5 h-5 text-[#1F6FEB]" />
              </div>
              <div className="flex-1">
                <h3 className="text-[#0F172A]">Email Address</h3>
              </div>
            </div>
            <p className="text-sm text-[#64748B] mb-4">Update your email for account access</p>
          </div>
          
          <div className="space-y-3">
            <div>
              <Label htmlFor="email" className="text-sm text-[#64748B] mb-1.5 block">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full"
              />
            </div>
            <Button 
              onClick={handleUpdateEmail}
              className="w-full bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-[12px]"
            >
              Update Email
            </Button>
          </div>
        </div>

        {/* Password Section */}
        <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0]">
          <div className="mb-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#FF6B6B]/10 rounded-[12px] flex items-center justify-center flex-shrink-0">
                <Lock className="w-5 h-5 text-[#FF6B6B]" />
              </div>
              <div className="flex-1">
                <h3 className="text-[#0F172A]">Password</h3>
              </div>
            </div>
            <p className="text-sm text-[#64748B] mb-4">Change your account password</p>
          </div>
          
          <div className="space-y-3">
            <div>
              <Label htmlFor="current-password" className="text-sm text-[#64748B] mb-1.5 block">
                Current Password
              </Label>
              <Input
                id="current-password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full"
              />
            </div>
            <div>
              <Label htmlFor="new-password" className="text-sm text-[#64748B] mb-1.5 block">
                New Password
              </Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full"
              />
            </div>
            <div>
              <Label htmlFor="confirm-password" className="text-sm text-[#64748B] mb-1.5 block">
                Confirm New Password
              </Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full"
              />
            </div>
            <Button 
              onClick={handleUpdatePassword}
              className="w-full bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-[12px]"
            >
              Update Password
            </Button>
          </div>
        </div>

        {/* Email Notifications Section */}
        <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0]">
          <div className="mb-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-[#2DD4BF]/10 rounded-[12px] flex items-center justify-center flex-shrink-0">
                <Bell className="w-5 h-5 text-[#2DD4BF]" />
              </div>
              <div className="flex-1">
                <h3 className="text-[#0F172A]">Email Notifications</h3>
              </div>
            </div>
            <p className="text-sm text-[#64748B] mb-4">Manage your notification preferences</p>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[#0F172A] text-[15px]">Daily Reports</p>
                <p className="text-sm text-[#64748B]">Receive your daily insights report</p>
              </div>
              <Switch
                checked={dailyReports}
                onCheckedChange={setDailyReports}
              />
            </div>
            
            <div className="border-t border-[#E2E8F0] pt-4 flex items-center justify-between">
              <div>
                <p className="text-[#0F172A] text-[15px]">Weekly Digest</p>
                <p className="text-sm text-[#64748B]">Summary of the week's trends</p>
              </div>
              <Switch
                checked={weeklyDigest}
                onCheckedChange={setWeeklyDigest}
              />
            </div>
            
            <div className="border-t border-[#E2E8F0] pt-4 flex items-center justify-between">
              <div>
                <p className="text-[#0F172A] text-[15px]">Breaking News Alerts</p>
                <p className="text-sm text-[#64748B]">Important industry updates</p>
              </div>
              <Switch
                checked={breakingNews}
                onCheckedChange={setBreakingNews}
              />
            </div>
            
            <div className="border-t border-[#E2E8F0] pt-4 flex items-center justify-between">
              <div>
                <p className="text-[#0F172A] text-[15px]">Product Updates</p>
                <p className="text-sm text-[#64748B]">New features and improvements</p>
              </div>
              <Switch
                checked={productUpdates}
                onCheckedChange={setProductUpdates}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}