/* ============================================================
   Pankhudi Silver Admin — Core JS
   ============================================================ */

// ==================== SIDEBAR TOGGLE ====================
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar');

  if (toggle && sidebar) {
    toggle.addEventListener('click', () => {
      sidebar.classList.toggle('open');
    });

    // Close sidebar on outside click (mobile)
    document.addEventListener('click', (e) => {
      if (window.innerWidth < 992 && sidebar.classList.contains('open')) {
        if (!sidebar.contains(e.target) && e.target !== toggle) {
          sidebar.classList.remove('open');
        }
      }
    });
  }

  // Show success message from URL params
  const urlParams = new URLSearchParams(window.location.search);
  const success = urlParams.get('success');
  if (success) {
    showToast(success, 'success');
    // Remove from URL without reload
    const url = new URL(window.location);
    url.searchParams.delete('success');
    history.replaceState({}, '', url);
  }

  // Activate tooltips
  document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach(el => new bootstrap.Tooltip(el));

  // Auto-hide alerts after 5s
  document.querySelectorAll('.alert').forEach(alert => {
    setTimeout(() => {
      const bsAlert = bootstrap.Alert.getOrCreateInstance(alert);
      if (bsAlert) bsAlert.close();
    }, 5000);
  });
});

// ==================== TOAST NOTIFICATIONS ====================
function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = {
    success: 'bi-check-circle-fill',
    danger: 'bi-exclamation-circle-fill',
    warning: 'bi-exclamation-triangle-fill',
    info: 'bi-info-circle-fill'
  };

  const toast = document.createElement('div');
  toast.className = `toast-item toast-${type}`;
  toast.innerHTML = `<i class="bi ${icons[type] || icons.info}"></i><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease reverse forwards';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ==================== FETCH HELPERS ====================
async function apiDelete(url, callback) {
  try {
    const res = await fetch(url, { method: 'DELETE' });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      if (callback) callback(data);
    } else {
      showToast(data.message || 'An error occurred', 'danger');
    }
    return data;
  } catch (err) {
    showToast('Network error. Please try again.', 'danger');
    console.error(err);
  }
}

async function apiPost(url, body, callback) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (data.success) {
      showToast(data.message, 'success');
      if (callback) callback(data);
    } else {
      showToast(data.message || 'An error occurred', 'danger');
    }
    return data;
  } catch (err) {
    showToast('Network error. Please try again.', 'danger');
    console.error(err);
  }
}

// ==================== CONFIRM DIALOG ====================
function confirmAction(message, callback) {
  if (window.confirm(message)) callback();
}

// ==================== FORMAT HELPERS ====================
function formatCurrency(amount) {
  return '₹' + Number(amount).toLocaleString('en-IN');
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric'
  });
}
