import { renderLayout } from './components/layout.js';
import { AuctionListView } from './views/auctionList.js';
import { AccountView } from './views/accountView.js';
import { CreateAuctionView } from './views/createAuctionView.js';
import { AuctionDetailView } from './views/auctionDetailView.js';

class Router {
	constructor(appContentId) {
		this.appContentContainer = document.getElementById(appContentId); 
		this.routes = {};
		
		this.addRoute('/', AuctionListView);
		this.addRoute('/auctions/:id', AuctionDetailView);

		this.addRoute('/account', AccountView);
		this.addRoute('/login', AccountView);
		
		this.addRoute('/create-auction', CreateAuctionView);
		
		window.addEventListener('popstate', () => this.handleRoute());
		document.addEventListener('click', (e) => this.handleNavigation(e));
		
		this.handleRoute(); 
	}

	addRoute(path, handler) {
		this.routes[path] = handler;
	}

	handleNavigation(e) {
		const target = e.target.closest('a');
		if (target && target.target !== '_blank' && target.hostname === window.location.hostname) {
			e.preventDefault();
			const url = target.href;
			window.history.pushState({}, '', url);
			this.handleRoute();
		}
	}

	handleRoute() {
		const path = window.location.pathname;
		let handler = null;
		let matchedPath = null;
		let params = {};
		
		for (const routePath in this.routes) {
			if (routePath === path) {
				handler = this.routes[routePath];
				matchedPath = routePath;
				break;
			} 
			
			const pathParts = path.split('/').filter(p => p.length > 0);
			const routeParts = routePath.split('/').filter(p => p.length > 0);

			if (pathParts.length === routeParts.length) {
				let isMatch = true;
				for (let i = 0; i < routeParts.length; i++) {
					if (routeParts[i].startsWith(':')) {
						const paramName = routeParts[i].substring(1); // 'id'
						params[paramName] = pathParts[i]; // '123'
					} else if (routeParts[i] !== pathParts[i]) {
						isMatch = false;
						break;
					}
				}

				if (isMatch) {
					handler = this.routes[routePath];
					matchedPath = routePath;
					break;
				}
			}
		}

		this.appContentContainer.innerHTML = renderLayout(path, handler === null);
		
		const appContentArea = this.appContentContainer.querySelector('main.main-container');

		if (handler && typeof handler === 'function') {
			if (matchedPath === '/auctions/:id' && params.id) {
				handler(appContentArea, params.id);
			} else {
				handler(appContentArea); 
			}
		} else if (handler) {
			appContentArea.innerHTML = `<h1>${handler} - Not Implemented</h1>`;
		} else {
			// 404
			appContentArea.innerHTML = '<h1>404 Not Found</h1>';
		}
		
		console.log(`Routing to: ${matchedPath || path}`);
	}
}

export { Router };