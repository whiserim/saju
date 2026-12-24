// Apply the saved preference before CSS is painted.
try {
  if(localStorage.getItem('dalgyul.theme')==='dark')document.documentElement.dataset.theme='dark'
} catch { /* The theme switch still works for this page. */ }
