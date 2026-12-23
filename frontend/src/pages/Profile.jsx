import { useState, useRef, useSyncExternalStore } from "react";
import { useDispatch, useSelector } from "react-redux";
import AppShell from "../components/layout/AppShell";
import toast from "react-hot-toast";
import { Moon, Sun, Trash2 } from "lucide-react";
import {
  changePassword,
  deleteAccount,
  deleteProfileImg,
  updateProfileImg,
} from "../features/auth/authSlice";
import NotificationPreferences from "../components/settings/NotificationPrefrences";
import Modal, { ModalHeader } from "../components/Modal";
import Button from "../components/ui/Button";
import { getTheme, setTheme, subscribeTheme } from "../utils/theme";

export default function Profile() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const fileInputRef = useRef(null);
  const theme = useSyncExternalStore(subscribeTheme, getTheme, () => "light");

  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const profileImage = user?.profilePic?.url;

  const [passwordData, setPasswordData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);

  const getInitials = (name) => {
    if (!name) return "TP";
    return name
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  const handleInputChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    const { oldPassword, newPassword, confirmPassword } = passwordData;

    if (!oldPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all password fields");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New password and confirm password do not match");
      return;
    }

    if (oldPassword === newPassword) {
      toast.error("New password must be different from current password");
      return;
    }

    setIsSubmitting(true);
    const promise = dispatch(
      changePassword({ oldPassword, newPassword }),
    ).unwrap();

    toast.promise(promise, {
      loading: "Updating password...",
      success: "Password changed successfully! Other sessions logged out.",
      error: (err) => err || "Failed to update password",
    });

    try {
      await promise;
      setPasswordData({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch {
      // Handled by toast
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/webp", "image/gif"];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Only PNG, JPG, WEBP and GIF images are allowed");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size cannot exceed 5MB");
      e.target.value = "";
      return;
    }

    const formData = new FormData();

    formData.append("profilePic", file);
    try {
      setIsUploading(true);
      await dispatch(updateProfileImg(formData)).unwrap();
      toast.success("Profile image updated successfully");
    } catch (error) {
      toast.error(
        typeof error === "string" ? error : "Failed to update profile image",
      );
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleDeleteImage = async () => {
    try {
      setIsDeleting(true);
      await dispatch(deleteProfileImg()).unwrap();
      toast.success("Profile image removed successfully");
    } catch (error) {
      toast.error(
        typeof error === "string" ? error : "Failed to delete profile image",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      toast.error("Please enter your password to confirm");
      return;
    }

    setIsDeletingAccount(true);
    try {
      await dispatch(deleteAccount(deletePassword)).unwrap();
      toast.success("Your account and all data have been deleted");
      setDeleteModalOpen(false);
    } catch (err) {
      toast.error(err || "Failed to delete account");
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <AppShell title="Settings">
      {/* Main Container */}
      <div className="max-w-4xl space-y-6 sm:space-y-8">
        {/* User Profile Header Card */}

        <section className="bg-surface rounded-3xl border border-line p-6 sm:p-8 shadow-card flex flex-col sm:flex-row items-center sm:items-start gap-5 sm:gap-6 text-center sm:text-left">
          {/* Profile Image */}

          <div className="relative shrink-0">
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-3xl overflow-hidden bg-linear-to-br from-[#432DD7] to-[#6654E8] flex items-center justify-center text-white text-2xl sm:text-3xl font-extrabold shadow-lg shadow-[#432DD7]/20">
              {profileImage ? (
                <img
                  src={profileImage}
                  alt="Profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                getInitials(user?.name)
              )}
            </div>

            {/* Active Status */}

            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-3 border-surface" />
          </div>

          {/* User Information */}

          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink-900 truncate">
                {user?.name || "TaskPulse User"}
              </h1>

              <span className="inline-flex self-center sm:self-auto items-center px-2 py-0.5 rounded-md bg-brand-50 text-brand-600 text-[10px] font-bold uppercase tracking-wider border border-brand-100">
                Active Member
              </span>
            </div>

            <p className="text-xs sm:text-sm text-ink-400 truncate">
              {user?.email}
            </p>

            <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-2">
              <span className="text-[11px] font-medium bg-canvas border border-line text-ink-600 px-2.5 py-1 rounded-lg">
                Personal Space
              </span>

              <span className="text-[11px] font-medium bg-canvas border border-line text-ink-600 px-2.5 py-1 rounded-lg">
                JWT Authenticated
              </span>
            </div>

            {/* Profile Image Actions */}

            <div className="pt-4 flex flex-wrap justify-center sm:justify-start gap-3">
              {/* Upload / Change Button */}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleImageUpload}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading || isDeleting}
                className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {isUploading
                  ? "Uploading..."
                  : profileImage
                    ? "Change Photo"
                    : "Upload Photo"}
              </button>

              {/* Delete Button */}

              {profileImage && (
                <button
                  type="button"
                  onClick={handleDeleteImage}
                  disabled={isUploading || isDeleting}
                  className="px-4 py-2 rounded-xl border border-danger-50 text-danger-600 hover:bg-danger-50 text-xs font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isDeleting ? "Removing..." : "Remove Photo"}
                </button>
              )}
            </div>

            <p className="text-[10px] text-ink-400 pt-1">
              PNG, JPG, WEBP or GIF · Maximum size 5MB
            </p>
          </div>
        </section>

        {/* Appearance Theme Card */}
        <section className="bg-surface rounded-3xl border border-line p-6 sm:p-8 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-ink-900">Appearance</h2>
            <p className="mt-1 text-xs text-ink-400">
              Switch between crisp White (Light) and Dark mode.
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-line bg-canvas p-1 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                theme === "light"
                  ? "bg-surface text-ink-900 shadow-xs"
                  : "text-ink-600 hover:text-ink-900"
              }`}
            >
              <Sun size={14} />
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                theme === "dark"
                  ? "bg-surface text-ink-900 shadow-xs"
                  : "text-ink-600 hover:text-ink-900"
              }`}
            >
              <Moon size={14} />
              Dark
            </button>
          </div>
        </section>

        <NotificationPreferences />

        {/* Change Password Card */}
        <section className="bg-surface rounded-3xl border border-line p-6 sm:p-8 shadow-card space-y-6">
          <div className="border-b border-line pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center font-bold">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold text-ink-900">
                  Security & Password
                </h2>
                <p className="text-xs text-ink-400">
                  Update your password to keep your account safe.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
            {/* Current Password */}
            <div>
              <label className="block text-[11px] font-bold text-ink-400 uppercase tracking-wider mb-1.5">
                Current Password
              </label>
              <div className="relative">
                <input
                  type={showOldPass ? "text" : "password"}
                  name="oldPassword"
                  placeholder="••••••••"
                  value={passwordData.oldPassword}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-subtle border border-line rounded-xl px-3.5 py-2.5 text-[13px] text-ink-900 outline-none focus:border-brand-600 focus:bg-surface transition pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowOldPass(!showOldPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition text-xs cursor-pointer"
                >
                  {showOldPass ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {/* New Password & Confirm Password Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-ink-400 uppercase tracking-wider mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPass ? "text" : "password"}
                    name="newPassword"
                    placeholder="At least 6 characters"
                    value={passwordData.newPassword}
                    onChange={handleInputChange}
                    required
                    minLength={6}
                    className="w-full bg-subtle border border-line rounded-xl px-3.5 py-2.5 text-[13px] text-ink-900 outline-none focus:border-brand-600 focus:bg-surface transition pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPass(!showNewPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 transition text-xs cursor-pointer"
                  >
                    {showNewPass ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-ink-400 uppercase tracking-wider mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  placeholder="Re-type new password"
                  value={passwordData.confirmPassword}
                  onChange={handleInputChange}
                  required
                  className="w-full bg-subtle border border-line rounded-xl px-3.5 py-2.5 text-[13px] text-ink-900 outline-none focus:border-brand-600 focus:bg-surface transition"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full sm:w-auto bg-brand-600 hover:bg-brand-700 active:scale-95 text-white text-xs font-semibold px-6 py-2.5 rounded-xl shadow-md shadow-[#432DD7]/20 transition cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? "Updating Password..." : "Update Password"}
              </button>
            </div>
          </form>
        </section>

        {/* Danger Zone: Delete Account */}
        <section className="rounded-3xl border border-danger-50 bg-surface p-6 sm:p-8 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-danger-600">Danger Zone</h2>
            <p className="mt-1 text-xs text-ink-400">
              Permanently delete your account along with all personal tasks, notes, workspaces you own, categories, and notifications.
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            className="self-start sm:self-auto shrink-0"
            onClick={() => {
              setDeletePassword("");
              setDeleteModalOpen(true);
            }}
          >
            Delete Account
          </Button>
        </section>
      </div>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        size="sm"
      >
        <ModalHeader
          title="Delete Account Permanently"
          onClose={() => setDeleteModalOpen(false)}
        />
        <form onSubmit={handleDeleteAccount} className="px-6 pb-6 space-y-4">
          <p className="text-xs leading-relaxed text-ink-600">
            This will permanently remove your account and every associated task, note, category, notification, and owned workspace. Enter your password to confirm.
          </p>
          <div>
            <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink-400">
              Password
            </label>
            <input
              type="password"
              required
              autoFocus
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl border border-line bg-subtle px-3.5 py-2.5 text-[13px] text-ink-900 outline-none focus:border-danger-600 focus:bg-surface transition"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeleteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="sm"
              loading={isDeletingAccount}
            >
              Confirm Delete
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
