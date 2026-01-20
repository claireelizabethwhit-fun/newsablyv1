import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Mail, Lock, Bell, Loader2, Trash2, AlertTriangle } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from './ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog';

export interface ManageAccountViewProps {
  onBack: (enabledNotifications?: boolean) => void;
  scrollToEmailSection?: boolean;
  onEmailEnabled?: () => void;
  onLogout?: () => void;
}

export function ManageAccountView({ onBack, scrollToEmailSection, onEmailEnabled, onLogout }: ManageAccountViewProps) {
  const emailSectionRef = React.useRef<HTMLDivElement>(null);
  const [hasEnabledNotification, setHasEnabledNotification] = React.useState(false);
  const [email, setEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [loadingUser, setLoadingUser] = useState(true);
  
  const [dailyReports, setDailyReports] = useState(false);
  const [weeklyDigest, setWeeklyDigest] = useState(false);
  const [breakingNews, setBreakingNews] = useState(false);
  const [productUpdates, setProductUpdates] = useState(false);
  const [showNotificationDialog, setShowNotificationDialog] = useState(false);
  const [selectedNotification, setSelectedNotification] = useState('');
  const [showDeleteDialog1, setShowDeleteDialog1] = useState(false);
  const [showDeleteDialog2, setShowDeleteDialog2] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const notificationDisplayMap: Record<string, string> = {
    'daily_reports': 'Daily Reports',
    'weekly_digest': 'Weekly Digests',
    'breaking_news_alerts': 'Breaking News Alerts',
    'product_updates': 'Product Updates',
  };

  const handleNotificationToggle = async (featureName: string, setter: (value: boolean) => void, currentValue: boolean) => {
    if (!currentValue) {
      setSelectedNotification(featureName);
      setShowNotificationDialog(true);
      setHasEnabledNotification(true);
      onEmailEnabled?.();
      try {
        await fetch('/api/track/feature-interest', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ featureName }),
        });
      } catch (error) {
        console.error('Failed to track feature interest:', error);
      }
    }
  };

  const handleBack = () => {
    onBack(hasEnabledNotification);
  };

  const handleDeleteAccountStep1 = () => {
    setShowDeleteDialog1(true);
  };

  const handleDeleteAccountStep2 = () => {
    setShowDeleteDialog1(false);
    setShowDeleteDialog2(true);
  };

  const handleDeleteAccountConfirm = async (e: React.MouseEvent) => {
    e.preventDefault();
    
    console.log('[DELETE-ACCOUNT] Starting delete request...');
    setDeletingAccount(true);
    
    try {
      console.log('[DELETE-ACCOUNT] Sending DELETE /api/account request...');
      const response = await fetch('/api/account', {
        method: 'DELETE',
        credentials: 'include',
      });
      
      console.log('[DELETE-ACCOUNT] Response received:', {
        status: response.status,
        ok: response.ok,
      });
      
      if (response.ok) {
        console.log('[DELETE-ACCOUNT] Success - closing dialog and logging out');
        toast.success('Your account has been deleted.');
        setShowDeleteDialog2(false);
        setDeletingAccount(false);
        onLogout?.();
      } else {
        const data = await response.json();
        console.error('[DELETE-ACCOUNT] Server error:', data);
        toast.error(data.message || 'Failed to delete account');
        setDeletingAccount(false);
      }
    } catch (error) {
      console.error('[DELETE-ACCOUNT] Network/fetch error:', error);
      toast.error('An error occurred while deleting your account. Please try again.');
      setDeletingAccount(false);
    }
  };

  useEffect(() => {
    if (scrollToEmailSection && emailSectionRef.current) {
      setTimeout(() => {
        emailSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [scrollToEmailSection]);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch('/api/auth/me', {
          credentials: 'include',
        });
        if (response.ok) {
          const data = await response.json();
          setEmail(data.email || '');
        }
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setLoadingUser(false);
      }
    };
    fetchUser();
  }, []);

  const handleUpdateEmail = async () => {
    if (!emailPassword) {
      toast.error('Please enter your current password to update your email.');
      return;
    }

    setLoadingEmail(true);
    try {
      const response = await fetch('/api/auth/email', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ newEmail: email, currentPassword: emailPassword }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.success('Your email address has been updated successfully.');
        setEmailPassword('');
      } else {
        toast.error(data.message || 'Failed to update email');
      }
    } catch (error) {
      toast.error('An error occurred while updating your email.');
    } finally {
      setLoadingEmail(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Please fill in all password fields.');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('New password and confirmation must match.');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }

    setLoadingPassword(true);
    try {
      const response = await fetch('/api/auth/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        toast.success('Your password has been updated successfully.');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast.error(data.message || 'Failed to update password');
      }
    } catch (error) {
      toast.error('An error occurred while updating your password.');
    } finally {
      setLoadingPassword(false);
    }
  };

  return (
    <div className="px-5 lg:px-6 pt-8 pb-6">
      <div className="mb-8">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBack}
          className="text-[#1F6FEB] hover:bg-[#1F6FEB]/5 -ml-2 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Report
        </Button>
        
        <h2 className="text-[#0F172A] mb-2">Manage Account</h2>
        <p className="text-[#64748B]">Update your account settings and preferences</p>
      </div>

      <div className="space-y-5">
        <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0] shadow-sm">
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
                disabled={loadingUser}
              />
            </div>
            <div>
              <Label htmlFor="email-password" className="text-sm text-[#64748B] mb-1.5 block">
                Current Password
              </Label>
              <Input
                id="email-password"
                type="password"
                value={emailPassword}
                onChange={(e) => setEmailPassword(e.target.value)}
                placeholder="Enter password to confirm"
                className="w-full"
              />
            </div>
            <Button 
              onClick={handleUpdateEmail}
              disabled={loadingEmail || loadingUser}
              className="w-full bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-[12px]"
            >
              {loadingEmail ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Email'
              )}
            </Button>
          </div>
        </div>

        <div className="bg-white rounded-[20px] p-6 border border-[#E2E8F0] shadow-sm">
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
              disabled={loadingPassword}
              className="w-full bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-[12px]"
            >
              {loadingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Updating...
                </>
              ) : (
                'Update Password'
              )}
            </Button>
          </div>
        </div>

        <div ref={emailSectionRef} className="bg-white rounded-[20px] p-6 border border-[#E2E8F0] shadow-sm">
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
                onCheckedChange={() => handleNotificationToggle('daily_reports', setDailyReports, dailyReports)}
              />
            </div>
            
            <div className="border-t border-[#E2E8F0] pt-4 flex items-center justify-between">
              <div>
                <p className="text-[#0F172A] text-[15px]">Weekly Digest</p>
                <p className="text-sm text-[#64748B]">Summary of the week's trends</p>
              </div>
              <Switch
                checked={weeklyDigest}
                onCheckedChange={() => handleNotificationToggle('weekly_digest', setWeeklyDigest, weeklyDigest)}
              />
            </div>
            
            <div className="border-t border-[#E2E8F0] pt-4 flex items-center justify-between">
              <div>
                <p className="text-[#0F172A] text-[15px]">Breaking News Alerts</p>
                <p className="text-sm text-[#64748B]">Important industry updates</p>
              </div>
              <Switch
                checked={breakingNews}
                onCheckedChange={() => handleNotificationToggle('breaking_news_alerts', setBreakingNews, breakingNews)}
              />
            </div>
            
            <div className="border-t border-[#E2E8F0] pt-4 flex items-center justify-between">
              <div>
                <p className="text-[#0F172A] text-[15px]">Product Updates</p>
                <p className="text-sm text-[#64748B]">New features and improvements</p>
              </div>
              <Switch
                checked={productUpdates}
                onCheckedChange={() => handleNotificationToggle('product_updates', setProductUpdates, productUpdates)}
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-[20px] p-6 border border-red-200 shadow-sm">
          <div className="mb-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-50 rounded-[12px] flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5 text-red-500" />
              </div>
              <div className="flex-1">
                <h3 className="text-[#0F172A]">Delete Account</h3>
              </div>
            </div>
            <p className="text-sm text-[#64748B] mb-4">
              Permanently delete your account and all associated data. This action cannot be undone.
            </p>
          </div>
          
          <Button 
            variant="outline"
            onClick={handleDeleteAccountStep1}
            className="w-full border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 rounded-[12px]"
          >
            Delete My Account
          </Button>
        </div>
      </div>

      {/* Notification Coming Soon Dialog */}
      <Dialog open={showNotificationDialog} onOpenChange={setShowNotificationDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Coming Soon</DialogTitle>
            <DialogDescription className="pt-2">
              {notificationDisplayMap[selectedNotification]} aren't yet available but we're working on it and will let you know when they are.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end pt-4">
            <Button 
              onClick={() => setShowNotificationDialog(false)}
              className="bg-[#1F6FEB] hover:bg-[#1557c0] text-white rounded-full px-6"
            >
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Account Confirmation - Step 1 */}
      <AlertDialog open={showDeleteDialog1} onOpenChange={setShowDeleteDialog1}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              Delete Account?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete your account? This will permanently remove your profile, preferences, and all your reports.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccountStep2}
              style={{ backgroundColor: '#dc2626', color: 'white' }}
              className="hover:bg-red-700"
            >
              Yes, Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Account Confirmation - Step 2 (Final) */}
      <AlertDialog open={showDeleteDialog2} onOpenChange={setShowDeleteDialog2}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              This Cannot Be Undone
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>This is your final confirmation. Once deleted:</p>
              <ul className="list-disc list-inside text-sm space-y-1 mt-2">
                <li>Your account will be permanently deleted</li>
                <li>All your reports and data will be erased</li>
                <li>You will not be able to recover any information</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletingAccount}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteAccountConfirm}
              disabled={deletingAccount}
              style={{ backgroundColor: '#dc2626', color: 'white' }}
              className="hover:bg-red-700"
            >
              {deletingAccount ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete Permanently'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
