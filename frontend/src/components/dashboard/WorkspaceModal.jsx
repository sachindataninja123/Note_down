import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import {
  addWorkspace,
  inviteMember,
  deleteMember,
  removeWorkspace,
} from "../../features/workspaces/workspaceSlice";
import Modal, { ModalHeader } from "../Modal";
import Button from "../ui/Button";

const inputClass =
  "w-full bg-subtle border border-line rounded-xl px-3.5 py-2.5 text-[13px] text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface transition";
const labelClass = "block text-[11px] font-semibold text-ink-400 uppercase tracking-wide mb-1.5";

export default function WorkspaceModal({ isOpen, onClose }) {
  const dispatch = useDispatch();
  const { workspaces, currentWorkspace } = useSelector((state) => state.workspaces);
  const { user } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState("create");
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Sync selected workspace when modal opens or active workspace changes
  useEffect(() => {
    if (currentWorkspace) {
      setSelectedWorkspaceId(currentWorkspace._id);
    } else if (workspaces.length > 0) {
      setSelectedWorkspaceId(workspaces[0]._id);
    }
  }, [currentWorkspace, workspaces, isOpen]);

  // Target workspace being actively managed in this modal
  const targetWorkspace = workspaces.find((w) => w._id === selectedWorkspaceId) || currentWorkspace;
  const isOwner = targetWorkspace?.owner?._id === user?._id || targetWorkspace?.owner === user?._id;

  const resetAndClose = () => {
    setConfirmingDelete(false);
    onClose();
  };

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Workspace name is required");
      return;
    }

    setIsSubmitting(true);
    const promise = dispatch(addWorkspace({ name: name.trim(), description })).unwrap();

    toast.promise(promise, {
      loading: "Creating workspace...",
      success: (data) => `Workspace "${data.data.name}" created!`,
      error: (err) => err || "Failed to create workspace",
    });

    try {
      await promise;
      setName("");
      setDescription("");
      resetAndClose();
    } catch {
      // Handled by toast
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) {
      toast.error("Please provide a valid email");
      return;
    }
    if (!targetWorkspace) return;

    const promise = dispatch(
      inviteMember({ workspaceId: targetWorkspace._id, email: inviteEmail.trim(), role: inviteRole })
    ).unwrap();

    toast.promise(promise, {
      loading: `Inviting ${inviteEmail}...`,
      success: `User invited to ${targetWorkspace.name}!`,
      error: (err) => err || "Failed to invite user",
    });

    try {
      await promise;
      setInviteEmail("");
    } catch {
      // Handled by toast
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!targetWorkspace) return;
    const promise = dispatch(deleteMember({ workspaceId: targetWorkspace._id, memberId })).unwrap();
    toast.promise(promise, {
      loading: "Removing member...",
      success: `Removed from ${targetWorkspace.name}`,
      error: (err) => err || "Failed to remove member",
    });
  };

  const handleDeleteWorkspace = async () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    if (!targetWorkspace) return;

    setIsDeleting(true);
    const promise = dispatch(removeWorkspace(targetWorkspace._id)).unwrap();

    toast.promise(promise, {
      loading: `Deleting "${targetWorkspace.name}"...`,
      success: `"${targetWorkspace.name}" and its tasks were deleted`,
      error: (err) => err || "Failed to delete workspace",
    });

    try {
      await promise;
      resetAndClose();
    } catch {
      // Handled by toast
    } finally {
      setIsDeleting(false);
      setConfirmingDelete(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={resetAndClose} size="md">
      <ModalHeader title="Workspace Settings" onClose={resetAndClose} />
      <div className="px-6 pb-6 space-y-5">
        
        {/* Tab Controls */}
        <div className="flex bg-subtle p-1 rounded-xl border border-line">
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === "create" ? "bg-brand-600 text-white shadow-xs" : "text-ink-600 hover:text-ink-900"
            }`}
          >
            Create Workspace
          </button>
          <button
            type="button"
            onClick={() => {
              if (workspaces.length === 0) {
                toast.error("No workspaces found. Create one first!");
                return;
              }
              setActiveTab("members");
            }}
            className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === "members" ? "bg-brand-600 text-white shadow-xs" : "text-ink-600 hover:text-ink-900"
            }`}
          >
            Manage Team
          </button>
        </div>

        {/* TAB 1: Create Workspace */}
        {activeTab === "create" && (
          <form onSubmit={handleCreateWorkspace} className="space-y-4">
            <div>
              <label className={labelClass}>Workspace Name</label>
              <input
                type="text"
                placeholder="e.g., Engineering Team, Product Launch"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Description (Optional)</label>
              <textarea
                rows="2"
                placeholder="Brief purpose of this team workspace..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <Button variant="secondary" size="sm" onClick={resetAndClose}>
                Cancel
              </Button>
              <Button type="submit" size="sm" loading={isSubmitting}>
                Create Workspace
              </Button>
            </div>
          </form>
        )}

        {/* TAB 2: Manage Workspace & Team */}
        {activeTab === "members" && (
          <div className="space-y-4">
            {/* Workspace Selector Dropdown (Allows switching which workspace to manage even when starting from Personal) */}
            <div>
              <label className={labelClass}>Select Workspace to Manage</label>
              <select
                value={selectedWorkspaceId}
                onChange={(e) => {
                  setSelectedWorkspaceId(e.target.value);
                  setConfirmingDelete(false);
                }}
                className={inputClass}
              >
                {workspaces.map((w) => (
                  <option key={w._id} value={w._id}>
                    {w.name} {w._id === currentWorkspace?._id ? "(Active)" : ""}
                  </option>
                ))}
              </select>
            </div>

            {targetWorkspace && (
              <>
                {/* Invite Form (Owner Only) */}
                {isOwner && (
                  <form onSubmit={handleInviteMember} className="flex gap-2">
                    <input
                      type="email"
                      placeholder="teammate@example.com"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="flex-1 bg-subtle border border-line rounded-xl px-3 py-2 text-xs text-ink-900 placeholder:text-ink-400 outline-none focus:border-brand-600 focus:bg-surface"
                    />
                    <select
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      className="bg-subtle border border-line rounded-xl px-2 py-2 text-xs text-ink-900 outline-none"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <Button type="submit" size="sm">
                      Invite
                    </Button>
                  </form>
                )}

                {/* Member List */}
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  <span className="text-[11px] font-semibold text-ink-400 uppercase tracking-wide block">
                    Members ({targetWorkspace.members?.length || 1})
                  </span>
                  {targetWorkspace.members?.map((m) => (
                    <div
                      key={m.user?._id || m._id}
                      className="flex items-center justify-between bg-subtle p-2.5 rounded-xl border border-line"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-canvas flex items-center justify-center font-bold text-[10px] text-ink-600 border border-line">
                          {m.user?.name ? m.user.name[0].toUpperCase() : "U"}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-ink-900">{m.user?.name || "Member"}</p>
                          <p className="text-[10px] text-ink-400">{m.user?.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-canvas text-ink-600 border border-line">
                          {m.role}
                        </span>
                        {isOwner && m.user?._id !== user?._id && (
                          <button
                            type="button"
                            onClick={() => handleRemoveMember(m.user?._id)}
                            className="text-ink-400 hover:text-danger-600 text-xs px-1 cursor-pointer"
                            title="Remove member"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Danger Zone: Delete Workspace */}
                {isOwner && (
                  <div className="border border-danger-50 bg-danger-50 rounded-xl p-3.5 space-y-2">
                    <p className="text-xs font-semibold text-danger-600">Danger zone</p>
                    <p className="text-[11px] text-ink-600 leading-relaxed">
                      Permanently removes <span className="font-semibold text-ink-900">"{targetWorkspace.name}"</span> and all tasks within it.
                    </p>
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={handleDeleteWorkspace}
                        disabled={isDeleting}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                          confirmingDelete
                            ? "bg-danger-600 text-white hover:opacity-90"
                            : "bg-surface border border-danger-50 text-danger-600 hover:opacity-90"
                        }`}
                      >
                        {isDeleting
                          ? "Deleting..."
                          : confirmingDelete
                          ? `Confirm Delete`
                          : "Delete workspace"}
                      </button>
                      {confirmingDelete && !isDeleting && (
                        <button
                          type="button"
                          onClick={() => setConfirmingDelete(false)}
                          className="text-xs font-semibold text-ink-400 hover:text-ink-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}