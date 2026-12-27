// Visibility cutoff: only show ADMIN and students created on/after Dec 28, 2026 (IST)
const STUDENT_VISIBILITY_CUTOFF = new Date('2026-12-28T00:00:00+05:30').getTime();

function isVisibleStudent(profile) {
  if (!profile) return false;
  if ((profile.full_name || '').trim().toUpperCase() === 'ADMIN') return true;
  if (!profile.created_at) return false;
  const createdTime = new Date(profile.created_at).getTime();
  return !Number.isNaN(createdTime) && createdTime >= STUDENT_VISIBILITY_CUTOFF;
}

// Check session on page load for protected routes
async function requireAuth(allowedRole = null) {
  const { data: { session }, error } = await db.auth.getSession();
  
  if (!session) {
    window.location.href = 'login.html';
    return null;
  }

  const user = session.user;

  if (allowedRole) {
    const { data: profile } = await db
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();
    
    if (!profile || profile.role !== allowedRole) {
      if (profile?.role === 'mentor') window.location.href = 'mentor_dashboard.html';
      else window.location.href = 'dashboard.html';
      return null;
    }
    return { user, profile };
  }

  return { user };
}

function isRecoveryUrl() {
  const hash = window.location.hash || '';
  const search = window.location.search || '';
  const params = new URLSearchParams(search);
  const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
  return (
    hashParams.get('type') === 'recovery' ||
    params.get('type') === 'recovery' ||
    (params.has('token_hash') && params.get('type') === 'recovery') ||
    (params.has('code') && sessionStorage.getItem('edex_pending_reset') === '1')
  );
}

async function redirectIfLoggedIn() {
  if (window.__isPasswordRecovery) return;
  if (isRecoveryUrl()) {
    window.__isPasswordRecovery = true;
    window.location.replace('reset_password.html' + window.location.search + window.location.hash);
    return;
  }

  const { data: { session } } = await db.auth.getSession();
  if (window.__isPasswordRecovery) return;
  if (session) {
    const { data: profile } = await db
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();
    if (window.__isPasswordRecovery) return;
      
    if (profile?.role === 'mentor') {
      window.location.href = 'mentor_dashboard.html';
    } else {
      window.location.href = 'dashboard.html';
    }
  }
}

async function handleLogout() {
  await db.auth.signOut();
  window.location.href = 'index.html';
}

// Automatically bind logout buttons if they exist
document.addEventListener('DOMContentLoaded', () => {
  const logoutBtns = document.querySelectorAll('.logout-btn');
  logoutBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      handleLogout();
    });
  });
});

function togglePassword(inputId, btn) {
  const input = document.getElementById(inputId);
  if (input.type === 'password') {
    input.type = 'text';
    btn.textContent = 'Hide';
  } else {
    input.type = 'password';
    btn.textContent = 'Show';
  }
}
