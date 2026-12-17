export const ROLES = [
  "Quality Inspector",
  "Quality Manager",
  "Production Supervisor",
  "Administrator"
];

const EMP_KEY = "qualityEmployees";
const AUTH_KEY = "qualityAuthorizedIds";
const SESSION_KEY = "qualitySession";
const LOCK_KEY = "qualityLoginLock";

const read = (key, fallback, store = localStorage) => {
  try {
    const v = JSON.parse(store.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
};

const write = (key, value, store = localStorage) => {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

export const normalizeId = (id) => String(id || "").trim().toUpperCase();

/* ---------- password hashing (PBKDF2, never store the plain password) ---------- */

const toHex = (buf) =>
  [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

const newSalt = () => toHex(crypto.getRandomValues(new Uint8Array(16)));

async function hash(password, saltHex) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const salt = Uint8Array.from(saltHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" },
    key,
    256
  );
  return toHex(bits);
}

/* ---------- reading ---------- */

export const getEmployees = () => read(EMP_KEY, []);
export const getAuthorizedIds = () => read(AUTH_KEY, []);
export const isFirstSetup = () => getEmployees().length === 0;

// removes the password data before an employee goes into React state
const publicView = (e) => {
  const copy = { ...e };
  delete copy.salt;
  delete copy.hash;
  return copy;
};

export function getCurrentEmployee() {
  const session = read(SESSION_KEY, null, sessionStorage);
  if (!session) return null;
  const e = getEmployees().find((x) => x.id === session.id);
  return e ? publicView(e) : null;
}

/* ---------- create profile ---------- */

export async function registerEmployee({ employeeId, name, email, phone, password }) {
  const id = normalizeId(employeeId);
  const employees = getEmployees();
  const authorized = getAuthorizedIds();
  let role = "Administrator"; // the very first profile becomes the administrator

  if (employees.length > 0) {
    const entry = authorized.find((a) => a.id === id);
    if (!entry) {
      return {
        ok: false,
        error: "This Employee ID is not authorized. Ask your administrator to add it."
      };
    }
    role = entry.role;
  }

  if (employees.some((e) => e.id === id)) {
    return { ok: false, error: "A profile already exists for this Employee ID. Sign in instead." };
  }

  const salt = newSalt();
  const record = {
    id,
    name: name.trim(),
    email: email.trim(),
    phone: phone.trim(),
    role,
    createdAt: new Date().toISOString(),
    salt,
    hash: await hash(password, salt)
  };

  if (!write(EMP_KEY, [...employees, record])) {
    return { ok: false, error: "Browser storage is full, so the profile could not be saved." };
  }
  if (!authorized.some((a) => a.id === id)) write(AUTH_KEY, [...authorized, { id, role }]);

  write(SESSION_KEY, { id }, sessionStorage);
  return { ok: true, employee: publicView(record) };
}

/* ---------- sign in / out ---------- */

export async function login(employeeId, password) {
  const lock = read(LOCK_KEY, { count: 0, until: 0 });
  if (Date.now() < lock.until) {
    const secs = Math.ceil((lock.until - Date.now()) / 1000);
    return { ok: false, error: `Too many attempts. Try again in ${secs} seconds.` };
  }

  const id = normalizeId(employeeId);
  const employee = getEmployees().find((e) => e.id === id);
  const good = employee && (await hash(password, employee.salt)) === employee.hash;

  if (!good) {
    const count = lock.count + 1;
    write(LOCK_KEY, count >= 5 ? { count: 0, until: Date.now() + 30000 } : { count, until: 0 });
    return { ok: false, error: "Employee ID or password is incorrect." };
  }

  write(LOCK_KEY, { count: 0, until: 0 });
  write(SESSION_KEY, { id }, sessionStorage);
  return { ok: true, employee: publicView(employee) };
}

export function logout() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* nothing to clear */
  }
}

/* ---------- manage ---------- */

export function updateEmployee(id, { name, email, phone }) {
  const list = getEmployees().map((e) =>
    e.id === id
      ? { ...e, name: name.trim(), email: email.trim(), phone: phone.trim() }
      : e
  );
  write(EMP_KEY, list);
  const updated = list.find((e) => e.id === id);
  return updated ? publicView(updated) : null;
}

export function addAuthorizedId(id, role) {
  const list = getAuthorizedIds();
  if (list.some((a) => a.id === id)) return false;
  return write(AUTH_KEY, [...list, { id, role }]);
}

export function removeEmployee(id) {
  write(EMP_KEY, getEmployees().filter((e) => e.id !== id));
  write(AUTH_KEY, getAuthorizedIds().filter((a) => a.id !== id));
}