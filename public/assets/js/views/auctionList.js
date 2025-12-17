import { createElement } from '../utils/domUtils.js';
import AuthService from '../utils/authService.js';

function renderOption(value, text) {
	return `<option value="${value}">${text}</option>`;
}

function renderFilterContent(countries, conditions, currentFilters) {
	const countryOptions = countries.map(c => renderOption(c.country_id, c.country_name)).join('');
	
	const conditionOptions = conditions.map(c => renderOption(c.condition_id, c.condition_grade)).join('');

	const currentYear = new Date().getFullYear();
	let yearOptions = '';
	for (let y = currentYear; y >= currentYear - 100; y--) {
		yearOptions += renderOption(y, y);
	}

	const filterHtml = `
		<div class="filter-content-wrapper">
			<h2>Filtres</h2>
			<form id="auction-filter-form" class="filter-form">
				
				<select name="country_id" id="country-filter">
					<option value="">Pays d'Origine</option>
					${countryOptions}
				</select>

				<select name="creation_year" id="period-filter">
					<option value="">Période</option>
					${yearOptions}
				</select>

				<select name="condition_id" id="condition-filter">
					<option value="">Condition</option>
					${conditionOptions}
				</select>
				
				<input type="text" name="keyword" id="keyword-search" placeholder="Nom du Timbre...">
				
				<button type="submit" class="button primary-light">Filtrer</button>
				<button type="reset" class="button primary-light">Réinitialiser</button>
			</form>
		</div>
	`;
	return createElement(filterHtml);
}

function renderAuctionCard(auction) {
	const cardClass = 'card-blue';
	const buttonClass = 'primary-light';
	
	const displayPrice = auction.current_bid 
		? `Mise actuelle: $${auction.current_bid}` 
		: `Prix Plancher: $${auction.floor_price}`;

	return createElement(`
		<div class="card ${cardClass}">
			<img class="lot-image" src="${auction.main_image_url || '/assets/products/placeholder.jpg'}" 
				alt="Timbre ${auction.stamp_name}">
			<h3>Lot #${auction.auction_id} - ${auction.country_name}, ${auction.stamp_name}, ${auction.creation_year}</h3>
			<p class="body-text">${displayPrice}</p>
			<a href="/auctions/${auction.auction_id}" class="details-button ${buttonClass}">Détails de l'Enchère</a>
		</div>
	`);
}

function renderAuctionListHeader() {
	let createAuctionLink = '';
	
	if (AuthService.isLoggedIn()) {
		createAuctionLink = `
			<a href="/create-auction" class="button primary-red">Mettre un Timbre aux Enchères</a>
		`;
	}

	return createElement(`
		<div class="auction-list-header">
			${createAuctionLink}
			<h2>Enchères Actives</h2>
		</div>
	`);
}

async function fetchAndRenderAuctions(listContainer, filters = {}) {
	listContainer.innerHTML = '<h2>Chargement des enchères...</h2>';
	
	const query = new URLSearchParams(filters).toString();
	
	try {
		const response = await fetch(`/api/auctions?${query}`);
		if (!response.ok) {
			throw new Error('failed to fetch auction list');
		}
		const auctions = await response.json();
		
		listContainer.innerHTML = '';
		
		if (auctions.length === 0) {
			listContainer.innerHTML = '<h2>Aucune enchère active ne correspond à vos filtres.</h2>';
		} else {
			const cardContainer = createElement('<section class="card-section two-col"></section>');
			auctions.forEach(auction => {
				cardContainer.appendChild(renderAuctionCard(auction));
			});
			listContainer.appendChild(cardContainer);
		}

	} catch (error) {
		console.error('Error fetching/rendering auction list:', error);
		listContainer.innerHTML = '<h2>Erreur de chargement. Veuillez réessayer plus tard.</h2>';
	}
}

async function AuctionListView(appContentArea) {
	appContentArea.innerHTML = ''; 

	let filterData;
	try {
		const filterResponse = await fetch('/api/auction-form-data');
		if (!filterResponse.ok) {
			throw new Error('failed to fetch filter data');
		}
		filterData = await filterResponse.json();
	} catch (error) {
		console.error('Error fetching filter data:', error);
	}
	
	const filterAnchor = document.getElementById('filter-bar-anchor');
	if (filterAnchor && filterData) {
		filterAnchor.innerHTML = ''; 
		const filterContentElement = renderFilterContent(filterData.countries, filterData.conditions);
		filterAnchor.appendChild(filterContentElement);
		
		const filterForm = filterAnchor.querySelector('#auction-filter-form');
		filterForm.addEventListener('submit', function(event) {
			event.preventDefault();

			const formData = new FormData(filterForm);
			const filters = {};
			
			for (const [key, value] of formData.entries()) {
				if (value) {
					filters[key] = value;
				}
			}
			
			const listContainer = appContentArea.querySelector('.auction-list-wrapper');
			fetchAndRenderAuctions(listContainer, filters);
		});
		
		filterForm.addEventListener('reset', function() {
			setTimeout(() => {
				const listContainer = appContentArea.querySelector('.auction-list-wrapper');
				fetchAndRenderAuctions(listContainer, {});
			}, 0);
		});
	}

	appContentArea.appendChild(renderAuctionListHeader());
	
	const listContainer = createElement('<div class="auction-list-wrapper"></div>');
	appContentArea.appendChild(listContainer);
	
	fetchAndRenderAuctions(listContainer);
}

export { AuctionListView };