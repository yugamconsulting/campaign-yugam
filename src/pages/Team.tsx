import React, { useState } from 'react';
import { useStore } from '../store/useStore';
import { UserPlus, Phone, Key, Trash2, Edit2, Download, Upload, X, Shield, MapPin } from 'lucide-react';
import { User, UserRole } from '../types';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export const TeamPage = () => {
  const { users, currentUser, addUser, updateUser, deleteUser, addToast, importData, resetWorkspace } = useStore();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState<string | null>(null);
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const isAdmin = currentUser?.role === 'Admin';

  const [newUser, setNewUser] = useState({
    name: '',
    mobile: '',
    password: '',
    location: '',
    role: 'Team Member' as UserRole
  });

  const [editUser, setEditUser] = useState({
    name: '',
    mobile: '',
    password: '',
    location: '',
    role: 'Team Member' as UserRole
  });

  const existingLocations = Array.from(new Set(users.map(u => u.location).filter(Boolean))).sort();

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (newUser.mobile.length !== 10) {
      addToast('Please enter a valid 10-digit mobile number.', 'warning');
      return;
    }
    addUser({ ...newUser, email: '' });
    setNewUser({ name: '', mobile: '', password: '', location: '', role: 'Team Member' });
    setShowAddModal(false);
    addToast('Team member added successfully.', 'success');
  };

  const handleEditOpen = (user: User) => {
    setEditUser({
      name: user.name,
      mobile: user.mobile || '',
      password: user.password || '',
      location: user.location || '',
      role: user.role
    });
    setShowEditModal(user.id);
  };

  const handleUpdateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!showEditModal) return;
    if (editUser.mobile.length !== 10) {
      addToast('Please enter a valid 10-digit mobile number.', 'warning');
      return;
    }
    updateUser(showEditModal, editUser);
    setShowEditModal(null);
    addToast('Member details updated.', 'success');
  };

  const togglePassword = (id: string) => {
    setShowPasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const exportData = () => {
    const data = JSON.stringify({
      users: useStore.getState().users,
      campaigns: useStore.getState().campaigns,
      spendEntries: useStore.getState().spendEntries,
      deletedCampaigns: useStore.getState().deletedCampaigns
    }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yugam_vault_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  return (
    <div className="space-y-10 pb-20">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-black text-brand-navy tracking-tighter italic uppercase">Team</h1>
          <p className="text-slate-500 mt-1 font-bold uppercase tracking-widest text-[9px]">Staff Directory</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="neo-btn-primary">
          <UserPlus className="w-4 h-4" />
          Add Member
        </button>
      </div>

      <div className="neo-card p-8 bg-slate-50/30 border-dashed">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h3 className="text-lg font-black text-brand-navy italic uppercase">Data Vault</h3>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">Cloud Sync & Backups</p>
          </div>
            <div className="flex gap-4">
            <button onClick={exportData} className="neo-btn-ghost text-[10px] font-black uppercase tracking-widest px-6 h-12">
              <Download className="w-4 h-4" />
              Backup Data
            </button>
            <label className="neo-btn-ghost text-[10px] font-black uppercase tracking-widest px-6 h-12 cursor-pointer">
              <Upload className="w-4 h-4" />
              Restore Data
              <input 
                type="file" 
                className="hidden" 
                accept=".json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (re) => {
                      const content = re.target?.result as string;
                      importData(content);
                    };
                    reader.readAsText(file);
                  }
                }}
              />
            </label>
            {isAdmin && (
              <button
                onClick={async () => {
                  if (!confirmReset) {
                    setConfirmReset(true);
                    addToast('Click Clear Data again to confirm.', 'warning');
                    return;
                  }
                  await resetWorkspace();
                  setConfirmReset(false);
                }}
                className={cn(
                  "text-[10px] font-black uppercase tracking-widest px-6 h-12 rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer",
                  confirmReset
                    ? "bg-rose-500 text-white shadow-lg shadow-rose-200/50"
                    : "bg-rose-50 text-rose-500 hover:bg-rose-100"
                )}
              >
                <Trash2 className="w-4 h-4" />
                {confirmReset ? 'Confirm Clear' : 'Clear Data'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Activity & Deletion Logs */}
      {isAdmin && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="neo-card p-8 bg-slate-50/50">
            <h3 className="text-xl font-black text-brand-navy italic uppercase mb-6 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-500" />
              Deletion Logs
            </h3>
            <div className="space-y-4 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
              {useStore.getState().deletedCampaigns?.length === 0 ? (
                <p className="text-xs font-bold text-slate-400 italic">No deletion records found.</p>
              ) : (
                useStore.getState().deletedCampaigns.map((log, i) => (
                  <div key={i} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-black text-brand-navy uppercase">{log.name}</p>
                      <p className="text-[8px] font-bold text-slate-400 mt-1 uppercase">Deleted by {log.deletedBy}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[9px] font-black text-rose-500 uppercase italic">{new Date(log.deletedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="neo-card p-8 bg-slate-50/50">
            <h3 className="text-xl font-black text-brand-navy italic uppercase mb-6 flex items-center gap-2">
              <Shield className="w-5 h-5 text-brand-green" />
              Member Access
            </h3>
            <div className="space-y-4 max-h-[300px] overflow-y-auto custom-scrollbar pr-2">
              {users.map((user, i) => (
                <div key={i} className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-white text-[10px]" style={{ backgroundColor: user.color }}>
                      {user.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-[10px] font-black text-brand-navy uppercase">{user.name}</p>
                      <p className="text-[8px] font-bold text-slate-400 mt-0.5">{user.role}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 bg-slate-50 rounded text-[7px] font-black text-slate-400 uppercase tracking-tighter">Verified</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {users.map((user) => (
          <div key={user.id} className="neo-card p-7 group hover:scale-[1.02] transition-all border-white/40 bg-white/40">
            <div className="flex justify-between items-start mb-6">
              <div 
                className="w-14 h-14 rounded-2xl flex items-center justify-center font-black text-white text-xl shadow-lg rotate-3 group-hover:rotate-0 transition-transform"
                style={{ backgroundColor: user.color || '#0a1128' }}
              >
                {user.name.charAt(0)}
              </div>
              <span className={cn(
                "px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-[0.2em]",
                user.role === 'Admin' ? "bg-brand-navy text-white" : "bg-slate-100 text-slate-500"
              )}>
                {user.role}
              </span>
            </div>
            
            <h3 className="text-lg font-black text-brand-navy uppercase italic tracking-tighter leading-none">{user.name}</h3>
            
            <div className="mt-5 space-y-2.5">
              <div className="flex items-center gap-2 text-slate-400">
                <Phone className="w-3.5 h-3.5" />
                <span className="text-[11px] font-bold">{user.mobile}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-400">
                <MapPin className="w-3.5 h-3.5" />
                <span className="text-[11px] font-bold">{user.location || 'Remote'}</span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-slate-50/50 rounded-xl border border-slate-100 shadow-inner mt-4">
                <div className="flex items-center gap-2">
                  <Key className="w-3 h-3 text-brand-green" />
                  <span className="text-[9px] font-black text-brand-navy tracking-widest uppercase">
                    {showPasswords[user.id] ? user.password : '••••••••'}
                  </span>
                </div>
                <button onClick={() => togglePassword(user.id)} className="text-[8px] font-black text-brand-green uppercase tracking-widest hover:underline">
                  {showPasswords[user.id] ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-2">
              <button onClick={() => handleEditOpen(user)} className="flex-1 h-10 rounded-xl bg-slate-50 text-slate-400 hover:text-brand-navy hover:bg-slate-100 transition-all font-black text-[8px] uppercase tracking-widest flex items-center justify-center gap-1.5 border border-slate-100">
                <Edit2 className="w-3 h-3" /> Edit
              </button>
              {user.id !== currentUser?.id && (
                confirmDeleteId === user.id ? (
                  <button onClick={() => { deleteUser(user.id); setConfirmDeleteId(null); }} className="flex-1 bg-rose-500 text-white rounded-xl h-10 font-black text-[8px] uppercase tracking-widest animate-pulse">
                    Confirm?
                  </button>
                ) : (
                  <button onClick={() => setConfirmDeleteId(user.id)} className="w-10 h-10 flex items-center justify-center text-rose-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all border border-transparent hover:border-rose-100">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showAddModal && (
          <Modal onClose={() => setShowAddModal(false)} title="Add Team Member">
            <form onSubmit={handleAddUser} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Input label="Full Name" value={newUser.name} onChange={v => setNewUser({...newUser, name: v})} placeholder="e.g. John Doe" />
                <Input label="Mobile Number" value={newUser.mobile} onChange={v => setNewUser({...newUser, mobile: v})} placeholder="10 Digits" />
                <Input label="Access Password" value={newUser.password} onChange={v => setNewUser({...newUser, password: v})} placeholder="Min. 6 chars" type="password" />
                <Input label="Office Location" value={newUser.location} onChange={v => setNewUser({...newUser, location: v})} placeholder="City/Office" list="locations-list" />
              </div>

              <datalist id="locations-list">
                {existingLocations.map(loc => (
                  <option key={loc} value={loc} />
                ))}
              </datalist>

              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Access Level</label>
                <div className="flex bg-slate-100 p-1 rounded-2xl">
                  {['Team Member', 'Admin'].map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setNewUser({...newUser, role: r as UserRole})}
                      className={cn(
                        "flex-1 py-3 rounded-[1.2rem] text-[10px] font-black uppercase tracking-widest transition-all",
                        newUser.role === r ? "bg-white text-brand-navy shadow-sm" : "text-slate-400"
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className="w-full neo-btn-primary py-5 uppercase tracking-widest text-[10px]">Deploy Access</button>
            </form>
          </Modal>
        )}

        {showEditModal && (
          <Modal onClose={() => setShowEditModal(null)} title="Update Member">
            <form onSubmit={handleUpdateUser} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Input label="Full Name" value={editUser.name} onChange={v => setEditUser({...editUser, name: v})} />
                <Input label="Mobile Number" value={editUser.mobile} onChange={v => setEditUser({...editUser, mobile: v})} />
                <Input label="Access Password" value={editUser.password} onChange={v => setEditUser({...editUser, password: v})} type="password" />
                <Input label="Office Location" value={editUser.location} onChange={v => setEditUser({...editUser, location: v})} />
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">Access Level</label>
                <div className="flex bg-slate-100 p-1 rounded-2xl">
                  {['Team Member', 'Admin'].map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setEditUser({...editUser, role: r as UserRole})}
                      className={cn(
                        "flex-1 py-3 rounded-[1.2rem] text-[10px] font-black uppercase tracking-widest transition-all",
                        editUser.role === r ? "bg-white text-brand-navy shadow-sm" : "text-slate-400"
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
              <button type="submit" className="w-full neo-btn-primary py-5 uppercase tracking-widest text-[10px]">Save Changes</button>
            </form>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
};

const Modal = ({ children, onClose, title }: { children: React.ReactNode, onClose: () => void, title: string }) => (
  <div className="fixed inset-0 bg-brand-navy/60 backdrop-blur-md z-[500] flex items-center justify-center p-4">
    <motion.div 
      initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
      className="bg-white rounded-[2.5rem] p-8 w-full max-w-2xl shadow-2xl relative border border-white/20"
    >
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-brand-green" />
          <h3 className="text-xl font-black text-brand-navy uppercase italic tracking-tighter">{title}</h3>
        </div>
        <button onClick={onClose} className="p-2 text-slate-300 hover:text-brand-navy transition-colors">
          <X className="w-6 h-6" />
        </button>
      </div>
      {children}
    </motion.div>
  </div>
);

const Input = ({ label, value, onChange, placeholder, type = "text", list }: { label: string, value: string, onChange: (v: string) => void, placeholder?: string, type?: string, list?: string }) => (
  <div className="space-y-1.5">
    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">{label}</label>
    <input 
      type={type}
      className="neo-input text-xs h-12"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      list={list}
    />
  </div>
);
