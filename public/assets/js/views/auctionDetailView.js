import { createElement } from '../utils/domUtils.js';
import AuthService from '../utils/authService.js';
import { initializeTabs } from '../components/tabs.js';

const API_BASE_URL = '/api';

function formatCurrency(amount) {
	const numberAmount = parseFloat(amount);
	
	if (typeof numberAmount !== 'number' || isNaN(numberAmount)) return 'N/A';
	
	return numberAmount.toLocaleString('fr-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2 }).replace('CA$', '$');
}

function calculateRemainingTime(endDateString) {
	const end = new Date(endDateString);
	const now = new Date();
	const diff = end - now;

	if (diff <= 0) {
		return 'Terminée';
	}

	const seconds = Math.floor(diff / 1000);
	const minutes = Math.floor(seconds / 60) % 60;
	const hours = Math.floor(seconds / 3600) % 24;
	const days = Math.floor(seconds / (3600 * 24));

	const d = String(days).padStart(2, '0');
	const h = String(hours).padStart(2, '0');
	const m = String(minutes).padStart(2, '0');

	return `${d}j : ${h}h : ${m}m`;
}

async function handleBidSubmit(e) {
	e.preventDefault();

	const form = e.target;
	const auctionId = form.getAttribute('data-auction-id');
	const bidInput = form.querySelector('#bid-amount');
	const messageElement = form.querySelector(`#bid-message-${auctionId}`);
	const bidAmount = parseFloat(bidInput.value);
	const bidderId = AuthService.getUserId();
	const token = AuthService.getToken();

	messageElement.textContent = '';
	
	if (!bidderId || !token) {
		messageElement.textContent = 'Erreur: Vous devez être connecté pour placer une enchère.';
		return;
	}

	if (bidAmount < parseFloat(bidInput.min)) {
		messageElement.textContent = `Erreur: Le montant minimum est ${formatCurrency(parseFloat(bidInput.min))}.`;
		return;
	}
	
	form.querySelector('button').disabled = true;
	form.querySelector('button').textContent = 'Envoi...';

	try {
		const response = await fetch(`${API_BASE_URL}/bid`, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'Authorization': `Bearer ${token}`, 
			},
			body: JSON.stringify({
				auction_id: auctionId,
				bidder_id: bidderId,
				amount: bidAmount,
			}),
		});

		const result = await response.json();

		if (response.ok) {
			messageElement.style.color = 'green';
			messageElement.textContent = `Succès! Votre enchère de ${formatCurrency(result.new_bid)} a été enregistrée.`;
			
			setTimeout(() => {
				window.location.reload(); 
			}, 1000); 

		} else {
			messageElement.style.color = 'red';
			const errorMessage = result.message || result.error || 'Veuillez réessayer.';
			messageElement.textContent = `Erreur lors de l'enchère: ${errorMessage}`;
		}

	} catch (error) {
		messageElement.style.color = 'red';
		messageElement.textContent = 'Erreur de connexion au serveur.';
		console.error('Bid submission failed:', error);
	} finally {
		form.querySelector('button').disabled = false;
		form.querySelector('button').textContent = 'Enchérir';
	}
}

function renderBidHistory(bids, highestBidderId) {
	if (!Array.isArray(bids) || bids.length === 0) {
		return createElement('<p>Aucune offre n\'a encore été placée pour cette enchère.</p>');
	}

	const currentUserId = AuthService.getUserId();

	const bidRows = bids.map(bid => {
		const bidderDisplayName = bid.bidder_id === currentUserId 
			? 'Moi' 
			: `${bid.bidder_first_name} ${bid.bidder_last_name.charAt(0)}.`; 
		
		const isHighestBid = bid.bidder_id === highestBidderId;
		const statusClass = isHighestBid ? 'highest-bid' : '';
		const myBidClass = bid.bidder_id === currentUserId ? 'my-bid' : '';
		const displayAmount = formatCurrency(bid.amount); 
		
		const bidDate = new Date(bid.bid_date).toLocaleDateString('fr-CA', { 
			year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit'
		});
		
		return `
			<tr class="${statusClass} ${myBidClass}">
				<td data-label="Enchérisseur">${bidderDisplayName}</td>
				<td data-label="Montant">${displayAmount}</td>
				<td data-label="Date" class="no-wrap">${bidDate}</td>
			</tr>
		`;
	}).join('');

	return createElement(`
		<div class="bid-history">
			<p class="history-note">Note: L'historique des offres est trié du plus récent au plus ancien. Le nom des autres enchérisseurs est masqué par souci de confidentialité.</p>
			<table class="data-table">
				<thead>
					<tr>
						<th>Enchérisseur</th>
						<th>Montant</th>
						<th>Date</th>
					</tr>
				</thead>
				<tbody>
					${bidRows}
				</tbody>
			</table>
		</div>
	`);
}

function renderAuctionDetails(auctionData, bidHistory) {
	const { 
		auction_id, 
		stamp_name: name,
		country_name, 
		creation_year, 
		current_bid, 
		floor_price, 
		end_date, 
		condition_grade, 
		print_run, 
		colors, 
		dimensions, 
		is_certified,
		images, 
		seller_id,
		highest_bidder_id 
	} = auctionData;
	
	const currentPrice = current_bid !== null && current_bid !== undefined ? parseFloat(current_bid) : parseFloat(floor_price);
	const remainingTime = calculateRemainingTime(end_date);
	const currentPriceFormatted = formatCurrency(currentPrice); 
	const minNextBidValue = Math.ceil(currentPrice) + 1; 
	const minNextBidFormatted = formatCurrency(minNextBidValue); 

	const ensureAbsolutePath = (url) => url.startsWith('/') ? url : `/${url}`;

	const mainImage = Array.isArray(images) && images.length > 0 
		? images.find(img => img.is_main) || images[0] 
		: { image_url: 'assets/images/placeholder.jpg' };
	
	const thumbnails = Array.isArray(images) 
		? images.filter(img => img.image_url !== mainImage.image_url) 
		: [];
	
	const isOwner = AuthService.getUserId() === seller_id; 
	const auctionStatus = remainingTime === 'Terminée' ? 'Terminée' : 'Actuelle';
	
	const thumbnailGalleryHTML = thumbnails.map(img => 
		`<img src="${ensureAbsolutePath(img.image_url)}" alt="${name} - Détail" loading="lazy">`
	).join('');
	
	const mainImageUrl = ensureAbsolutePath(mainImage.image_url);
	const bidHistoryContent = renderBidHistory(bidHistory, highest_bidder_id);

	return createElement(`
		<div class="main-container"> 
			<section class="lot-header">
				<h1>Lot #${auction_id} - ${country_name}, ${name}, ${creation_year}</h1>
			</section>
			<div class="lot-grid">
				<div>
					<figure class="main-image" id="main-image-figure">
						<img id="main-product-image" 
							 src="${mainImageUrl}" 
							 alt="${name} - Vue principale">
					</figure>
					<div class="thumbnail-gallery">
						${thumbnailGalleryHTML}
					</div>
				</div>
				<div>
					<div class="card ${auctionStatus === 'Terminée' ? 'card-default' : 'card-red'}">
						<div class="bid-columns">
							<div>
								<p class="bid-label">Enchère ${auctionStatus === 'Terminée' ? 'Finale' : 'Actuelle'}</p>
								<p class="bid-price">${currentPriceFormatted}</p>
							</div>
							<div> 
								<p class="bid-label">Temps Restant</p>
								<p class="time-value">${remainingTime}</p>
							</div>
							${auctionStatus !== 'Terminée' && !isOwner ? `
								<div> 
									<form class="bid-form" data-auction-id="${auction_id}">
										<label for="bid-amount">Votre Montant (Min: ${minNextBidFormatted})</label> 
										<div class="bid-input-group">
											<input type="number" id="bid-amount" name="bid-amount" 
												min="${minNextBidValue}" step="1" 
												value="${minNextBidValue}" required>
											<button type="submit" class="details-button primary-light">Enchérir</button>
										</div>
										<p id="bid-message-${auction_id}" class="error-message"></p>
									</form>
								</div>
							` : `
								<div>
									<p class="bid-label">${isOwner ? 'Votre Lot' : 'Terminé'}</p>
									<button class="details-button primary-blue" disabled>
										${isOwner ? 'Gérer' : 'Voir les résultats'}
									</button>
								</div>
							`}
						</div>
					</div>
					<div class="item-tabs">
						<nav class="tab-list">
							<button class="tab-button active" data-tab="desc">Description</button>
							<button class="tab-button" data-tab="specs">Spécifications</button>
							<button class="tab-button" data-tab="shipping">Modalités</button>
							<button class="tab-button" data-tab="history">Historique</button> 
						</nav>
						<div> 
							<div class="tab-panel active" id="desc">
								<p>Lorem ipsum dolor sit amet</p>
								<p>Prix Plancher: ${formatCurrency(floor_price)}</p>
							</div>
							<div class="tab-panel" id="specs">
								<ul class="spec-list">
									<li>Pays d'Origine: ${country_name || 'N/A'}</li>
									<li>Année d'émission: ${creation_year || 'N/A'}</li>
									<li>Couleur: ${colors || 'Non spécifié'}</li>
									<li>Condition: ${condition_grade || 'N/A'}</li>
									<li>Dimensions: ${dimensions || 'Non spécifié'}</li>
									<li>Tirage: ${print_run ? print_run.toLocaleString('fr-CA') : 'N/A'}</li>
									<li>Certifié: ${is_certified ? 'Oui' : 'Non'}</li>
								</ul>
							</div>
							<div class="tab-panel" id="shipping">
								<p>La livraison est assurée par Fedex Prioritaire avec assurance complète, payable par l'acheteur. Frais estimés pour l'Amérique du Nord: 150$. Paiement accepté par virement bancaire ou PayPal. Le lot sera expédié 7 jours ouvrables après réception du paiement.</p>
							</div>
							<div class="tab-panel" id="history">
								${bidHistoryContent.outerHTML}
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	`);
}

function initializeModalZoom(imageId) {
	const mainImage = document.getElementById(imageId);
	if (!mainImage) return;

	const overlay = createElement('<div class="modal-overlay"></div>');
	const modalContent = createElement('<div class="modal-content"></div>');
	
	const largeImage = document.createElement('img');
	largeImage.src = mainImage.src; 
	largeImage.alt = mainImage.alt;

	modalContent.appendChild(largeImage);
	overlay.appendChild(modalContent);
	document.body.appendChild(overlay);

	mainImage.style.cursor = 'zoom-in'; 
	mainImage.addEventListener('click', () => {
		overlay.classList.add('active');
		document.body.style.overflow = 'hidden'; 
	});

	const closeModal = () => {
		overlay.classList.remove('active');
		document.body.style.overflow = ''; 
	};

	overlay.addEventListener('click', closeModal);
	
	document.addEventListener('keydown', (e) => {
		if (e.key === 'Escape' && overlay.classList.contains('active')) {
			closeModal();
		}
	});
}

async function AuctionDetailView(appContentArea, auctionId) {
	appContentArea.innerHTML = '';
	appContentArea.appendChild(createElement(`<div class="main-container"><p>Chargement des détails de l'enchère #${auctionId}...</p></div>`));
	
	try {
		const [auctionResponse, historyResponse] = await Promise.all([
			fetch(`${API_BASE_URL}/auctions/${auctionId}`),
			fetch(`${API_BASE_URL}/auctions/${auctionId}/bids`)
		]);

		const auctionData = await auctionResponse.json();
		const bidHistory = historyResponse.ok ? await historyResponse.json() : [];

		if (!auctionResponse.ok) {
			throw new Error(auctionData.error || 'Failed to fetch auction details.');
		}

		appContentArea.innerHTML = '';
		const viewElement = renderAuctionDetails(auctionData, bidHistory); 
		appContentArea.appendChild(viewElement);

		const bidForm = viewElement.querySelector('.bid-form');
		if (bidForm) {
			bidForm.addEventListener('submit', handleBidSubmit);
		}
		
		const tabContainer = viewElement.querySelector('.item-tabs');
		if (tabContainer) {
			initializeTabs(tabContainer);
		}
		
		initializeModalZoom('main-product-image');

	} catch (error) {
		console.error('Auction detail view error:', error);
		appContentArea.innerHTML = '';
		appContentArea.appendChild(createElement(`<div class="main-container"><p>Erreur: ${error.message}. L'enchère #${auctionId} est introuvable.</p></div>`));
	}
}

export { AuctionDetailView };