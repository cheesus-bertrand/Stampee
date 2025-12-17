function isActive(path, currentPath) {
    if (path === currentPath) {
        return 'current-page';
    }
    if (path === '/account' && currentPath === '/login') {
        return 'current-page';
    }
    
    if (path === '/auctions' && (
        currentPath.startsWith('/auctions') || 
        currentPath.startsWith('/create-auction') ||
        currentPath === '/' || 
        currentPath === ''
    )) {
        return 'current-page';
    }
    return '';
}

function renderHeader(currentPath) {
    return `
        <header class="main-header">
            <div class="header-content main-container">
                <div class="logo">
                    <img src="/assets/images/logo-2.png" alt="Lord Stampee LS Logo" class="logo-image header-logo">
                </div>
                <nav class="primary-nav">
                    <a href="/" class="${isActive('/auctions', currentPath)}">Portail des enchères</a>
                    <a href="/account" class="${isActive('/account', currentPath)}">Votre Compte</a>
                </nav>
            </div>
            
            <section class="secondary-nav-bar">
                <div id="filter-bar-anchor" class="main-container"></div>
            </section>
        </header>
    `;
}

function renderFooter() {
    return `
        <footer class="main-footer">
            <div class="footer-content main-container">
                <div class="footer-info">
                    <div class="footer-logo">
                        <img src="/assets/images/logo-1.png" alt="Lord Stampee Full Logo" class="logo-image footer-logo-image">
                    </div>
                    <p class="footer-copyright">&copy; 2025 Lord Stampee. Tous droits réservés.</p>
                </div>

                <div class="footer-links-wrapper">
                    <div class="footer-links">
                        <a href="/contact">Contact et FAQ</a>
                        <a href="/privacy">Politique de Confidentialité</a>
                        <a href="/archives">Archives des enchères</a>
                    </div>
                </div>
            </div>
        </footer>
    `;
}

function renderLayout(currentPath) {
    return `
        ${renderHeader(currentPath)}
        <main class="main-container"></main>
        ${renderFooter()}
    `;
}

export { renderLayout };