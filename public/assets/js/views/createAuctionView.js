import { createElement } from '../utils/domUtils.js';
import AuthService from '../utils/authService.js';

const API_BASE_URL = '/api';

function renderOption(value, text) {
	return `<option value="${value}">${text}</option>`;
}


function renderForm(countries, conditions) {
	// bugifx
	const countryList = countries || [];
	const conditionList = conditions || [];
	
	const countryOptions = countryList.map(c => renderOption(c.country_id, c.country_name)).join('');
	const conditionOptions = conditionList.map(c => renderOption(c.condition_id, c.condition_grade)).join('');
	
	return createElement(`
		<div class="create-auction-wrapper main-card">
			<h2>Créer une Nouvelle Enchère</h2>
			<form id="create-auction-form" class="auction-form">
				
				<section class="form-section stamp-details-section">
					<h3>Détails du Timbre</h3>
					
					<label for="stamp-name">Nom du Timbre:</label>
					<input type="text" id="stamp-name" name="name" required>

					<label for="country">Pays d'Origine:</label>
					<select id="country" name="country_id" required>
						${renderOption('', 'Sélectionner un pays')}
						${countryOptions}
					</select>

					<label for="condition">Condition:</label>
					<select id="condition" name="condition_id" required>
						${renderOption('', 'Sélectionner la condition')}
						${conditionOptions}
					</select>

					<label for="creation-year">Année de Création:</label>
					<input type="number" id="creation-year" name="creation_year" min="1500" max="${new Date().getFullYear()}">

					<label for="colors">Couleurs:</label>
					<input type="text" id="colors" name="colors">

					<label for="print-run">Tirage (Estimation):</label>
					<input type="number" id="print-run" name="print_run" min="1">
					
					<label for="dimensions">Dimensions (ex: 50x30mm):</label>
					<input type="text" id="dimensions" name="dimensions">

					<label for="is-certified">Certifié:</label>
					<input type="checkbox" id="is-certified" name="is_certified" value="true">
				</section>

				<section class="form-section auction-details-section">
					<h3>Détails de l'Enchère</h3>
					
					<label for="floor-price">Prix Plancher ($):</label>
					<input type="number" id="floor-price" name="floor_price" min="0.01" step="0.01" required>

					<label for="end-date">Date de Fin de l'Enchère:</label>
					<input type="datetime-local" id="end-date" name="end_date" required>
					
					<p class="note">L'enchère doit durer au moins 24 heures.</p>
				</section>

				<section class="form-section image-upload-section">
					<h3>Images</h3>
					<p class="note">Sélectionnez une ou plusieurs images (max 5). La première sera l'image principale.</p>
					
					<label for="images">Fichiers Images (JPEG/PNG):</label>
					<input type="file" id="images" name="images" accept="image/jpeg, image/png" multiple required>
				</section>

				<button type="submit" class="primary-blue submit-button">Mettre le Timbre aux Enchères</button>
				<p id="auction-message" class="error-message"></p>
			</form>
		</div>
	`);
}

function renderMessage(message) {
	return createElement(`
		<div class="message-card main-card">
			<p>${message}</p>
		</div>
	`);
}

async function handleAuctionSubmit(e, viewElement) {
	e.preventDefault();
	const form = e.target;
	const messageElement = viewElement.querySelector('#auction-message');
	messageElement.textContent = 'Création de l\'enchère en cours...';

	const formData = new FormData(form); 

	for (const [key, value] of formData.entries()) {

		if (value === '') { formData.set(key, null); }
	}

	try {
		const response = await fetch(`${API_BASE_URL}/auctions`, {
			method: 'POST',
			headers: {
				'Authorization': `Bearer ${AuthService.getToken()}`
			},
			body: formData
		});

		const result = await response.json();

		if (response.ok) {
			messageElement.textContent = `Succès! Enchère #${result.auctionId} créée. Redirection...`;
			
			if (result.auctionId) {
                window.location.href = `/auctions/${result.auctionId}`; 
			} else {
				messageElement.textContent = 'Succès, mais ID d\'enchère manquant pour la redirection.';
			}
		} else {
			messageElement.textContent = `Erreur de création: ${result.error || result.message || 'Problème inconnu.'}`;
		}
	} catch (error) {
		console.error('Auction creation network error:', error);
		messageElement.textContent = 'Erreur réseau lors de la création de l\'enchère.';
	}
}

async function CreateAuctionView(appContentArea) {
	if (!AuthService.isLoggedIn()) {
		appContentArea.innerHTML = '';
		appContentArea.appendChild(renderMessage('Veuillez vous connecter pour créer une enchère.'));
		return;
	}
	
	appContentArea.innerHTML = '';
	appContentArea.appendChild(renderMessage('Chargement du formulaire...'));
	let viewElement;

	try {
		const response = await fetch(`${API_BASE_URL}/auction-form-data`);
		const data = await response.json();

		if (!response.ok) {
			throw new Error(data.error || 'Failed to fetch form data.');
		}

		appContentArea.innerHTML = '';
		viewElement = renderForm(data.countries, data.conditions); 
		appContentArea.appendChild(viewElement);

		viewElement.querySelector('#create-auction-form').addEventListener('submit', (e) => handleAuctionSubmit(e, viewElement));

	} catch (error) {
		console.error('Form initialization error:', error);
		appContentArea.innerHTML = '';
		appContentArea.appendChild(renderMessage(`Impossible de charger le formulaire: ${error.message}`));
	}
}

export { CreateAuctionView };