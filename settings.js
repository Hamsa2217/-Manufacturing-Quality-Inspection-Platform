export const SETTINGS_KEY = "qualitySettings";

export const DEFAULT_SETTINGS = {
  profile: { name: "", email: "", phone: "", role: "Quality Inspector" },
  company: { name: "", plant: "", line: "Line 1" },
  targets: { passRate: 90, defectsPer100: 5, reportRange: 30 },
  categories: [
    "Surface Defect",
    "Crack",
    "Scratch",
    "Dimension Error",
    "Assembly Error",
    "Material Defect",
    "Other"
  ],
  notifications: {
    criticalDefect: true,
    failedInspection: true,
    dailySummary: false,
    weeklyReport: false
  }
};

export function getSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
    return {
      profile: { ...DEFAULT_SETTINGS.profile, ...saved.profile },
      company: { ...DEFAULT_SETTINGS.company, ...saved.company },
      targets: { ...DEFAULT_SETTINGS.targets, ...saved.targets },
      notifications: { ...DEFAULT_SETTINGS.notifications, ...saved.notifications },
      categories:
        Array.isArray(saved.categories) && saved.categories.length
          ? saved.categories
          : [...DEFAULT_SETTINGS.categories]
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}