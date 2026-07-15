import React, { useState, useEffect } from "react";
import { SystemSettings } from "./types";
import LoginScreen from "./components/LoginScreen";
import AdminDashboard from "./components/AdminDashboard";
import GuruDashboard from "./components/GuruDashboard";
import ParentDashboard from "./components/ParentDashboard";
import { School, RefreshCw } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<any | null>(null);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch initial school and PIBG system settings
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch("/api/settings");
        const data = await res.json();
        setSettings(data);
      } catch (err) {
        console.error("Gagal memuatkan tetapan sistem", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSettings();
  }, []);

  // Check if session user persists (mocked in state)
  const handleLoginSuccess = (loggedInUser: any) => {
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setUser(null);
  };

  const handleSettingsUpdate = (newSettings: SystemSettings) => {
    setSettings(newSettings);
  };

  if (loading || !settings) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white p-6">
        <div className="bg-slate-950 p-8 rounded-2xl shadow-2xl border border-slate-800 text-center max-w-sm w-full space-y-4">
          <School className="w-16 h-16 text-indigo-500 mx-auto animate-bounce" />
          <div>
            <h2 className="font-extrabold text-sm tracking-widest uppercase text-gray-400">MEMULAKAN PORTAL PIBG</h2>
            <p className="text-xs text-gray-500 mt-1">Sila tunggu sebentar sementara sistem memuatkan pangkalan data...</p>
          </div>
          <div className="flex justify-center">
            <RefreshCw className="w-5 h-5 text-indigo-400 animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  // If not logged in, show login selection screens
  if (!user) {
    return <LoginScreen settings={settings} onLoginSuccess={handleLoginSuccess} />;
  }

  // If logged in, route to appropriate workspace based on user role
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {user.role === "admin" && (
        <AdminDashboard
          user={user}
          settings={settings}
          onLogout={handleLogout}
          onSettingsUpdate={handleSettingsUpdate}
        />
      )}

      {user.role === "guru" && (
        <GuruDashboard
          user={user}
          settings={settings}
          onLogout={handleLogout}
        />
      )}

      {user.role === "parent" && (
        <ParentDashboard
          user={user}
          settings={settings}
          onLogout={handleLogout}
        />
      )}
    </div>
  );
}
