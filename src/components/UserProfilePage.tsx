import React, { useState, useEffect } from 'react';
import {
  UserCircle,
  Save,
  Download,
  RotateCcw,
  LogOut,
  CheckCircle2,
  BellRing,
  Mail,
  Users,
  UserPlus,
  Trash2,
  Building2,
  KeyRound,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
  Send,
  Pencil
} from 'lucide-react';
import {
  AppUser,
  EmailSystemStatus,
  FoodItem,
  HouseholdInfo,
  HouseholdMember,
  HouseholdMemberRole
} from '../types';
import { SchedulerService } from '../services/schedulerService';
import { ApiClient, type NotificationRunResult } from '../services/apiClient';
import { calculateDaysRemaining } from '../utils/expiryCalculator';
import managerAvatarFallback from '../assets/images/business_manager_avatar_1797605563828.jpg';
import {
  getRoleDisplayLabel,
  isBusinessOwner,
  normalizeBusinessRole
} from '../utils/roles';

interface UserProfilePageProps {
  user: AppUser;
  household: HouseholdInfo | null;
  householdMembers: HouseholdMember[];
  emailSystemStatus: EmailSystemStatus;
  gmailConnectedEmail?: string | null;
  connectingGmail?: boolean;
  onConnectGmail?: () => Promise<void>;
  onDisconnectGmail?: () => Promise<void>;
  onSendTestEmail: () => Promise<NotificationRunResult>;
  onSendExpiryEmails: () => Promise<NotificationRunResult>;
  foodItems: FoodItem[];
  currentDate: string;
  onSaveHouseholdMember: (input: {
    memberId?: string;
    name: string;
    email: string;
    notificationEmail?: string;
    relation?: string;
    memberRole?: HouseholdMemberRole;
    receiveExpiryAlerts: boolean;
  }) => Promise<void>;
  onDeleteHouseholdMember: (memberId: string) => Promise<void>;
  onUpdatePreferences: (payload: {
    name?: string;
    notificationEmail?: string;
    emailNotificationsEnabled?: boolean;
    expiryWarningDays?: number;
    lowStockThreshold?: number;
    notifyOnDayOfExpiry?: boolean;
    notifyOnExpired?: boolean;
    browserNotificationsEnabled?: boolean;
    householdName?: string;
    householdSize?: number;
    currency?: string;
  }) => Promise<void>;
  onResetData: () => Promise<void>;
  onExportData: () => void;
  onLogout: () => void;
}

export const UserProfilePage: React.FC<UserProfilePageProps> = ({
  user,
  household,
  householdMembers,
  emailSystemStatus,
  gmailConnectedEmail,
  connectingGmail = false,
  onConnectGmail,
  onDisconnectGmail,
  onSendTestEmail,
  onSendExpiryEmails,
  foodItems,
  currentDate,
  onSaveHouseholdMember,
  onDeleteHouseholdMember,
  onUpdatePreferences,
  onResetData,
  onExportData,
  onLogout
}) => {
  const isOwner = isBusinessOwner(user.memberRole);

  const [name, setName] = useState(user.name);
  const [notificationEmail, setNotificationEmail] = useState(user.notificationEmail || user.email);
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = useState(
    user.emailNotificationsEnabled !== false
  );
  const [businessName, setBusinessName] = useState(
    household?.name || user.householdName || ''
  );
  const [staffCapacity, setStaffCapacity] = useState(
    household?.maxMembers || user.householdSize || 10
  );
  const [currency, setCurrency] = useState(household?.currency || user.currency || '₹');
  const [expiryWarningDays, setExpiryWarningDays] = useState(user.expiryWarningDays || 7);
  const [lowStockThreshold, setLowStockThreshold] = useState(user.lowStockThreshold ?? 5);
  const [notifyOnDayOfExpiry, setNotifyOnDayOfExpiry] = useState(
    user.notifyOnDayOfExpiry !== false
  );
  const [notifyOnExpired, setNotifyOnExpired] = useState(user.notifyOnExpired !== false);
  const [browserNotificationsEnabled, setBrowserNotificationsEnabled] = useState(
    Boolean(user.browserNotificationsEnabled)
  );

  const [savedMsg, setSavedMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [recoveryCurrentPassword, setRecoveryCurrentPassword] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [recoveryCodesLoading, setRecoveryCodesLoading] = useState(false);
  const [recoveryCodesCopied, setRecoveryCodesCopied] = useState(false);
  const [recoveryCodesNotice, setRecoveryCodesNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Add Staff Member state (Owner)
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'manager' | 'staff'>('staff');
  const [newStaffTitle, setNewStaffTitle] = useState('Inventory Clerk');
  const [addingStaff, setAddingStaff] = useState(false);

  // Inline edit alert email and confirm backend dispatch state
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editingAlertEmail, setEditingAlertEmail] = useState('');
  const [confirmSendKind, setConfirmSendKind] = useState<'test' | 'expiry' | null>(null);
  const [sendingAlert, setSendingAlert] = useState(false);

  useEffect(() => {
    setName(user.name);
    setNotificationEmail(user.notificationEmail || user.email);
    setEmailNotificationsEnabled(user.emailNotificationsEnabled !== false);
    setBusinessName(household?.name || user.householdName || '');
    setStaffCapacity(household?.maxMembers || user.householdSize || 10);
    setCurrency(household?.currency || user.currency || '₹');
    setExpiryWarningDays(user.expiryWarningDays || 7);
    setLowStockThreshold(user.lowStockThreshold ?? 5);
    setNotifyOnDayOfExpiry(user.notifyOnDayOfExpiry !== false);
    setNotifyOnExpired(user.notifyOnExpired !== false);
    setBrowserNotificationsEnabled(Boolean(user.browserNotificationsEnabled));
  }, [user, household]);

  const activeAlertRecipients = householdMembers
    .filter(m => m.receiveExpiryAlerts !== false)
    .map(m => m.notificationEmail || m.email);

  const warningWindow = Math.max(1, user.expiryWarningDays || 7);
  const expiringItems = foodItems
    .filter(i => i.status === 'active' && i.quantity > 0)
    .map(i => ({ ...i, daysRemaining: calculateDaysRemaining(i.expiryDate, currentDate) }))
    .filter(i => i.daysRemaining <= warningWindow);

  const handleAddStaffMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    const cleanEmail = newStaffEmail.trim().toLowerCase();
    if (!newStaffName.trim()) {
      setSavedMsg({ type: 'error', text: 'Please enter the employee full name.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setSavedMsg({ type: 'error', text: 'Please enter a valid employee email address.' });
      return;
    }
    setAddingStaff(true);
    try {
      await onSaveHouseholdMember({
        name: newStaffName.trim(),
        email: cleanEmail,
        notificationEmail: cleanEmail,
        relation: newStaffTitle,
        memberRole: newStaffRole,
        receiveExpiryAlerts: true
      });
      setNewStaffName('');
      setNewStaffEmail('');
      setNewStaffRole('staff');
      setNewStaffTitle('Inventory Clerk');
      setSavedMsg({
        type: 'success',
        text: `Added ${cleanEmail} as ${newStaffRole === 'manager' ? 'Manager' : 'Staff Member'}. They can now register using this authorized email.`
      });
    } catch (err: any) {
      setSavedMsg({ type: 'error', text: err?.message || 'Could not add staff member.' });
    } finally {
      setAddingStaff(false);
    }
  };

  const handleChangeMemberRole = async (
    member: HouseholdMember,
    nextRole: 'manager' | 'staff'
  ) => {
    try {
      await onSaveHouseholdMember({
        memberId: member.memberId,
        name: member.name,
        email: member.email,
        notificationEmail: member.notificationEmail || member.email,
        relation: nextRole === 'manager' ? 'Store Manager' : member.relation || 'Staff Member',
        memberRole: nextRole,
        receiveExpiryAlerts: member.receiveExpiryAlerts
      });
      setSavedMsg({
        type: 'success',
        text: `Updated ${member.name}'s role to ${nextRole === 'manager' ? 'Manager' : 'Staff Member'}.`
      });
    } catch (err: any) {
      setSavedMsg({ type: 'error', text: err?.message || 'Could not update staff role.' });
    }
  };

  const handleToggleMemberAlerts = async (member: HouseholdMember) => {
    try {
      await onSaveHouseholdMember({
        memberId: member.memberId,
        name: member.name,
        email: member.email,
        notificationEmail: member.notificationEmail || member.email,
        relation: member.relation,
        memberRole: member.memberRole,
        receiveExpiryAlerts: !member.receiveExpiryAlerts
      });
    } catch (err: any) {
      setSavedMsg({ type: 'error', text: err?.message || 'Could not update staff alert toggle.' });
    }
  };

  const handleSaveMemberAlertEmail = async (member: HouseholdMember) => {
    const clean = editingAlertEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setSavedMsg({ type: 'error', text: 'Please enter a valid alert email address.' });
      return;
    }
    try {
      await onSaveHouseholdMember({
        memberId: member.memberId,
        name: member.name,
        email: member.email,
        notificationEmail: clean,
        relation: member.relation,
        memberRole: member.memberRole,
        receiveExpiryAlerts: member.receiveExpiryAlerts
      });
      setEditingMemberId(null);
      setEditingAlertEmail('');
      setSavedMsg({
        type: 'success',
        text: `Updated alert email for ${member.name} to ${clean}.`
      });
    } catch (err: any) {
      setSavedMsg({ type: 'error', text: err?.message || 'Could not update alert email.' });
    }
  };

  const handleConfirmSendAlert = async () => {
    if (!confirmSendKind) return;
    const kind = confirmSendKind;
    setConfirmSendKind(null);
    setSendingAlert(true);
    setSavedMsg(null);
    try {
      const result = kind === 'test' ? await onSendTestEmail() : await onSendExpiryEmails();
      if (result.summary.emailsSentCount > 0) {
        setSavedMsg({
          type: 'success',
          text: `Sent ${result.summary.emailsSentCount} ${kind === 'test' ? 'verification' : 'expiry alert'} email(s) to staff.`
        });
      } else if (result.summary.emailsFailedCount > 0) {
        const firstErr = result.dispatchedEmails.find(d => d.status === 'failed')?.errorMessage;
        setSavedMsg({
          type: 'error',
          text: firstErr || 'The backend email sender failed to deliver the message.'
        });
      } else if (result.summary.emailsQueuedNoSmtpCount > 0) {
        setSavedMsg({
          type: 'error',
          text:
            emailSystemStatus.setupHint ||
            'Configure backend email credentials before sending alerts.'
        });
      } else {
        setSavedMsg({
          type: 'success',
          text: 'No matching expiring batches or enabled staff recipients.'
        });
      }
    } catch (err: any) {
      setSavedMsg({ type: 'error', text: err?.message || 'Could not send alert email.' });
    } finally {
      setSendingAlert(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanNotif = notificationEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanNotif)) {
      setSavedMsg({ type: 'error', text: 'Please enter a valid notification email address.' });
      return;
    }
    setSaving(true);
    setSavedMsg(null);
    try {
      await onUpdatePreferences({
        name: name.trim() || user.name,
        notificationEmail: cleanNotif,
        emailNotificationsEnabled,
        expiryWarningDays: Number(expiryWarningDays) || 7,
        lowStockThreshold: Number(lowStockThreshold) ?? 5,
        notifyOnDayOfExpiry,
        notifyOnExpired,
        browserNotificationsEnabled,
        ...(isOwner
          ? {
              householdName: businessName.trim(),
              householdSize: Number(staffCapacity) || 10,
              currency
            }
          : {})
      });
      setSavedMsg({ type: 'success', text: 'Business settings & profile saved.' });
    } catch (err: any) {
      setSavedMsg({ type: 'error', text: err?.message || 'Failed to save preferences.' });
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateRecoveryCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryCodesNotice(null);
    if (!recoveryCurrentPassword) {
      setRecoveryCodesNotice({ type: 'error', text: 'Enter your current password to continue.' });
      return;
    }

    setRecoveryCodesLoading(true);
    try {
      const result = await ApiClient.generateRecoveryCodes(recoveryCurrentPassword);
      setRecoveryCodes(result.codes);
      setRecoveryCurrentPassword('');
      setRecoveryCodesCopied(false);
      setRecoveryCodesNotice({ type: 'success', text: result.message });
    } catch (err: any) {
      setRecoveryCodesNotice({
        type: 'error',
        text: err?.message || 'Could not generate recovery codes.'
      });
    } finally {
      setRecoveryCodesLoading(false);
    }
  };

  const handleCopyRecoveryCodes = async () => {
    if (!recoveryCodes?.length) return;
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      setRecoveryCodesCopied(true);
    } catch {
      setRecoveryCodesNotice({
        type: 'error',
        text: 'Could not copy the codes. Select and copy them manually.'
      });
    }
  };

  const handleEnableBrowserAlerts = async () => {
    if (!browserNotificationsEnabled) {
      const perm = await SchedulerService.requestBrowserPermission();
      setBrowserNotificationsEnabled(perm === 'granted');
      if (perm !== 'granted') {
        setSavedMsg({
          type: 'error',
          text: 'Browser notification permission was denied by browser settings.'
        });
      }
    } else {
      setBrowserNotificationsEnabled(false);
    }
  };

  return (
    <div className="space-y-6 pb-10 max-w-4xl">
      <div className="pb-3 border-b border-emerald-100">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
          <UserCircle className="w-5 h-5 text-emerald-700" />
          <span>Business Profile, Staff &amp; Role Settings</span>
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage supermarket workspace details, employee roles (Owner / Manager / Staff), and alert settings
        </p>
      </div>

      {savedMsg && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
            savedMsg.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          {savedMsg.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          )}
          <span>{savedMsg.text}</span>
        </div>
      )}

      {/* Supermarket Workspace Card */}
      <div className="bg-white rounded-xl border border-emerald-200 p-5 text-xs">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-emerald-700" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                {household?.name || user.householdName || 'Supermarket Store'}
              </h2>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                Supermarket
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                {getRoleDisplayLabel(user.memberRole)}
              </span>
            </div>
            <p className="text-slate-500 mt-0.5">
              Isolated supermarket inventory workspace. Add employees to the directory below so they can register and sign in with their pre-authorized work email.
            </p>
          </div>
        </div>
      </div>

      {/* Staff Accounts & Role Assignment */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Employees &amp; Staff Directory ({householdMembers.length} /{' '}
                {household?.maxMembers || user.householdSize})
              </h2>
              <p className="text-[11px] text-slate-500">
                Manage Manager &amp; Staff roles and expiry notification subscriptions
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800">
            <Mail className="w-3 h-3" />
            <span>{activeAlertRecipients.length} Active Alert Recipients</span>
          </span>
        </div>

        {/* Send Alert Controls */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] text-slate-600 truncate max-w-md">
              Staff Alert Recipients ({activeAlertRecipients.length}):{' '}
              <span className="font-semibold text-slate-800">
                {activeAlertRecipients.join(', ') || 'None enabled'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={sendingAlert || activeAlertRecipients.length === 0}
                onClick={() => setConfirmSendKind('test')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-[11px] cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3 h-3" />
                <span>{sendingAlert ? 'Sending...' : 'Send Test Alert'}</span>
              </button>
              {expiringItems.length > 0 && (
                <button
                  type="button"
                  disabled={sendingAlert || activeAlertRecipients.length === 0}
                  onClick={() => setConfirmSendKind('expiry')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[11px] cursor-pointer disabled:opacity-50"
                >
                  <BellRing className="w-3 h-3" />
                  <span>Send Expiry Alert ({expiringItems.length})</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Staff List */}
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
          {householdMembers.length === 0 ? (
            <div className="p-4 text-center text-slate-400">No staff accounts found.</div>
          ) : (
            householdMembers.map(member => {
              const isSelf =
                member.userId === user.id ||
                member.email.toLowerCase() === user.email.toLowerCase();
              const normalizedRole = normalizeBusinessRole(member.memberRole);
              const memberIsOwner = normalizedRole === 'business_owner';
              const canToggle = isOwner || isSelf;
              const isEditingThis = editingMemberId === member.memberId;

              return (
                <div
                  key={member.memberId}
                  className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900">{member.name}</span>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800">
                        {getRoleDisplayLabel(member.memberRole)}
                      </span>
                      {member.relation && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {member.relation}
                        </span>
                      )}
                      {member.hasAccount ? (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-sky-50 text-sky-700">
                          Active Account
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-amber-50 text-amber-800">
                          Pending Sign-Up
                        </span>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                        <input
                          type="email"
                          value={editingAlertEmail}
                          onChange={e => setEditingAlertEmail(e.target.value)}
                          placeholder="Alert email address"
                          className="px-2.5 py-1 border border-emerald-300 rounded-md text-xs bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveMemberAlertEmail(member)}
                          className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMemberId(null);
                            setEditingAlertEmail('');
                          }}
                          className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 text-[11px] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="text-slate-500 truncate mt-0.5 flex items-center gap-1.5">
                        <span className="truncate">
                          Login: {member.email} · Alerts: {member.notificationEmail || member.email}
                        </span>
                        {canToggle && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMemberId(member.memberId);
                              setEditingAlertEmail(member.notificationEmail || member.email);
                            }}
                            className="p-0.5 text-slate-400 hover:text-emerald-700 cursor-pointer shrink-0"
                            title="Edit alert email address"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isOwner && !memberIsOwner && (
                      <select
                        value={normalizedRole === 'manager' ? 'manager' : 'staff'}
                        onChange={e =>
                          handleChangeMemberRole(member, e.target.value as 'manager' | 'staff')
                        }
                        aria-label={`Role for ${member.name}`}
                        className="px-2 py-1 rounded-md border border-slate-200 bg-white text-[11px] font-semibold text-slate-700"
                      >
                        <option value="staff">Staff Member</option>
                        <option value="manager">Manager</option>
                      </select>
                    )}

                    <button
                      type="button"
                      disabled={!canToggle}
                      onClick={() => handleToggleMemberAlerts(member)}
                      className={`px-2.5 py-1 rounded-md font-semibold text-[11px] transition-colors ${
                        canToggle ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
                      } ${
                        member.receiveExpiryAlerts
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {member.receiveExpiryAlerts ? 'Alerts: On' : 'Alerts: Off'}
                    </button>

                    {isOwner && !memberIsOwner && !isSelf && (
                      <button
                        type="button"
                        onClick={() => onDeleteHouseholdMember(member.memberId)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                        title="Remove staff member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Add Staff Member Form (Owner only) */}
        {isOwner && (
          <form
            onSubmit={handleAddStaffMember}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1"
          >
            <div className="sm:col-span-3">
              <input
                type="text"
                value={newStaffName}
                onChange={e => setNewStaffName(e.target.value)}
                placeholder="Employee name"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <input
                type="email"
                value={newStaffEmail}
                onChange={e => setNewStaffEmail(e.target.value)}
                placeholder="staff@business.com"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="sm:col-span-2">
              <select
                value={newStaffRole}
                onChange={e => setNewStaffRole(e.target.value as 'manager' | 'staff')}
                className="w-full px-2 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="staff">Staff Member</option>
                <option value="manager">Manager</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <select
                value={newStaffTitle}
                onChange={e => setNewStaffTitle(e.target.value)}
                className="w-full px-2 py-2 border border-slate-300 rounded-lg bg-white"
              >
                <option value="Inventory Clerk">Inventory Clerk</option>
                <option value="Store Manager">Store Manager</option>
                <option value="Aisle Supervisor">Aisle Supervisor</option>
                <option value="Cashier">Cashier</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={addingStaff}
                className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg cursor-pointer disabled:opacity-50"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{addingStaff ? 'Adding...' : 'Add Staff'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Business Settings & Personal Alert Preferences Form */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs"
      >
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
          <img
            src={user.avatar || managerAvatarFallback}
            alt={user.name}
            className="w-12 h-12 rounded-full object-cover border border-emerald-200"
          />
          <div>
            <div className="text-sm font-bold text-slate-900">{user.name}</div>
            <div className="text-xs text-slate-500">
              {user.email} · {getRoleDisplayLabel(user.memberRole)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Notification Email Address
            </label>
            <input
              type="email"
              required
              value={notificationEmail}
              onChange={e => setNotificationEmail(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          {isOwner && (
            <>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Supermarket Name</label>
                <input
                  type="text"
                  value={businessName}
                  onChange={e => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Staff Cap</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={staffCapacity}
                    onChange={e => setStaffCapacity(parseInt(e.target.value, 10) || 1)}
                    className="w-full px-2 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Currency</label>
                  <select
                    value={currency}
                    onChange={e => setCurrency(e.target.value)}
                    className="w-full px-2 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="₹">₹ INR</option>
                    <option value="$">$ USD</option>
                    <option value="€">€ EUR</option>
                  </select>
                </div>
              </div>
            </>
          )}

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Expiry Warning Lead Time (Days)
            </label>
            <input
              type="number"
              min="1"
              max="30"
              value={expiryWarningDays}
              onChange={e => setExpiryWarningDays(parseInt(e.target.value, 10) || 7)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Default Low-Stock Alert Quantity
            </label>
            <input
              type="number"
              min="0"
              step="any"
              value={lowStockThreshold}
              onChange={e => setLowStockThreshold(parseFloat(e.target.value) || 0)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-100">
          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={emailNotificationsEnabled}
              onChange={e => setEmailNotificationsEnabled(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600"
            />
            <span className="font-semibold">Receive Expiry Email Alerts</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={notifyOnDayOfExpiry}
              onChange={e => setNotifyOnDayOfExpiry(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600"
            />
            <span>Notify on Expiry Day</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={notifyOnExpired}
              onChange={e => setNotifyOnExpired(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600"
            />
            <span>Notify when Expired</span>
          </label>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-slate-100">
          <div className="flex items-center gap-2">
            <BellRing className="w-4 h-4 text-emerald-700" />
            <div>
              <div className="font-semibold text-slate-800">Browser Reminder Notifications</div>
              <div className="text-[11px] text-slate-500">
                Notify in browser when packaged batches approach expiry or drop low in stock
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEnableBrowserAlerts}
            className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              browserNotificationsEnabled
                ? 'bg-emerald-700 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {browserNotificationsEnabled ? 'Enabled' : 'Enable'}
          </button>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Business & Profile Settings'}</span>
          </button>
        </div>
      </form>

      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 text-xs">
        <div className="flex items-start gap-3">
          <KeyRound className="w-5 h-5 text-emerald-700 shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-slate-900">Account Recovery Codes</h2>
            <p className="mt-1 text-slate-500">
              Generate or replace one-time recovery codes while signed in. Your current password is
              required.
            </p>
          </div>
        </div>

        {recoveryCodesNotice && (
          <div
            role={recoveryCodesNotice.type === 'error' ? 'alert' : 'status'}
            className={`p-3 rounded-lg border ${
              recoveryCodesNotice.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            {recoveryCodesNotice.text}
          </div>
        )}

        <form onSubmit={handleGenerateRecoveryCodes} className="flex flex-col sm:flex-row gap-2">
          <input
            type="password"
            autoComplete="current-password"
            value={recoveryCurrentPassword}
            onChange={e => setRecoveryCurrentPassword(e.target.value)}
            placeholder="Current password"
            aria-label="Current password to generate recovery codes"
            className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
            required
          />
          <button
            type="submit"
            disabled={recoveryCodesLoading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold rounded-lg cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recoveryCodesLoading ? 'animate-spin' : ''}`} />
            <span>{recoveryCodesLoading ? 'Generating...' : 'Generate / Regenerate Codes'}</span>
          </button>
        </form>

        {recoveryCodes && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-amber-950">
                Save these codes now. They will only be shown this time.
              </p>
              <button
                type="button"
                onClick={handleCopyRecoveryCodes}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-amber-300 text-amber-900 font-semibold cursor-pointer"
              >
                {recoveryCodesCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{recoveryCodesCopied ? 'Copied' : 'Copy codes'}</span>
              </button>
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-slate-800">
              {recoveryCodes.map(code => (
                <li key={code} className="rounded bg-white/80 px-3 py-2 select-all">
                  {code}
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      {/* Data Backup & Account Actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs">
        <h2 className="text-sm font-bold text-slate-900">Backup &amp; Session Controls</h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onExportData}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 hover:bg-slate-50 rounded-lg font-medium text-slate-700 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Business Snapshot JSON</span>
          </button>

          {isOwner && (
            <button
              type="button"
              onClick={onResetData}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-amber-200 hover:bg-amber-50 rounded-lg font-medium text-amber-800 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Business Inventory</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-rose-200 hover:bg-rose-50 rounded-lg font-medium text-rose-700 cursor-pointer ml-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmSendKind && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">
                  {confirmSendKind === 'test'
                    ? 'Confirm Verification Alert Email'
                    : 'Confirm Staff Expiry Alert Email'}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Send{' '}
                  {confirmSendKind === 'test'
                    ? 'a connection verification email'
                    : `an expiry alert email covering ${expiringItems.length} packaged batch(es)`}{' '}
                  to <strong>{activeAlertRecipients.length}</strong> enabled staff member(s):
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-700 space-y-1 max-h-28 overflow-y-auto">
              {activeAlertRecipients.map(email => (
                <div key={email} className="font-medium truncate">
                  • {email}
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSendKind(null)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmSendAlert}
                className="px-4 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer disabled:opacity-50"
              >
                Confirm &amp; Send
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
