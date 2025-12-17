const TOKEN_KEY = 'authToken';
const USER_ID_KEY = 'memberId'; 

class AuthService {
    isLoggedIn() {
        return !!localStorage.getItem(TOKEN_KEY);
    }

    getToken() {
        return localStorage.getItem(TOKEN_KEY);
    }

    login(token, memberData = {}) {
        localStorage.setItem(TOKEN_KEY, token);
        if (memberData.member_id) {
            localStorage.setItem(USER_ID_KEY, memberData.member_id);
        }
    }

    logout() {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_ID_KEY);
    }

    getUserId() {
        const userId = localStorage.getItem(USER_ID_KEY);
        
        if (!userId || userId.trim() === "") { 
            return null; 
        }
        
        const parsedId = parseInt(userId, 10);

        if (isNaN(parsedId) || parsedId <= 0) {
            console.error("AuthService: Invalid member id found in storage:", userId);
            return null;
        }

        return parsedId;
    }
    
    async register(formData) {
        const response = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        return response.json();
    }

    async apiLogin(formData) {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        return response.json();
    }
}

export default new AuthService();