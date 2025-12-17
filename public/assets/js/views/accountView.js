import { createElement } from '../utils/domUtils.js';
import AuthService from '../utils/authService.js';

function renderLoggedOutState() {
	return createElement(`
		<div class="account-forms-wrapper">
			<section class="form-section">
				<h2>Connexion (Login)</h2>
				<form id="login-form" class="auth-form">
					<label for="login-email">Courriel:</label>
					<input type="email" id="login-email" name="email" required>
					
					<label for="login-password">Mot de passe:</label>
					<input type="password" id="login-password" name="password" required>
					
					<button type="submit" class="primary-blue">Se connecter</button>
					<p id="login-message" class="error-message"></p>
				</form>
			</section>

			<section class="form-section">
				<h2>Devenir Membre (Inscription)</h2>
				<form id="register-form" class="auth-form">
					<label for="reg-first-name">Prénom:</label>
					<input type="text" id="reg-first-name" name="firstName" required>

					<label for="reg-last-name">Nom:</label>
					<input type="text" id="reg-last-name" name="lastName" required>

					<label for="reg-email">Courriel:</label>
					<input type="email" id="reg-email" name="email" required>
					
					<label for="reg-password">Mot de passe:</label>
					<input type="password" id="reg-password" name="password" required>
					
					<button type="submit" class="primary-light">S'inscrire</button>
					<p id="register-message" class="error-message"></p>
				</form>
			</section>
		</div>
	`);
}

function renderLoggedInState() {
	return createElement(`
		<div class="logged-in-wrapper">
			<h2>Bienvenue, Membre!</h2>
			<p>Voici un aperçu de vos activités d'enchères en cours.</p>
			
			<div class="active-auctions-summary">
				<p>Vos enchères actives iront ici (À implémenter).</p>
			</div>
			
			<button id="logout-button" class="details-button primary-red">Se déconnecter</button>
		</div>
	`);
}

function handleRegistration(e, viewElement) {
	e.preventDefault();
	const form = e.target;
	const messageElement = viewElement.querySelector('#register-message');
	messageElement.textContent = 'Inscription en cours...';

	const formData = Object.fromEntries(new FormData(form).entries());

	AuthService.register(formData)
		.then(data => {
			if (data.error) {
				messageElement.textContent = `Erreur: ${data.error}`;
			} else {
				messageElement.textContent = 'Inscription réussie! Vous pouvez maintenant vous connecter.';
				form.reset();
			}
		})
		.catch(() => {
			messageElement.textContent = 'Erreur réseau lors de l\'inscription.';
		});
}

function handleLogin(e, viewElement) {
	e.preventDefault();
	const form = e.target;
	const messageElement = viewElement.querySelector('#login-message');
	messageElement.textContent = 'Connexion en cours...';

	const formData = Object.fromEntries(new FormData(form).entries());

	AuthService.apiLogin(formData)
		.then(data => {
			if (data.token) {
				AuthService.login(data.token, { member_id: data.member_id }); 
				window.location.href = '/account'; 
			} else {
				messageElement.textContent = `Erreur de connexion: ${data.message || 'identifiants invalides'}`;
			}
		})
		.catch(() => {
			messageElement.textContent = 'Erreur réseau lors de la connexion.';
		});
}

function handleLogout() {
	AuthService.logout();
	window.location.href = '/account';
}

function AccountView(appContentArea) {
	appContentArea.innerHTML = '';
	let viewElement;

	if (AuthService.isLoggedIn()) {
		viewElement = renderLoggedInState();
		appContentArea.appendChild(viewElement);
		
		viewElement.querySelector('#logout-button').addEventListener('click', handleLogout);
		
	} else {
		viewElement = renderLoggedOutState();
		appContentArea.appendChild(viewElement);

		viewElement.querySelector('#register-form').addEventListener('submit', (e) => handleRegistration(e, viewElement));
		viewElement.querySelector('#login-form').addEventListener('submit', (e) => handleLogin(e, viewElement));
	}
}

export { AccountView };