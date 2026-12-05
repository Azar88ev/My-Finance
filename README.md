<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <meta name="theme-color" content="#0F1115" />
  <meta name="description" content="Personal Finance Tracker - Income, Expenses, Debts & Savings" />
  <link rel="manifest" href="manifest.json" />
  <title>My Finance</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div id="app">
    <!-- Header -->
    <header class="app-header" id="app-header">
      <h1 id="page-title">My Finance</h1>
      <button class="icon-btn" id="header-action" style="display:none;">+</button>
    </header>

    <!-- Main Content -->
    <main id="main-content">
      <!-- Screens will be injected here -->
    </main>

    <!-- Bottom Navigation -->
    <nav class="bottom-nav" id="bottom-nav">
      <button class="nav-item active" data-screen="dashboard">
        <span class="nav-icon">🏠</span>
        <span class="nav-label">Home</span>
      </button>
      <button class="nav-item" data-screen="expenses">
        <span class="nav-icon">💸</span>
        <span class="nav-label">Expenses</span>
      </button>
      <button class="nav-item" data-screen="debts">
        <span class="nav-icon">💳</span>
        <span class="nav-label">Debts</span>
      </button>
      <button class="nav-item" data-screen="savings">
        <span class="nav-icon">🎯</span>
        <span class="nav-label">Savings</span>
      </button>
      <button class="nav-item" data-screen="more">
        <span class="nav-icon">☰</span>
        <span class="nav-label">More</span>
      </button>
    </nav>
  </div>

  <!-- Modal Container -->
  <div id="modal-root"></div>

  <script src="db.js"></script>
  <script src="utils.js"></script>
  <script src="ui.js"></script>
  <script src="app.js"></script>
</body>
</html>
